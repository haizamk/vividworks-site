# I2 — test results (local PHPUnit)

**Date:** 8 December 2026 (~00:35 MYT)  
**Branch:** `cursor/i2-repository-consolidation` (concurrency pass)  
**Environment:** SQLite `:memory:` (`phpunit.xml`)  
**Command:** `cd laravel && ./vendor/bin/phpunit`

---

## Summary (latest run)

| Metric | Value |
|--------|--------|
| Total tests | **108** |
| Passed | **107** |
| Skipped | **1** |
| Failed | **0** |
| Assertions | **790** |
| Duration | ~1.8s |

---

## I2 scenarios (`I2OnboardingTest`)

| # | Scenario | Result |
|---|----------|--------|
| 1 | First onboard → 201, one tenant | Pass |
| 2 | Repeat onboard → 200, no duplicate tenant | Pass |
| 3 | Repeat onboard → single owner membership + single free/active sub | Pass |
| 4 | Membership without subscription → onboard repairs sub | Pass |
| 5 | Unverified onboard → 403, zero I2 rows | Pass |
| 6 | Project flows / isolation / UUID / unique project_id | Pass |
| 7 | Transaction rollback on subscription failure | Pass |
| 8 | Pre-existing membership → 200 | Pass |

---

## Regression

| Suite | Result |
|-------|--------|
| I1 identity + password reset | Pass |
| F1 design generation / callback / lifecycle | Pass |
| Unit validators | Pass |

---

## Concurrency testing limitation

| Method | Status |
|--------|--------|
| Parallel HTTP / dual-session Postgres `FOR UPDATE` | **Not run** (forbidden: no shared staging/prod DB) |
| SQLite PHPUnit proving row-lock races | **Not claimed** — sequential tests only |

Post-merge validation plan: see [I2-IDEMPOTENCY-AND-CONSTRAINT-REVIEW.md](./I2-IDEMPOTENCY-AND-CONSTRAINT-REVIEW.md) §4.

---

## Boundaries

No `artisan migrate`, no staging/production DB, no deploy.