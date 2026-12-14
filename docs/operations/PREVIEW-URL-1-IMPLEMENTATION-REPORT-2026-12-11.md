# PREVIEW-URL-1 — Authenticated HTTP preview (staging)

**Date (UTC):** 2026-12-11  
**Canonical ref:** `main` after merge of `cursor/preview-url-1-cb10`  
**Production:** Not deployed.

## Summary

Laravel API exposes **owner-authenticated** render + static preview for SiteSpec generations:

| Method | Route | Purpose |
|--------|-------|---------|
| `POST` | `/api/generations/{generationId}/render` | Run `SiteRenderService` (idempotent) |
| `GET` | `/api/generations/{generationId}/preview` | Manifest + entry URL metadata |
| `GET` | `/api/generations/{generationId}/preview/{filePath}` | Serve `pages/*.html`, `assets/*.css`, `manifest.json` |

Authorization: `auth:sanctum` + `verified` + `ProjectAuthorizer` (same as `GET /api/generations/{id}`).

Paths are constrained under `renders/{project_id}/{generation_id}/` via `SitePreviewPathGuard` (no `..` traversal).

## SPA

Studio editor banner (**Projek API**):

- **Pratonton dalam Studio** — `/studio/preview?generation={uuid}` (iframe `srcDoc`, CSS inlined via authenticated fetch).
- **Buka pratonton (tab baharu)** — `fetchSelfContainedPreviewHtml` inlines `../assets/site.css` then blob tab.

**Production:** API routes active wherever Laravel prod image ships renderer CLI; SPA UX on **gosme.my** after 2026-12-14 deploy.

## Tests

- `laravel/tests/Feature/GenerationPreviewTest.php` (owner render + HTML 200, 403 non-owner, 404 before render, traversal rejected)
- Requires `packages/sitespec-renderer` built (`npm run build` in package)

## Staging acceptance (curl pattern)

```bash
# After Bearer token from POST /api/login — generation must have has_sitespec true
curl -sS -X POST "https://api-staging.vividworks.my/api/generations/{uuid}/render" \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/json"
curl -sS "https://api-staging.vividworks.my/api/generations/{uuid}/preview/pages/index.html" \
  -H "Authorization: Bearer $TOKEN" -o /tmp/preview.html
```

## Known limitations

- Preview HTML in blob tab does not resolve relative `/api/...` asset URLs without a future public preview host or signed asset URLs.
- No anonymous preview; no publish / immutable release (PUB-* milestones).