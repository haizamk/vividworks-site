# gosme.my Phase B cutover — Worker + R2 edge delivery

**Date (UTC):** 2026-12-11  
**Zone:** `gosme.my` (`f9398de8615fb996429ce98c96a91e49`)  
**Worker:** `gosme-site-delivery-staging` (script `workers/gosme-site-delivery`, `npm run deploy:staging`)

## What changed

| Layer | Before (Phase A) | After (Phase B) |
|-------|------------------|-----------------|
| DNS `*` A | `51.79.159.241` (Coolify VPS) | **`192.0.2.1`** proxied (placeholder origin) |
| Edge | Traefik → Laravel/nginx serves files from disk | **Worker route** `*.gosme.my/*` → R2 + KV |
| Control plane | Laravel staging API | Unchanged (render, publish, rollback, R2 mirror, KV index) |

Laravel on the VPS **no longer serves** public `*.gosme.my` traffic after cutover. Traefik rule `vividworks-gosme-publish.yaml` can stay for rollback drills but is not on the request path while DNS points at `192.0.2.1` and the Worker route is active.

## Phase B gate (design doc)

| # | Check | Result (2026-12-11) |
|---|--------|---------------------|
| 1 | R2 bucket + Worker bindings | **Pass** — `vividworks-site-releases-staging`, deploy `97b64cb6-e572-4a7f-b25b-cab1352eef24` |
| 2 | KV namespace + test key | **Pass** — `00c24917…`, `pub:gosme.my:spae2e-demo` |
| 3 | Manifest files in R2 per release | **Pass** — four release prefixes; e.g. `fe55a256-…/{manifest.json,pages/index.html,assets/site.css}` |
| 4 | `curl https://{slug}.gosme.my/` **200** from Worker | **Pass** — response includes `X-Vividworks-Release-Id` |
| 5 | KV pointer change → previous release | **Pass** — remote KV update → header `release_id` swapped; restored via `SitePublishKvIndex::syncIfEnabled` from DB |
| 6 | Missing KV → **404** JSON | **Pass** — unpublished slug `definitely-not-published-xyz.gosme.my` → `{"message":"Laman belum diterbitkan."}` |
| 7 | Wildcard DNS `192.0.2.1` + Worker route | **Pass** — CF record `4666d1dd…` updated |

## Smoke commands

```bash
# Worker delivery (expect diagnostic headers, not Laravel rate-limit headers)
curl -sS -D - -o /dev/null "https://spae2e-demo.gosme.my/" | grep -i x-vividworks

# Unpublished slug
curl -sS "https://definitely-not-published-xyz.gosme.my/"
```

## Rollback to Phase A (incident)

1. In Cloudflare DNS, set `*.gosme.my` A record back to **`51.79.159.241`** (proxied).
2. Confirm Traefik `HostRegexp` backend matches the **current** staging API container name.
3. Optionally remove or disable the zone Worker route `*.gosme.my/*` if you need Laravel-only delivery.
4. Republish or `SitePublishKvIndex::syncIfEnabled` is optional in Phase A (Laravel reads disk).

## Repair KV from Laravel (operator)

If KV was edited manually for a smoke test:

```bash
# on preview VPS — replace container name if Coolify recreated it
sudo docker exec <staging-api-container> php artisan tinker --execute="
\$p = App\Models\SitePublication::where('slug','spae2e-demo')->first();
app(App\Support\SitePublish\Cloudflare\SitePublishKvIndex::class)->syncIfEnabled(\$p);
"
```

Use `npx wrangler kv key … --remote` for KV CLI; default wrangler KV is **local** unless `--remote` is set.

## Related

- `PUB-R2-WORKER-1-DESIGN-2026-12-11.md`
- `GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md`
- `workers/gosme-site-delivery/README.md`