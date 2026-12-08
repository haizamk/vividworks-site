# I2 staging — acceptance checklist (pre-implementation gate)

**Date:** 7 December 2026 (MYT)  
**Use when:** Owner approves port/implementation — **not** for this audit-only phase

---

## A. Documentation & governance

| # | Criterion | Owner | Guru | Evidence |
|---|-----------|-------|------|----------|
| A1 | I0 amended: D-PROJECT-COL, D-TENANT-RES → APPROVED (no reopen) | ☐ | ☐ | PR / I0 patch |
| A2 | Spike docs reviewed (audit, schema, API, F1, rollback) | ☐ | ☐ | This folder |
| A3 | Explicit **staging-only** migrate authorization recorded | ☐ | ☐ | Gate memo |
| A4 | Production I2 **explicitly out of scope** until second gate | ☐ | ☐ | |

---

## B. Repository consolidation

| # | Criterion | Pass |
|---|-----------|------|
| B1 | Four I2 migrations present in `vividworks-site` `main` | ☐ |
| B2 | Models `Tenant`, `TenantMembership`, `Subscription`, `Project` | ☐ |
| B3 | `OnboardingController`, `StoreProjectController`, support classes | ☐ |
| B4 | `routes/api.php` matches proposal | ☐ |
| B5 | `I2OnboardingTest` (+ extended cases) in repo | ☐ |
| B6 | Coolify staging build tracks `vividworks-site` commit (or documented exception) | ☐ |

---

## C. Database (staging)

| # | Criterion | Pass |
|---|-----------|------|
| C1 | `migrate:status` shows 12 migrations, batch 4 I2 | ☐ (already true today) |
| C2 | Tables match [I2-DATABASE-MIGRATION-SPIKE.md](./I2-DATABASE-MIGRATION-SPIKE.md) | ☐ |
| C3 | **50** `generations` rows unchanged post-migrate | ☐ |
| C4 | Hub backup / staging backup before any **new** migrate | ☐ |

---

## D. API behaviour (staging manual or automated)

| # | Scenario | HTTP | DB state |
|---|----------|------|----------|
| D1 | Verified user onboard | 201 | tenant + membership owner + sub free/active | ☐ |
| D2 | Repeat onboard same user | 200 | tenant count unchanged | ☐ |
| D3 | Unverified onboard (if allowed) | 201? | Owner policy | ☐ |
| D4 | Verified user create project | 201 | `projects` row, `vw_*` project_id, uuid public_id | ☐ |
| D5 | Unverified create project | 403 | No new project | ☐ |
| D6 | No onboard → create project | 403 | Message onboarding required | ☐ |
| D7 | Second user cannot use first tenant | 403/404 on wrong membership | ☐ |

---

## E. PHPUnit (staging CI or agent)

| # | Test | Pass |
|---|------|------|
| E1–E4 | `I2OnboardingTest` (existing staging) | ☐ |
| E5 | Additional cases from [test plan below](#f-phpunit-test-plan) | ☐ |
| E6 | `I1IdentityTest` + F1 suite regression | ☐ |

---

## F. PHPUnit test plan (minimum — Phase E spike)

| # | Scenario | Expected HTTP | Expected DB |
|---|----------|---------------|-------------|
| 1 | Verified onboard | 201 | tenant, membership owner, subscription active/free |
| 2 | Unverified onboard | **TBD** 403 or 201 per owner | — |
| 3 | Idempotent onboard | 200 second call | tenant count stable |
| 4 | Owner membership | — | role `owner` |
| 5 | Free subscription | — | plan_code `free`, status `active` |
| 6 | Verified create project | 201 | project row linked to tenant |
| 7 | Unverified create project | 403 | no row |
| 8 | Cross-tenant access | 403 | — |
| 9 | Global unique project_id | — | DB unique violation on duplicate |
| 10 | public_id is UUID | — | format valid |
| 11 | F1 legacy generation untouched | — | count 50 unchanged |
| 12 | Onboarding transaction rollback | 500 injected | no partial tenant |

---

## G. F1 / I3 boundary

| # | Criterion | Pass |
|---|-----------|------|
| G1 | `POST /api/ai/design-generations` still public until I3 gate | ☑ (audited 8 Dec; see I3-STAGING-AUDIT-REPORT) |
| G2 | Documented mapping project_id vs public_id for clients | ☐ |

---

## H. Production isolation

| # | Criterion | Pass |
|---|-----------|------|
| H1 | vm100 migration count remains **8** during I2 staging work | ☐ |
| H2 | No I2 routes deployed to prod API | ☐ |
| H3 | Marketing prod unchanged | ☐ |

---

**Sign-off:** Khairul _______________  Guru _______________  Date _______________