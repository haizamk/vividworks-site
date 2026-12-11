# Published sites on `*.gosme.my` — Spaceship DNS + Coolify edge

**Date (UTC):** 2026-12-11  
**Registrar / DNS:** [Spaceship](https://www.spaceship.com) (`gosme.my`)  
**App origin:** Coolify staging API container (`vividworks-laravel-staging-api`, same VPS as `api-staging.vividworks.my`)

## URL shape

Customer sites: `https://{slug}.gosme.my/`  
Laravel resolves the slug from the `Host` header (`SitePublishHost::slugFromHost`).  
Config: `SITE_PUBLISH_PARENT_HOST=gosme.my` (staging default in `config/site-publishing.php` when `APP_ENV=staging`).

## Spaceship DNS (operator)

In Spaceship DNS for **gosme.my**:

| Type | Name / host | Value | Notes |
|------|-------------|-------|--------|
| **A** | `@` | *(optional)* marketing apex | Not required for slug publish |
| **A** or **CNAME** | `*` | Staging VPS public IPv4 **51.79.159.241** | Wildcard for `{slug}.gosme.my` |
| **CNAME** | `*` → `api-staging.vividworks.my` | Alternative if you terminate TLS only on vividworks zone | Must not loop; prefer **A @ origin** for pilot |

Spaceship UI names vary (“Subdomain”, `*`, or `*.gosme.my`). Goal: any `{slug}.gosme.my` resolves to the same origin that serves the Laravel API publish vhost.

**TLS:** Traefik on Coolify must issue certs for `*.gosme.my` (DNS-01 via Cloudflare is *not* required if cert resolver hits HTTP-01 per host — wildcard usually needs DNS challenge). For pilot, either:

- DNS-01 with a provider Spaceship/Cloudflare supports in Traefik, or  
- Per-slug routers (impractical), or  
- Cloudflare proxy in front of `*.gosme.my` with origin cert on VPS

Document the chosen TLS path in Coolify after first successful HTTPS fetch.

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