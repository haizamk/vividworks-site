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
| Deploy method | `git archive laravel` → extract `--strip-components=1` under `/var/www/vividworks-api` |
| Code backup | `$HOME/backups/pre-gosme-publish-20261211T231320Z/` (tree + `.env`) |
| Migrations run | `2026_12_11_160000_create_site_releases_table`, `2026_12_11_170000_create_site_publications_table` |
| `DEPLOYED_COMMIT.txt` | `0d74e6b…` / `gate=gosme-publish-code` |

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
| SiteSpec renderer on vm100 | Portable Node **22.12** under deploy user `~/opt/`; `SITE_SPEC_RENDERER_*` → `~/packages/sitespec-renderer/dist/cli.js` (vm100 is **not** the Docker image layout) |
| Prod E2E publish | Generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf` / project `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` → slug **`gosme-prod-smoke-dec12`** release `22ac6b78-5959-4d8e-8153-01668cb77167` |

## 5. Optional follow-up (completed 2026-12-12 UTC)

| Step | Result |
|------|--------|
| Renderer ops | Image parity: `sync-prod-api-sitespec-from-laravel-image.sh` → `~/vw-laravel-parity/` (Node **22.24** from image). Phase B: `deploy/prod-api-laravel-docker/` |
| Traefik interim | Removed `vividworks-gosme-staging-publish.yaml` (backup `*.removed-20261211T235929Z` on preview VPS) |
| DNS interim | Deleted Cloudflare `*.staging.gosme.my` → `51.79.159.241` (DNS-only); staging browse uses **`demo-{slug}.gosme.my`** only |
| Smoke slug cleanup | Unpublished `gosme-prod-smoke-dec12` (`active_release_id` null); `https://gosme-prod-smoke-dec12.gosme.my/` → **404** JSON |

## 6. Smoke summary (2026-12-12 UTC)

| URL | Result |
|-----|--------|
| `https://api.vividworks.my/api/health` | **200** |
| `https://api-staging.vividworks.my/api/health` | **200** |
| `https://demo-spae2e-demo.gosme.my/` | **200** staging delivery |
| `https://spae2e-demo.gosme.my/` | **404** / unpublished (prod KV; expected) |
| `https://gosme-prod-smoke-dec12.gosme.my/` | **404** after unpublish (was **200** during smoke) |