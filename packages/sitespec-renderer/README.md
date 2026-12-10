# @vividworks/sitespec-renderer

SiteSpec **1.1** → static HTML/CSS for customer websites. No database at render time.

## CLI

```bash
npm ci
npm run build
node dist/cli.js --spec fixtures/sitespec/golden-minimal-clean.json \
  --profile fixtures/profiles/complete-contact.json \
  --out ./output/demo
```

## Tests

```bash
npm test
```

## Input contract

- **SiteSpec JSON** — validated against v1.1 (see `laravel/resources/sitespec/canonical-sitespec-schema-v1.1.json`).
- **Project profile JSON** — contact fields supplied by caller (future Laravel loader). See `docs/renderer/RENDER-MVP-1-IMPLEMENTATION-2026-12-09.md`.

## Output layout

```text
output/
  manifest.json
  pages/index.html
  assets/site.css
```