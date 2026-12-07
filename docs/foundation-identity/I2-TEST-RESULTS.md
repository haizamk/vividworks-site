# I2 — test results (local PHPUnit)

**Date:** 8 December 2026 (~00:20 MYT)  
**Environment:** Cloud agent VM — **SQLite `:memory:`** (`phpunit.xml`)  
**Command:** `cd laravel && ./vendor/bin/phpunit`

---

## Summary

| Metric | Value |
|--------|--------|
| Total tests | **106** |
| Passed | **105** |
| Skipped | **1** |
| Failed | **0** |
| Assertions | **781** |
| Duration | ~1.8s |

---

## I2 scenarios (`I2OnboardingTest`)

| # | Scenario | Result |
|---|----------|--------|
| 1 | Verified onboard → 201 + tenant/membership/subscription | Pass |
| 2 | Idempotent repeat → 200, same tenant count | Pass |
| 3 | Unverified onboard → 403, zero I2 rows | Pass |
| 4 | Verified project after onboard → 201, `vw_*` project_id | Pass |
| 5 | Unverified project → 403 | Pass |
| 6 | Project without onboard → 403 | Pass |
| 7 | Per-user tenant isolation | Pass |
| 8 | `public_id` UUID format | Pass |
| 9 | Global `project_id` uniqueness (DB) | Pass |
| 10 | Onboarding rollback on subscription failure | Pass |
| 11 | Pre-existing membership → 200, no duplicate tenant | Pass |

---

## Regression suites (unchanged behaviour)

| Suite | Result |
|-------|--------|
| `I1IdentityTest` | Pass |
| `I1PasswordResetTest` | Pass |
| `DesignGenerationTest` | Pass |
| `DesignCallbackTest` | Pass |
| `F1MockLifecycleTest` | Pass |
| Other unit/feature | Pass |

---

## Skipped

| Test | Reason |
|------|--------|
| (1 test in suite) | Pre-existing skip in Laravel test suite — not introduced by I2 |

---

## Not run

| Item | Reason |
|------|--------|
| Staging / production DB | **Forbidden** by task boundary |
| `artisan migrate` on shared DB | **Forbidden** — RefreshDatabase uses in-memory SQLite only |
| Deploy / Coolify | **Not authorized** |

---

## PHP tooling note

PHPUnit executed after local `php-cli` + `composer install` in `laravel/` (agent VM). CI on PR should run `laravel` tests per `marketing-verify.yml` if wired — confirm on PR checks.