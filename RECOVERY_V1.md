# TARA — Recovery V1.0
Date: 2026-12-15
Target: https://tara.com/
Status: PARTIAL / EVIDENCE HOLD

## Direct observations
- Public rendered home page: hero, two account sections, benefits, technical capabilities, partners, waitlist UI (header and footer), footer links.
- /legal: legal document index, eight document links plus home.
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
| Independent scaffold | PASS_BUILD (see measured CI evidence) |
| Form endpoint / data schema | HOLD; deliberately disabled |
| Original visuals and motion | HOLD |
| Production deployment | NOT REQUESTED |

## Approach
The audit script reads only publicly referenced same-origin JS/CSS assets and associated map locations, with a bounded queue, no retries and a stop on 429/403. It records HTTP statuses, hashes, possible module edges and map source counts, never publishes original code or map contents. Regex edges are candidates only. Cross-origin references are recorded but not fetched. No login, API submissions, or secret discovery. The original site may use another framework; the chosen React/Vite workspace is independent. The workflow completed a bounded inventory attempt; original recovery remains incomplete. No exact recovery claimed.

## Proposed source map
See docs/module-map.csv. Names are inferred from public page roles; no original module IDs are known. Only two public routes are implemented; other footer items and legal document URLs remain unresolved. No real contact or waitlist collection. The local preview uses original placeholder artwork and paraphrased copy.

## Next acceptance
Obtain raw HTML, response headers, entry scripts, actual map files or authorized build archive. Confirm bundler markers, parse imports using AST, map original source IDs, establish runtime and visual baselines, then replace inferred components. Do not close HOLD from a successful scaffold build.

## Measured CI evidence — 2026-12-15
Run: https://github.com/amediateam/web_design_08/actions/runs/49488184728
Code commit: 31d30eb132f729731658eaaeabbd26657322397d
Both jobs completed successfully. npm install, 3 Node static assertions, TypeScript/Vite production build and 4 Python fixture tests passed. Build took 1.06 s (Vite reported). This verifies the new scaffold only.
The inventory artifact 16854665744 was downloaded and inspected: 9 records, 8 successful HTTP 200 responses, 1 HTTP 403, 12 candidate/reference edges, 0 valid source maps, 0 recognized framework markers, 3 unprocessed candidates. The audit stopped on the first HTTP 403, as designed.

| URL path | HTTP | Bytes | SHA-256 |
|---|---:|---:|---|
| / | 200 | 304061 | e8fac4f7814c5d3389610390b0d3a4691176776683aba78fdc5bccde672d100a |
| /legal | 200 | 9605 | f37b513ccb87e4d9313418904ea0bc32a274e06f37581acac627c7ed1999e7f8 |
| /robots.txt | 200 | 269 | ab577a4341d51be72c8348acedc4f60af78c24f90026ac848eb2cc2dd980a7cc |
| /sitemap.xml | 200 | 3098 | ba0f121b0714e213e534a824b80a7084c01f948d0f01eb8137a469cf6d435502 |
| /desktop.css | 200 | 19696 | e2c31cc7fc1624e9d9f5d19358738202c37f0b01467cb46ca6be21f45eeb624e |
| /landscape.css | 200 | 6533 | see original inventory artifact |
| /cookie-consent.js | 200 | 4562 | 4a678d6319a0be810d82b0249109dc0c37d4e4825a54fc91438d856ba066dceb |
| /analytics.js | 200 | 8550 | 3776e80ddfcc900ded848e02b140d47fa946943ad8115df532fbcefddc7202fe |
| /desktop.css.map | 403 | — | — |

Four same-origin HTML asset references were identified, plus external references to unpkg.com, challenges.cloudflare.com and fonts.googleapis.com (not fetched). No declared map references were reported. The remaining 3 adjacent map candidates were not tested in this run. The original Vite/React claim is not confirmed and may be incorrect; inline scripts and full DOM/CSS semantics were not inventoried by this version. Do not infer missing maps from 403. Do not retry restricted map URLs or bypass access controls. Obtain authorized build files or raw browser export for further recovery. A documentation correction had already triggered a second run before the first result was known; no new run is requested by this evidence commit.
