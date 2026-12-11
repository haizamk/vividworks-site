# OPS-PILOT-1 — Plan 1 staging pilot readiness checklist

**Date (UTC):** 2026-12-11  
**Scope:** Staging pilot of free-website-builder path (no production cutover)  
**Canonical repo:** `khairul-haizam/vividworks-site`

## Pilot outcome

A verified test tenant can: register → wizard project → SiteSpec generation → render/preview → **publish** → optional **rollback** of live subdomain pointer, with documented backup/restore pointers.

## Gates (owner / ops)

| ID | Gate | Status (2026-12-11) |
|----|------|---------------------|
| G-PUB-1 | `site_releases` + `site_publications` migrations on staging API | **Implemented** — run `migrate --force` after deploy |
| G-PUB-2 | Publish + capability URL `GET /api/site-releases/{id}/…` | **Verified** staging (PUB-IMMUTABLE-1) |
| G-PUB-3 | Subdomain `https://{slug}.gosme.my` (Cloudflare + Spaceship NS) | **Partial** — API `site_url` OK; zone onboarding + Phase A wildcard pending — see `GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md` |
| G-PUB-4 | Rollback API `POST …/publication/rollback` | **Implemented** (PUB-ROLLBACK-1) |
| G-BACKUP | Hub Restic snapshot before schema publish migrations | **Required** — reuse Phase F / SPA-API deploy runbook |
| G-RTO | RTO / who may invoke rollback | **OWNER DECISION REQUIRED** — not in repo I0 register |
| G-ALERT | Pager on publish pipeline failure | **NOT STARTED** — no metrics hook in MVP |

## Pre-pilot verification script (API)

1. `GET /api/health` → 200, `storage: postgres`
2. Auth: register/login/onboarding test user (`@test.vividworks.invalid`)
3. `POST /api/projects` → 201
4. `POST /api/ai/design-generations` → 202/200 until `has_sitespec`
5. `POST /api/generations/{id}/render` → 200
6. `POST /api/generations/{id}/publish` + slug → 201
7. `GET /api/projects/{id}/releases` → ≥1 release
8. Second publish → new `release_id`
9. `POST …/publication/rollback` to first release → `active_release_id` updated
10. Optional: `POST …/publication/unpublish` → subdomain returns 404 JSON until rollback/republish

## Evidence to attach for sign-off

- Coolify `SOURCE_COMMIT` on API + SPA
- Migration list includes `site_releases`, `site_publications`
- Curl or container-host check for rolled-back HTML
- Link to `PUB-*` implementation reports in `docs/operations/`

## Not in pilot scope

- Production `api.vividworks.my` / marketing go-live
- R2 / Cloudflare Worker hosting
- Free-plan quota enforcement (ENT-FREE-1 / OD-3)
- Custom apex domains per customer