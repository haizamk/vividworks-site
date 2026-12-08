# I3 staging — acceptance checklist (pre-implementation gate)

**Date:** 8 December 2026 (MYT)  
**Use when:** After I3 code merged; **before** production F1 gate

---

## A. Documentation

| # | Criterion | Owner | Evidence |
|---|-----------|-------|----------|
| A1 | I3 spike docs reviewed | ☐ | `I3-*.md` |
| A2 | D-TENANT-RES / D-EMAIL-V / D-LEGACY-47 unchanged | ☐ | |
| A3 | Staging-only deploy authorization | ☐ | |

---

## B. HTTP (staging)

| # | Scenario | HTTP | Pass |
|---|----------|------|------|
| B1 | Anonymous `POST /api/ai/design-generations` | **401** | ✅ (8 Dec 2026 — see `I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md`) |
| B2 | Unverified user + valid payload | **403** | ✅ |
| B3 | Verified, not onboarded | **403** | ✅ |
| B4 | Verified + onboarded + **foreign** `project_id` | **403** | ✅ |
| B5 | Verified + onboarded + **own** `project_id` | **202/200** (F1 mock) | ✅ |
| B6 | Callback without user token | **unchanged** (secret auth) | ✅ |

---

## C. Regression

| # | Suite | Pass |
|---|-------|------|
| C1 | `DesignGenerationTest` updated | ☐ |
| C2 | `I2OnboardingTest` | ☐ |
| C3 | `I1IdentityTest` | ☐ |

---

## D. Data

| # | Criterion | Pass |
|---|-----------|------|
| D1 | Legacy `generations` count stable unless test invoked | ☐ |
| D2 | No new orphan invokes from anonymous clients | ☐ |

**Sign-off:** Khairul _______________  Guru _______________  Date _______________