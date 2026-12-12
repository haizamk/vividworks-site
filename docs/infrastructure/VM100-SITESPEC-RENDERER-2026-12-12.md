# vm100 — SiteSpec renderer for GOSME publish

**Context:** Production API on vm100 is a **tarball + composer** tree at `/var/www/vividworks-api`, not the `Dockerfile.laravel` image. GOSME publish (`SiteReleasePublisher`) shells out to **Node** and `packages/sitespec-renderer/dist/cli.js`. Coolify staging bundles both under `/opt/sitespec-renderer`.

## Installed layout (2026-12-12)

| Path | Role |
|------|------|
| `~/opt/node-v22.12.0-linux-x64/bin/node` | Portable Node 22 |
| `~/packages/sitespec-renderer/dist/cli.js` | Renderer CLI |
| `/var/www/vividworks-api/.env` | `SITE_SPEC_RENDERER_NODE`, `SITE_SPEC_RENDERER_CLI` (absolute paths) |

Reinstall or upgrade: `docs/infrastructure/scripts/install-vm100-sitespec-renderer.sh`

## Verify

```bash
cd /var/www/vividworks-api
php artisan tinker --execute="echo config('sitespec-renderer.cli_path');"
```

Publish still requires `SITE_PUBLISH_R2_ENABLED`, `CLOUDFLARE_*`, and hub backup discipline before production migrations or bulk publish.

## Longer term

Repoint vm100 to **`Dockerfile.laravel`** (same as Coolify) so Node + `/opt/sitespec-renderer` are image-managed — see `deploy/laravel-api/README.md`.