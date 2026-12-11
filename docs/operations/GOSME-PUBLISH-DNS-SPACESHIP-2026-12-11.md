# Published sites on `*.gosme.my` — Spaceship DNS + Coolify edge

**Date (UTC):** 2026-12-11  
**Registrar:** [Spaceship](https://www.spaceship.com) (`gosme.my`)  
**DNS / edge (target):** **Cloudflare** — custom nameservers at Spaceship; see **`GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md`**  
**App origin (Phase A pilot):** Coolify staging API container (`vividworks-laravel-staging-api`, VPS **51.79.159.241**)

## URL shape

Customer sites: `https://{slug}.gosme.my/`  
Laravel resolves the slug from the `Host` header (`SitePublishHost::slugFromHost`).  
Config: `SITE_PUBLISH_PARENT_HOST=gosme.my` (staging default in `config/site-publishing.php` when `APP_ENV=staging`).

## DNS (operator)

**Preferred:** After the Cloudflare zone is active, create a proxied wildcard (Phase A):

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| **A** | `*` | **51.79.159.241** | Proxied |

Point Spaceship nameservers at Cloudflare; avoid maintaining a duplicate wildcard at Spaceship after cutover. Full steps: **`GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md`**.

**TLS:** With orange-cloud proxy, browsers hit Cloudflare first; origin can use a Cloudflare origin certificate or Traefik on the VPS.

## Coolify / container

1. **Env** on `vividworks-laravel-staging-api`: `SITE_PUBLISH_PARENT_HOST=gosme.my`
2. **Redeploy** API image after `main` contains publish + rollback code.
3. **Traefik dynamic router** (same backend as API), e.g. host match  
   `HostRegexp(\`^[a-z0-9-]+\\.gosme\\.my$\`)` → API container `:80`
4. Nginx in container already expands `site-publish.conf` from `SITE_PUBLISH_PARENT_HOST` at boot (`docker/entrypoint.sh`).

## API acceptance

```bash
curl -sS -X POST "https://api-staging.vividworks.my/api/generations/{id}/publish" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"slug":"kedai-demo"}'
# Expect site_url https://kedai-demo.gosme.my/

curl -sS -o /dev/null -w "%{http_code}\n" "https://kedai-demo.gosme.my/"
```

## Legacy hostname

`*.sites-staging.vividworks.my` was the earlier staging zone on vividworks.my. New pilot uses **gosme.my** only; remove or repoint old Traefik dynamic files when cut over.