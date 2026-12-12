# vm100 — SiteSpec renderer for GOSME publish

**Context (2026-12-12):** Live `/api/*` runs in **`Dockerfile.laravel`** container `vividworks-laravel-production`. Renderer paths in compose `.env` must be **container** paths (`/usr/local/bin/node`, `/opt/sitespec-renderer/dist/cli.js`) — see `deploy/prod-api-laravel-docker/patch-compose-env-container-paths.sh`.

Legacy host tree `/var/www/vividworks-api` (tarball era) and `~/vw-laravel-parity` are **rollback / reference only**, not the request path for production API.

## Installed layout (2026-12-12)

| Path | Role |
|------|------|
| `~/opt/node-v22.12.0-linux-x64/bin/node` | Portable Node 22 |
| `~/packages/sitespec-renderer/dist/cli.js` | Renderer CLI |
| `/var/www/vividworks-api/.env` | `SITE_SPEC_RENDERER_NODE`, `SITE_SPEC_RENDERER_CLI` (absolute paths) |

**Canonical (image parity):** `docs/infrastructure/scripts/sync-prod-api-sitespec-from-laravel-image.sh <commit>`

Fallback (manual Node tarball + dist): `install-vm100-sitespec-renderer.sh`

Full container cutover: `deploy/prod-api-laravel-docker/README.md` (Phase B — requires Docker on production API host).

## Verify

```bash
cd /var/www/vividworks-api
php artisan tinker --execute="echo config('sitespec-renderer.cli_path');"
```

Publish still requires `SITE_PUBLISH_R2_ENABLED`, `CLOUDFLARE_*`, and hub backup discipline before production migrations or bulk publish.

## Image parity layout (`~/vw-laravel-parity`)

After `sync-prod-api-sitespec-from-laravel-image.sh`:

| Path | Role |
|------|------|
| `~/vw-laravel-parity/opt/sitespec-renderer/dist/cli.js` | Same as container `/opt/sitespec-renderer` |
| `~/vw-laravel-parity/opt/node-from-image/bin/node` | Node 22 binary from image |

## Full container (Phase B)

See `deploy/vm100-laravel-api/README.md` — Docker Engine + compose + nginx proxy when sudo install is available.