# HOST-SUBDOMAIN-1 — Publication registry + subdomain routing (MVP)

**Date (UTC):** 2026-12-11  
**Builds on:** PUB-IMMUTABLE-1 (`site_releases`, immutable files)  
**Canonical ref:** `main` @ `5aff549ea0557c4bcad0ff2f47a8202435fabf9e`  
**Production:** Not deployed.

## Staging acceptance (2026-12-11 UTC)

| Step | Result |
|------|--------|
| API + SPA deploy @ `5aff549` | **Done** |
| `php artisan migrate --force` (`site_publications`) | **DONE** |
| `POST …/publish` + `{ "slug": "spae2e-demo" }` | **201** — `site_url` `https://spae2e-demo.sites-staging.vividworks.my/` |
| Container nginx + Laravel (direct `Host: spae2e-demo…`) | **200** HTML + CSS |
| Public DNS `*.sites-staging` + Traefik edge | **PARTIAL** — wildcard dynamic config added; edge still **503** until DNS/cert/service wiring verified on Cloudflare |

Operator: confirm Cloudflare `*.sites-staging.vividworks.my` proxied to origin and Traefik cert for wildcard (or per-host ACME).

## Summary

Project owners can register a **DNS-safe slug** and point it at an immutable `site_releases` row. Anonymous visitors open:

`https://{slug}.{parent_host}/`

| Piece | Behaviour |
|-------|-----------|
| `site_publications` | One row per `project_id`; unique `(parent_host, slug)` |
| `POST …/publish` + `{ "slug": "kedai-demo" }` | Publish release **and** activate subdomain |
| `PUT /api/projects/{id}/publication` | Repoint slug / active release without a new publish |
| `GET /api/projects/{id}/publication` | Owner metadata + `site_url` |
| Nginx `site-publish.conf` | `{slug}.{SITE_PUBLISH_PARENT_HOST}` → Laravel (not Vite SPA) |
| Laravel `routes/site-publish.php` | Host-based static file serving from active release |

**Config:** `config/site-publishing.php`, env `SITE_PUBLISH_PARENT_HOST` (default staging: `sites-staging.vividworks.my`).

## Out of scope

- Cloudflare R2 + shared Worker (unchanged)
- Custom apex domains per customer
- Automatic DNS / Traefik changes from CI (manual Coolify step below)

## Staging infrastructure (operator)

1. **DNS:** `*.sites-staging.vividworks.my` → same origin as `api-staging` (Cloudflare proxied OK).
2. **Coolify / Traefik:** Add HTTPS router on staging API app for  
   `HostRegexp(\`^[a-z0-9-]+\.sites-staging\.vividworks\.my$\`)` → same container port 80.
3. **Container env:** `SITE_PUBLISH_PARENT_HOST=sites-staging.vividworks.my` (matches Laravel config).
4. `php artisan migrate --force` for `site_publications`.

## Acceptance (curl pattern)

```bash
# After Bearer publish with slug:
curl -sS "https://kedai-demo.sites-staging.vividworks.my/" | head
curl -sS -o /dev/null -w "%{http_code}\n" \
  "https://kedai-demo.sites-staging.vividworks.my/assets/site.css"
```

## Tests

- `laravel/tests/Feature/SitePublicationHostTest.php`