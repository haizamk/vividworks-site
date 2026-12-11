# PUB-IMMUTABLE-1 — Immutable release publish + public API hosting (MVP)

**Date (UTC):** 2026-12-11  
**Canonical ref:** `main` @ `2cc954937d84f9ebf66c3f2b05b24c780eef35b1`  
**Production:** Not deployed.

## Staging acceptance (2026-12-11 UTC)

| Step | Result |
|------|--------|
| Coolify deploy API + SPA @ `2cc9549` | **Done** (deployments `ebfa4aee-…`, `dbfdbb15-…`) |
| `php artisan migrate --force` (`site_releases`) | **DONE** |
| `POST …/publish` (gen `f932d2fe-c9fd-4c24-bc15-59d0dab90cad`) | **201** |
| Public `GET …/site-releases/{id}/pages/index.html` (no auth) | **200** |
| Public `GET …/assets/site.css` | **200** |

## Summary

After SiteSpec is stored on a generation, project owners can **publish** an immutable static copy. Each publish creates a new `site_releases` row and copies render output to `storage/app/releases/{uuid}/`. Anonymous clients can fetch HTML/CSS via unguessable release UUID (no Sanctum).

| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| `POST` | `/api/generations/{generationId}/publish` | Sanctum + verified + `ProjectAuthorizer` | Render (if needed) + copy to release prefix → 201 |
| `GET` | `/api/site-releases/{releaseId}` | Public (throttle) | Release metadata |
| `GET` | `/api/site-releases/{releaseId}/{filePath}` | Public (throttle) | Immutable `pages/*`, `assets/*`, `manifest.json` |

`ReleaseStoragePaths` constrains reads under the release `storage_prefix` (traversal guard). Public file responses use long-cache immutable headers.

## SPA

Studio **Editor**: when API project has `has_sitespec`, **Terbit ke URL** opens `EditorPublishModal` → `POST …/publish` and shows `urls.entry_url`.

## Tests

- `laravel/tests/Feature/SiteReleasePublishTest.php`
- Requires `packages/sitespec-renderer/dist/cli.js`

## Staging acceptance

```bash
curl -sS -X POST "https://api-staging.vividworks.my/api/generations/{uuid}/publish" \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/json"
# entry_url from JSON — no Bearer:
curl -sS "https://api-staging.vividworks.my/api/site-releases/{release-uuid}/pages/index.html" | head
curl -sS -o /dev/null -w "%{http_code}\n" \
  "https://api-staging.vividworks.my/api/site-releases/{release-uuid}/assets/site.css"
```

Run `php artisan migrate --force` on staging API after deploy.

## Out of scope (later milestones)

- Custom subdomain / HOST-SUBDOMAIN-1
- R2/CDN edge hosting
- Overwriting an existing release (by design: each publish is a new UUID)