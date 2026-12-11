# gosme-site-delivery (Cloudflare Worker)

Serves immutable published sites from **R2** for `https://{slug}.gosme.my/`.

**Status (staging, 2026-12-11):** Phase B live — Worker route `*.gosme.my/*` on zone `gosme.my`, R2 `vividworks-site-releases-staging`, KV `vividworks-gosme-publish-staging` (`00c24917ab1b43f987238912683a16ab`). Cutover notes: `docs/operations/GOSME-PHASE-B-CUTOVER-2026-12-11.md`.

## Develop

```bash
cd workers/gosme-site-delivery
npm ci
npm test
npm run typecheck
```

## Deploy (operator)

1. R2 bucket and KV namespace must exist (see `GOSME-R2-STAGING-SECRETS-2026-12-11.md`).
2. `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` in the environment.
3. `npm run deploy:staging` → script name **`gosme-site-delivery-staging`**.
4. DNS wildcard `*.gosme.my` should be **proxied** `192.0.2.1` when traffic is Worker-only (Phase B).

Production env in `wrangler.jsonc` remains bucket-only until a production gate.