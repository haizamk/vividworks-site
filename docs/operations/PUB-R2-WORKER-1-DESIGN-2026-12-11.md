# PUB-R2-WORKER-1 — R2 + Worker delivery for `*.gosme.my` (design & scaffold)

**Date (UTC):** 2026-12-11  
**Depends on:** PUB-IMMUTABLE-1, HOST-SUBDOMAIN-1, PUB-ROLLBACK-1; Cloudflare zone `gosme.my` (Phase A may still use VPS Laravel)  
**Code:** `workers/gosme-site-delivery/`

## Goal

Move **static file delivery** from Laravel/nginx on the VPS to **Cloudflare Worker + R2**, while Laravel remains the **control plane** (render, publish, rollback, tenancy).

```text
Publish:  SPA → Laravel API → render → disk release → (new) mirror to R2 + KV
Browse:   Client → CF Worker (*.gosme.my) → R2 GET by slug + path
Rollback: Laravel updates site_publications + KV pointer (R2 objects immutable)
```

## Object layout (R2)

Matches Laravel `storage_prefix` without the configurable prefix variance:

| Key | Example |
|-----|---------|
| `releases/{release_id}/pages/index.html` | HTML entry |
| `releases/{release_id}/assets/site.css` | CSS |
| `releases/{release_id}/manifest.json` | Renderer manifest |

Upload is **idempotent** per `release_id` (UUID); never overwrite a different release’s prefix.

**Buckets (proposed):**

| Environment | Bucket name |
|-------------|-------------|
| Staging pilot | `vividworks-site-releases-staging` |
| Production | `vividworks-site-releases-production` |

**Operator:** Enable **R2** on the Cloudflare account first (Dashboard → R2 → Enable). API returns error `10042` until enabled. Agent cannot accept billing/terms via API.

**KV (staging, 2026-12-11):** namespace `vividworks-gosme-publish-staging` — ID `00c24917ab1b43f987238912683a16ab` (set `SITE_PUBLISH_KV_NAMESPACE_ID` on API).

## Slug index (KV)

Worker must resolve `{slug}.gosme.my` → `active_release_id` without hitting Postgres.

| KV key | Value (JSON) |
|--------|----------------|
| `pub:{parent_host}:{slug}` | `{ "release_id": "uuid", "output_sha256": "…", "updated_at": "ISO8601" }` |

**Laravel writes KV when:**

- Publish with slug activates a release
- `PUT /api/projects/{id}/publication`
- `POST …/publication/rollback`
- `POST …/publication/unpublish` → **delete** KV key (or write tombstone; Worker treats missing as 404)

**Config (future env on API):**

- `SITE_PUBLISH_KV_NAMESPACE_ID`
- `CLOUDFLARE_API_TOKEN` (Workers KV write — server-side only, never in repo)
- `SITE_PUBLISH_R2_BUCKET`, `SITE_PUBLISH_R2_ENABLED=true`

See `laravel/config/site-publishing.php` → `r2` / `kv` keys (placeholders).

## Worker behaviour (scaffold)

`workers/gosme-site-delivery/src/index.ts`:

1. Parse slug from `Host` (same rules as `SitePublishHost::slugFromHost`).
2. `SLUG_INDEX.get("pub:gosme.my:{slug}")`.
3. `RELEASES.get("releases/{release_id}/{path}")` with path mapping aligned to `SiteReleaseFileResponse::mapPublicPath`.
4. Response headers: `Cache-Control: immutable`, diagnostic `X-Vividworks-Release-Id`.

`wrangler.jsonc` — staging env enables **`routes`** `*.gosme.my/*` after Phase B gate (2026-12-11 cutover — **`GOSME-PHASE-B-CUTOVER-2026-12-11.md`**).

## DNS phases (recap)

| Phase | DNS `*` | Traffic |
|-------|-----------|---------|
| **A (now)** | Proxied → **51.79.159.241** | Cloudflare → Traefik → **Laravel** |
| **B** | Proxied → **192.0.2.1** + Worker route `*.gosme.my/*` | Cloudflare **Worker** → R2 |

Do **not** switch to Phase B until this gate passes.

## Phase B gate (owner sign-off)

| # | Check |
|---|--------|
| 1 | R2 bucket created; Worker binding deploys |
| 2 | KV namespace created; Laravel (or script) writes/read test key |
| 3 | On publish, **all manifest files** exist in R2 under `releases/{id}/` |
| 4 | KV updated; `curl https://{slug}.gosme.my/` returns **200** HTML from Worker |
| 5 | Rollback changes KV; URL serves **previous** release HTML |
| 6 | Unpublish removes KV; URL **404** JSON |
| 7 | Switch Cloudflare wildcard to Worker pattern per `GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md` |

## Laravel delivery sync (implemented)

Classes under `App\Support\SitePublish\Cloudflare\`:

- `SiteReleaseR2Mirror` — after disk publish, `PUT` manifest + manifest.files to R2
- `SitePublishKvIndex` — `PUT` / `DELETE` slug pointer on publish / rollback / unpublish
- `SitePublishDeliveryCoordinator` — wired from `SiteReleasePublisher` + `SitePublicationActivator`

**Env (API container secrets, never commit values):**

| Variable | Purpose |
|----------|---------|
| `SITE_PUBLISH_R2_ENABLED` | `true` to mirror + KV |
| `CLOUDFLARE_ACCOUNT_ID` | Account for R2 + KV API |
| `CLOUDFLARE_API_TOKEN` | Token with R2 + Workers KV write |
| `SITE_PUBLISH_R2_BUCKET` | e.g. `vividworks-site-releases-staging` |
| `SITE_PUBLISH_KV_NAMESPACE_ID` | KV namespace bound to Worker |
| `SITE_PUBLISH_R2_STRICT` / `SITE_PUBLISH_KV_STRICT` | `true` fails request if CF API errors (default `false`, log warning) |

4. Optional: delete R2 objects only via separate lifecycle job (not on unpublish).

## Out of scope

- Custom apex `customer.com`
- Worker reading Postgres directly
- Purging Cloudflare cache on rollback (immutable URLs by `release_id` path — optional slug purge later)

## Tests

```bash
cd workers/gosme-site-delivery && npm ci && npm test
```