# I3 — test plan (PHPUnit + HTTP)

**Date:** 8 December 2026 (MYT)  
**Minimum:** 10 scenarios

---

## PHPUnit (`I3DesignGenerationAuthTest` — proposed file)

| # | Scenario | Setup | Expected |
|---|----------|-------|----------|
| T1 | Anonymous invoke | None | 401 |
| T2 | Unverified user | User without `email_verified_at` | 403 |
| T3 | Verified, no tenant | Verified user only | 403 onboarding message |
| T4 | Own project | I2 onboard + project | 202 (stub) |
| T5 | Wrong project_id | Another tenant's project in DB | 403 |
| T6 | Missing project_id | Valid user | 422 |
| T7 | Legacy orphan id | No `projects` row | 403 |
| T8 | Regression payload | Same as `DesignGenerationTest::request` | generation row created |
| T9 | Duplicate request_id | Two invokes same ids | 409 second call |
| T10 | Callback still works | Generation from T4 + callback secret | 200 path unchanged |

**Fixture pattern:** reuse `I2OnboardingTest` helpers or factory sequence: User → verify → onboard → project → token.

---

## Staging HTTP (mirror B1–B6)

Map to [I3-STAGING-ACCEPTANCE-CHECKLIST.md](./I3-STAGING-ACCEPTANCE-CHECKLIST.md).

---

## Tooling

- Local: SQLite `:memory:` + `RefreshDatabase`.  
- CI: `marketing-verify` / Laravel job when present.  
- Staging: sanitized curl scripts (no tokens in docs).