# TARA recovery workspace

Independent React + Vite scaffold; original code not yet recovered. Read RECOVERY_V1.md for evidence and limitations.

Node 22.12+:

```sh
npm install
npm run dev
npm test
npm run build
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/audit.py
```

The audit uses bounded public read-only requests and stores metadata, not original source. No deployment. Form intentionally disabled. Original source maps and behavior remain HOLD.
