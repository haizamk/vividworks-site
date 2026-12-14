# GOSME — **STG-E2E-1** acceptance (staging SaaS journey)

**Date (UTC):** 2026-12-14  
**Owner:** Khairul Haizam  
**Status:** **ACCEPTED**

---

## Criteria (roadmap §F)

| # | Criterion | Result | Evidence |
|---|-----------|--------|----------|
| 1 | Register on staging API | **PASS** | `staging-w1-happy-path-e2e.sh` |
| 2 | Email verification | **PASS** | Coolify verify helper (lowercase email in DB) |
| 3 | Onboarding 201 + tenant + `free` | **PASS** | Same script |
| 4 | Project 201 | **PASS** | Same script |
| 5 | Design-gen on staging W1; not prod stub-only path | **PASS** | `delivery_classification: sync_completed`; SiteSpec on hub `generations` row |
| 6 | Evidence log (ids + timestamp) | **PASS** | `/opt/cursor/artifacts/staging-w1-happy-20261214T132559Z.json`; project `vw_w1happy_01m9tbppqzc8ayfqzc33pp6sqj` |
| 7 | No production W1 spend in this acceptance | **PASS** | Target `api-staging.vividworks.my` only |

**Historical baseline:** I4.9D controlled test (PMR v1.9 §6) — `sync_completed` ~21 s, 2026-12-08.

**Automation:** `docs/infrastructure/scripts/staging-w1-happy-path-e2e.sh`

---

## Owner sign-off

| Role | Name | Date (UTC) |
|------|------|------------|
| Owner | Khairul Haizam | 2026-12-14 |