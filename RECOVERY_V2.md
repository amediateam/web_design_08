# TARA V2 — architecture recovery
Status: EVIDENCE COLLECTION / HOLD
Baseline: 0fc19d08357baeb25b180082fc4779e657d857f8
V1 runs 49488184728 and 49488204997 completed successfully. Historical source map HTTP 403 is preserved. The V1 live workflow is retired to prevent accidental repeated probes.
V2 requests only the eight previously HTTP 200 resources, with the same identification, no redirects, no retries, no map or third-party retrieval. Stops on 403/429. Original bytes stay in runner memory; only structural metadata is uploaded. No APIs are called, no forms submitted. No deployment.
HTML: parse5 DOM, tag and class counts, ids, structural sections, form shape, SVG census, script and style blocks, references. CSS: PostCSS AST, media, keyframes, rule and declaration counts, selectors, custom property names. JavaScript: TypeScript AST, function names and positions, calls, event names, selectors, framework indicators and window assignments. Sitemap: location candidates only; not verified routes.
Limitations: framework markers are evidence of references, not proof of runtime execution. No original source ownership or archive established. No raw JS is committed. No visual or runtime acceptance. Vite scaffold is independent.
Results pending CI; see V2 artifact. Do not close original source-map or parity HOLD.
