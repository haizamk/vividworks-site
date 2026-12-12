# GOSME — post PR #83 deploy execution

**Date (UTC):** 2026-12-12  
**Repo commit:** `0d74e6b38fc0f97ee974156942b5af1fe0f97103` (`main` after merge #83)  
**Executor:** Cursor Cloud Agent (owner: «Ok sy dh merged. Kamu tolong selesai kn task seterusnya»)

## Scope

1. Redeploy Coolify **staging** Laravel API with publish slug-prefix code.
2. Deploy **production** Laravel on vm100: code overlay, `site_*` migrations, publish env (R2 **off** until smoke).
3. Redeploy **production** Cloudflare Worker from `main`.

## 1. Coolify staging API

| Item | Value |
|------|--------|
| App | `cuasxybecmgbxocno5unto0x` (`api-staging.vividworks.my`) |
| Image | `cuasxybecmgbxocno5unto0x:0d74e6b38fc0f97ee974156942b5af1fe0f97103` |
| `SITE_PUBLISH_SLUG_PREFIX` | `demo-` (config clear → **verified**) |
| Persistent volume | `laravel-app-private` unchanged |
| Health | `GET /api/health` → **200** |
| Edge pilot | `https://demo-spae2e-demo.gosme.my/` → **200**, `X-Vividworks-Delivery-Env: staging` |

Build: `docker build -f Dockerfile.laravel` on preview VPS from `main` tarball; `docker compose up -d --force-recreate` in Coolify app directory.

## 2. Production vm100 (`api.vividworks.my`)

| Item | Value |
|------|--------|
| **Phase B cutover** | **COMPLETE** 2026-12-12 — `/api/*` proxied to Docker (`deploy/prod-api-laravel-docker/README.md`) |
| Live API runtime | Container `vividworks-laravel-production` on `127.0.0.1:18080` (image `Dockerfile.laravel`) |
| Compose dir | `~/vividworks-api-docker/` (`.env` copied from `/var/www/vividworks-api/.env`) |
| Image tag | `vividworks-laravel-production:d73deba243c156cd821086804a9d252350bd5431` |
| Nginx | `location ^~ /api/` → `proxy_pass http://127.0.0.1:18080` (`apply-nginx-docker-proxy.sh`) |
| Legacy host tree | `/var/www/vividworks-api` tarball deploy retained; not in request path for `/api/*` after cutover |
| Code backup (tar era) | `$HOME/backups/pre-gosme-publish-20261211T231320Z/` (tree + `.env`) |
| Migrations run | `2026_12_11_160000_create_site_releases_table`, `2026_12_11_170000_create_site_publications_table` |
| `DEPLOYED_COMMIT.txt` | `0d74e6b…` / `gate=gosme-publish-code` (host tree; container image at `d73deba…`) |

**Publish env added (names only):**

- `SITE_PUBLISH_PARENT_HOST=gosme.my`
- `SITE_PUBLISH_R2_BUCKET=vividworks-site-releases-production`
- `SITE_PUBLISH_KV_NAMESPACE_ID=7b71affcbee8403d8fb2bcd7f6ff9985`
- `SITE_PUBLISH_R2_ENABLED=false`
- `SITE_PUBLISH_SLUG_PREFIX=` (empty on production)

**Incident note:** After code overlay, public `/api/health` returned **500** until `.env` mode was widened to **644** (php-fpm `www-data` could not read group-restricted `.env`). CLI/`artisan serve` was unaffected. Health **200** restored.

**Hub DB backup:** Migrate applied without a new hub Restic snapshot in this session. Prior hub dumps exist (e.g. `pre-i1-a6-20261207T000525Z.sql.gz`). Run hub backup before enabling `SITE_PUBLISH_R2_ENABLED=true` or first prod publish.

## 3. Cloudflare Worker

```text
wrangler deploy --env production
→ gosme-site-delivery-production
→ route *.gosme.my/*
→ version 26da8cd8-11b3-4f89-a2e8-9d11a676e14f
```

Dual bindings: production + staging R2/KV; `STAGING_SLUG_PREFIX=demo-`.

## 4. Post-deploy enablement (2026-12-12 UTC)

| Step | Result |
|------|--------|
| Hub backup | `vividworks_production_db_pre-gosme-publish-20261211T235308Z.dump` on Central PG hub (`sha256` `09b8de38…`) |
| R2 + Cloudflare on vm100 | `SITE_PUBLISH_R2_ENABLED=true`; `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` set (values in host `.env` only) |
| SiteSpec renderer on vm100 | **Phase A:** `~/vw-laravel-parity/`; **Phase B:** `/opt/sitespec-renderer` inside container (canonical) |
| Prod E2E publish | Generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf` / project `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` → slug **`gosme-prod-smoke-dec12`** release `22ac6b78-5959-4d8e-8153-01668cb77167` |

## 5. Optional follow-up (completed 2026-12-12 UTC)

| Step | Result |
|------|--------|
| Renderer ops | Phase A parity script; **Phase B cutover complete** (see §7) |
| Traefik interim | Removed `vividworks-gosme-staging-publish.yaml` (backup `*.removed-20261211T235929Z` on preview VPS) |
| DNS interim | Deleted Cloudflare `*.staging.gosme.my` → `51.79.159.241` (DNS-only); staging browse uses **`demo-{slug}.gosme.my`** only |
| Smoke slug cleanup | Unpublished `gosme-prod-smoke-dec12` (`active_release_id` null); `https://gosme-prod-smoke-dec12.gosme.my/` → **404** JSON |

## 7. Phase B — Docker API cutover (complete)

| Step | When (UTC) | Evidence |
|------|------------|----------|
| `phase-b-sudo-host-prep.sh` | 2026-12-12 ~05:15 | Docker **26.1.5**, Compose **2.26.1**; nginx backup `.pre-docker-api-20261212T051539Z` |
| Image load + `docker compose up` | ~05:18 | `curl http://127.0.0.1:18080/api/health` → **200** |
| `apply-nginx-docker-proxy.sh` | ~05:50 | `patched`; `nginx -t` ok; public `curl https://api.vividworks.my/api/health` → **200** |
| Traffic path | — | Host nginx `172.18.0.1` → container access log on `/api/health` |

**Rollback:** restore `vividworks-api` from `.pre-proxy-*` or `.pre-docker-api-*`; `cd ~/vividworks-api-docker && docker compose down`.

## 8. Smoke summary (2026-12-12 UTC)

| URL | Result |
|-----|--------|
| `https://api.vividworks.my/api/health` | **200** (via **Docker** after §7) |
| `https://api-staging.vividworks.my/api/health` | **200** |
| `https://demo-spae2e-demo.gosme.my/` | **200** staging delivery |
| `https://spae2e-demo.gosme.my/` | **404** / unpublished (prod KV; expected) |
| `https://gosme-prod-smoke-dec12.gosme.my/` | **404** after unpublish (was **200** during smoke) |

## 9. Post–Phase B cutover watch (2026-12-12 UTC)

| Check | Result |
|------|--------|
| Public `/api/health` | **200** (nginx → `127.0.0.1:18080`) |
| Container | `vividworks-laravel-production` **healthy** |
| Access log | `172.18.0.1` proxied hits on `/api/health` |
| `laravel-app-private` volume | Releases under container `storage/app/private/releases/` (smoke + seeded from host tarball tree) |
| Canonical prod deploy | `./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$(git rev-parse HEAD)"` |
| Image @ `00352a9` | Deployed **2026-12-12** via Phase C script; health cron `~/bin/prod-api-health-watch.sh` every 5m |
| Hub dump gate | `hub-production-db-dump-gate.sh` — checklist `GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md` |

Host PHP-FPM for `/api/` remains **cold standby** (rollback via nginx backup only).

## 10. Post–Phase B E2E (Docker container, 2026-12-12 UTC)

| Step | Result |
|------|--------|
| Compose `.env` renderer paths | Patched to `/usr/local/bin/node` + `/opt/sitespec-renderer/dist/cli.js` (host parity paths invalid in container) |
| `prod-gosme-docker-publish-smoke.sh` | Publish gen `249469d8-…` → slug **`gosme-docker-e2e-20261212`** release `9f0fc3ba-f4c7-479f-94cd-88d343f172db` |
| Edge | `https://gosme-docker-e2e-20261212.gosme.my/` **200**, `X-Vividworks-Delivery-Env: production` |
| Unpublish | DB `active_release_id` null; edge **404** after KV propagation (~45s) |
| Phase C deploy script | `docs/infrastructure/scripts/deploy-prod-api-docker-image.sh` |
| Smoke ulangan @ `00352a9` | Release `b474408e-fedb-4b7f-9af1-bd2802e8d739` — edge **200** prod, unpublish **404** (~55s KV) |