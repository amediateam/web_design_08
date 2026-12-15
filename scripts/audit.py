"""Bounded read-only inventory. No source body is written to artifacts."""
import hashlib, json, re, time, base64
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote_to_bytes
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError

ORIGIN = "https://tara.com"
MAX_FILES = 80
MAX_BYTES = 8 * 1024 * 1024

def same_origin(url):
    p = urlsplit(url)
    return p.scheme == "https" and p.netloc == "tara.com" and not p.username and not p.password

class SameOriginRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not same_origin(newurl):
            raise HTTPError(req.full_url, 403, "Cross-origin redirect not followed", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.markers = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.refs.append((a["src"], "js"))
        if tag == "link" and a.get("href"):
            rel = a.get("rel", "").lower()
            if "stylesheet" in rel:
                self.refs.append((a["href"], "css"))
            elif "modulepreload" in rel or ("preload" in rel and a.get("as") == "script"):
                self.refs.append((a["href"], "js"))
        if tag == "script" and a.get("id") == "__NEXT_DATA__":
            self.markers.append("next_data")
        if "data-wf-site" in a:
            self.markers.append("webflow_attribute")

def map_refs(body):
    return re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)", body)

def import_refs(body):
    # Heuristic string references; not a parsed JS module graph.
    return re.findall(r"""(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"]+?\.(?:m?js|css)(?:\?[^'"]*)?)['"]""", body)

def map_summary(data):
    obj = json.loads(data)
    if not isinstance(obj, dict) or obj.get("version") != 3:
        raise ValueError("not Source Map v3")
    sources = obj.get("sources", [])
    contents = obj.get("sourcesContent", []) or []
    if not isinstance(sources, list) or not isinstance(contents, list):
        raise ValueError("invalid source arrays")
    return {"version": 3, "sources_count": len(sources), "embedded_count": sum(isinstance(x, str) for x in contents), "indexed_sections": len(obj.get("sections", []))}

def run():
    queue = deque([(ORIGIN + "/", "html"), (ORIGIN + "/legal", "html"), (ORIGIN + "/robots.txt", "text"), (ORIGIN + "/sitemap.xml", "text")])
    seen, records, edges, markers = set(), [], [], []
    opener = build_opener(SameOriginRedirect())
    def add(parent, ref, kind, reason):
        if ref.startswith("data:"):
            return
        url = urljoin(parent, ref).split("#")[0]
        if not same_origin(url):
            edges.append({"from": parent, "to": urlsplit(url).netloc, "kind": kind, "reason": "external_not_fetched"})
            return
        # Do not crawl endpoints with query values or non-asset protocols.
        if urlsplit(url).query:
            edges.append({"from": parent, "to": urlsplit(url).path, "kind": kind, "reason": "query_not_fetched"})
            return
        edges.append({"from": parent, "to": url, "kind": kind, "reason": reason})
        if url not in seen:
            queue.append((url, kind))
    stopped = None
    while queue and len(seen) < MAX_FILES:
        url, kind = queue.popleft()
        if url in seen or not same_origin(url):
            continue
        seen.add(url)
        record = {"url": url, "kind": kind}
        records.append(record)
        try:
            with opener.open(Request(url, headers={"User-Agent": "TaraRecoveryInventory/1.0", "Accept-Encoding":"identity"}), timeout=12) as response:
                data = response.read(MAX_BYTES + 1)
                record.update(status=response.status, content_type=response.headers.get("Content-Type",""), bytes=len(data))
                if len(data) > MAX_BYTES:
                    record["error"] = "size_limit"
                    continue
                record["sha256"] = hashlib.sha256(data).hexdigest()
                body = data.decode("utf-8", errors="replace")
                if kind == "html":
                    parser = Assets()
                    parser.feed(body)
                    markers.extend(parser.markers)
                    for ref, typ in parser.refs:
                        add(url, ref, typ, "html_reference")
                elif kind in ("js", "css"):
                    if "text/html" in record["content_type"]:
                        record["error"] = "unexpected_html"
                        continue
                    refs = map_refs(body)
                    for key in ("SourceMap","X-SourceMap"):
                        if response.headers.get(key):
                            refs.append(response.headers[key])
                    for ref in refs:
                        if ref.startswith("data:"):
                            try:
                                meta, payload = ref.split(",",1)
                                raw = base64.b64decode(payload,validate=True) if ";base64" in meta else unquote_to_bytes(payload)
                                record["inline_map"] = map_summary(raw)
                            except Exception:
                                record["inline_map_error"] = "invalid_or_unsupported"
                        else:
                            add(url, ref, "map", "declared_map")
                    if not refs:
                        add(url, url + ".map", "map", "adjacent_candidate")
                    if kind == "js":
                        for ref in import_refs(body):
                            if ref.startswith((".", "/")):
                                add(url, ref, "css" if ".css" in ref else "js", "heuristic_import")
                        for marker in ("__vitePreload","__vite__mapDeps","webpackChunk","TURBOPACK","createBrowserRouter","react-router"):
                            if marker in body:
                                markers.append(marker)
                elif kind == "map":
                    try:
                        record["map"] = map_summary(data)
                    except (ValueError, TypeError):
                        record["error"] = "not_valid_map"
        except HTTPError as e:
            record["status"] = e.code
            if e.code in (403, 429):
                stopped = f"HTTP {e.code}; no retries"
                break
        except (URLError, TimeoutError, OSError) as e:
            record["error"] = type(e).__name__
            stopped = "network failure; no retries"
            break
        time.sleep(0.35)
    output = {"target":ORIGIN,"records":records,"edges":edges,"markers":sorted(set(markers)),"remaining_queue":len(queue),"stopped":stopped,"limit":MAX_FILES,"note":"Candidate edges only; no source bytes published. No parity acceptance implied."}
    Path("recovery-output").mkdir(exist_ok=True)
    Path("recovery-output/inventory.json").write_text(json.dumps(output,indent=2)+"\n")
    print(json.dumps({"records":len(records),"valid_maps":sum("map" in r or "inline_map" in r for r in records),"stopped":stopped,"markers":output["markers"]}))
if __name__ == "__main__":
    run()
