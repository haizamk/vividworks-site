# gosme-site-delivery (Cloudflare Worker)

Serves immutable published sites from **R2** for `https://{slug}.gosme.my/`.

**Status:** staging Worker can be deployed with `npm run deploy:staging` (R2 `vividworks-site-releases-staging`, KV `vividworks-gosme-publish-staging`). Worker routes on `gosme.my` stay disabled until the Phase B gate in `docs/operations/PUB-R2-WORKER-1-DESIGN-2026-12-11.md`.

## Develop

```bash
cd workers/gosme-site-delivery
npm ci
npm test
npm run typecheck
```

## Deploy (operator)

1. Create R2 bucket `vividworks-site-releases-staging` in the Soyahosting Cloudflare account.
2. Create KV namespace for slug → active release mapping; replace placeholder IDs in `wrangler.jsonc`.
3. `npx wrangler deploy --env staging` (script `gosme-site-delivery-staging`). The Soyahosting account has **no** `workers.dev` subdomain yet, so this upload has **no public hostname** until Phase B routes.
4. Enable `routes` for `*.gosme.my/*` only after Phase B gate in the design doc.