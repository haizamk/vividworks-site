# PUB-ROLLBACK-1 — Publication rollback (pointer swap)

**Date (UTC):** 2026-12-11  
**Builds on:** HOST-SUBDOMAIN-1 + PUB-IMMUTABLE-1  
**Production:** Not deployed.  
**Merged:** `main` @ `3385f4c` (Origin PR #74).  
**Publish host (staging pilot):** `gosme.my` — `{slug}.gosme.my` (Spaceship DNS; see `GOSME-PUBLISH-DNS-SPACESHIP-2026-12-11.md`).

## Summary

Immutable `site_releases` rows are never overwritten. **Rollback** repoints `site_publications.active_release_id` to an older release; the public slug keeps serving files from the chosen release directory.

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/api/projects/{projectId}/releases` | List releases + `is_active` |
| `POST` | `/api/projects/{projectId}/publication/rollback` | Body `{ "release_id" }` |
| `POST` | `/api/projects/{projectId}/publication/unpublish` | Clear active release (slug retained) |
| `GET` | `/api/projects/{projectId}/publication` | Adds `release_count`, `active_release` |

`PUT …/publication` (slug + release) remains for combined slug/repoint updates.

## SPA

Editor publish success view lists inactive releases with **Jadikan aktif** when `projectId` is known.

## Tests

- `laravel/tests/Feature/SitePublicationRollbackTest.php`

## Rollback runbook (staging)

```bash
# Bearer token — project must already have publication (slug set at least once)
curl -sS "https://api-staging.vividworks.my/api/projects/{project_id}/releases" \
  -H "Authorization: Bearer $TOKEN"
curl -sS -X POST "https://api-staging.vividworks.my/api/projects/{project_id}/publication/rollback" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"release_id":"<older-uuid>"}'
```

Verify public host serves HTML from rolled-back release (container `Host:` test or live subdomain when DNS ready).

## Staging acceptance (2026-12-11 UTC)

| Step | Result |
|------|--------|
| API deploy `SOURCE_COMMIT` `ddf0255…` | **Done** |
| `GET …/releases` (E2E project) | **200** — 2+ releases |
| `POST …/publication/rollback` | **200** — `active_release_id` swapped |
| Republish + slug → `site_url` | **201** — `https://spae2e-demo.gosme.my/` |

## Out of scope

- Deleting immutable release files from disk
- Automated alerting on publish failure (see OPS-PILOT-1 checklist for manual gates)