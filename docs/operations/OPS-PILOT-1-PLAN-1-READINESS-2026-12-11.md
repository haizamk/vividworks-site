# OPS-PILOT-1 — Plan 1 staging pilot readiness checklist

**Date (UTC):** 2026-12-11  
**Scope:** Staging pilot of free-website-builder path (no production cutover)  
**Canonical repo:** `khairul-haizam/vividworks-site`

**GOSME addendum (12 December 2026):** Production GOSME publish + Worker delivery are **LIVE** (see `GOSME-POST-PR83-DEPLOY-2026-12-12.md`). **Day 5:** formal runbooks `GOSME-G-ALERT-RUNBOOK-2026-12-12.md`, `GOSME-G-RTO-RUNBOOK-2026-12-12.md`; summary `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md`.

## Pilot outcome

A verified test tenant can: register → wizard project → SiteSpec generation → render/preview → **publish** → optional **rollback** of live subdomain pointer, with documented backup/restore pointers.

## Gates (owner / ops)

| ID | Gate | Status (2026-12-11) |
|----|------|---------------------|
| G-PUB-1 | `site_releases` + `site_publications` migrations on staging API | **Implemented** — run `migrate --force` after deploy |
| G-PUB-2 | Publish + capability URL `GET /api/site-releases/{id}/…` | **Verified** staging (PUB-IMMUTABLE-1) |
| G-PUB-3 | Subdomain `https://{slug}.gosme.my` (Cloudflare + Worker) | **VERIFIED** production + staging (`demo-` prefix) — `GOSME-POST-PR83-DEPLOY-2026-12-12.md` |
| G-PUB-4 | Rollback API `POST …/publication/rollback` | **Implemented** (PUB-ROLLBACK-1) |
| G-BACKUP | Hub Restic snapshot before schema publish migrations | **Required** — reuse Phase F / SPA-API deploy runbook |
| G-RTO | RTO / who may invoke rollback | **DOCUMENTED** — proposed RTO table + procedures `GOSME-G-RTO-RUNBOOK-2026-12-12.md`; **owner numeric sign-off REQUIRED** |
| G-ALERT | Pager on publish pipeline failure | **PARTIAL** — runbook `GOSME-G-ALERT-RUNBOOK-2026-12-12.md`; n8n [API Health Monitor](https://n8n.vividai.my/workflow/hVb9F1OnXtmcyU57) + vm100 cron; publish-path pager **NOT STARTED** |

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

## Historically out of scope (superseded for GOSME ops — 12 Dec 2026)

The following were **not** in the 2026-12-11 staging-only pilot definition but are now **LIVE** for GOSME technical paths:

| Item | Status (12 Dec 2026) |
|------|----------------------|
| Production `api.vividworks.my` publish stack | **LIVE** — Docker Laravel, R2/KV enabled |
| R2 / Cloudflare Worker customer delivery | **LIVE** — `*.gosme.my` Worker |
| Marketing `vividworks.my` | **LIVE** (unchanged; separate from GOSME) |

## Still not in OPS-PILOT-1 acceptance scope

- **Authorized customer pilot** — **PARTIAL**: technical prod pilot `gosme-pilot-khairul-dec12` (Day 4, fixture SiteSpec); external **PILOT-SIGNOFF** still **NOT STARTED** — see `GOSME-DAY4-CUSTOMER-PILOT-REPORT-2026-12-12.md`
- Free-plan quota enforcement (ENT-FREE-1 / OD-3) — **NOT STARTED**
- Custom apex domains per customer — **deferred (OD-7)**
- Full **G-ALERT** publish slice — **NOT STARTED**; **G-ALERT** / **G-RTO** **runbooks DONE** (Day 5)