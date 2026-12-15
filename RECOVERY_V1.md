# TARA — Recovery V1.0
Date: 2026-12-15
Target: https://tara.com/
Status: PARTIAL / EVIDENCE HOLD

## Direct observations
- Public rendered home page: hero, two account sections, benefits, technical capabilities, partners, waitlist UI (header and footer), footer links.
- /legal: legal document index, seven document links plus home.
- /phone-scene/home.webp: confirmed publicly accessible phone-screen illustration; not copied.
- /logo.svg: referenced, fetch not verified.
- robots.txt and sitemap.xml: web reader did not return content; HTTP status unknown.
- Direct terminal curl failed: Could not resolve host: tara.com. No raw HTML or JS was retrieved locally.
- React, Vite, React Router and lazy loading are hypotheses supplied in the brief, not verified original technologies.

## Acceptance
| Gate | Status |
|---|---|
| Public page structure | PASS_OBSERVED |
| Original HTML bytes and headers | HOLD |
| Source map discovery | HOLD |
| Original chunk graph | HOLD |
| Original module-to-source mapping | HOLD |
| Independent scaffold | CREATED, build pending |
| Form endpoint / data schema | HOLD; deliberately disabled |
| Original visuals and motion | HOLD |
| Production deployment | NOT REQUESTED |

## Approach
The audit script reads only publicly referenced same-origin JS/CSS assets and associated map locations, with a bounded queue, no retries and a stop on 429/403. It records HTTP statuses, hashes, possible module edges and map source counts, never publishes original code or map contents. Regex edges are candidates only. Cross-origin references are recorded but not fetched. No login, API submissions, or secret discovery. The original site may use another framework; the chosen React/Vite workspace is independent. The workflow is an evidence collection attempt, not a completed audit. No exact recovery claimed.

## Proposed source map
See docs/module-map.csv. Names are inferred from public page roles; no original module IDs are known. Only two public routes are implemented; other footer items and legal document URLs remain unresolved. No real contact or waitlist collection. The local preview uses original placeholder artwork and paraphrased copy.

## Next acceptance
Obtain raw HTML, response headers, entry scripts, actual map files or authorized build archive. Confirm bundler markers, parse imports using AST, map original source IDs, establish runtime and visual baselines, then replace inferred components. Do not close HOLD from a successful scaffold build.
