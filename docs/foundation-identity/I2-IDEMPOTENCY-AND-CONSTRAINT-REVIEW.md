# I2 — idempotency and constraint review

**Date:** 8 December 2026 (MYT)  
**Scope:** Code port review — **no new migrations** in this task

---

## A. Personal tenant uniqueness

| Layer | Finding |
|-------|---------|
| **Database** | Unique `(tenant_id, user_id)` on `tenant_memberships` only — does **not** prevent one user from holding memberships on **multiple** tenants. |
| **Application** | `PersonalTenantResolver::forUser()` returns the **first** tenant by `created_at` for which the user has a membership. |
| **Onboarding** | Before create: `forUser()` short-circuit → **200**. Inside `DB::transaction`: second `forUser()` check (sequential race mitigation). |
| **Gap** | Two **concurrent** first-time onboarding requests could still create two tenants + two memberships for the same user (no row lock / no unique on `user_id`). |

**Proposal (owner approval, separate migration):** partial unique index on `tenant_memberships(user_id)` for MVP “one personal tenant” **or** advisory lock on `users.id` for onboarding — **not implemented** in this PR.

---

## B. Subscription uniqueness

| Layer | Finding |
|-------|---------|
| **Database** | No unique constraint on `(tenant_id, plan_code, status)`. |
| **Application** | Subscription row created **once** inside onboarding transaction; idempotent path returns **before** any create on repeat calls. |
| **Gap** | Concurrent duplicate onboard (§A) could create two `free`/`active` rows for different tenants same user; duplicate for **same** tenant on retry is prevented by app idempotency, not DB. |

**Proposal:** partial unique index: one `active` subscription per `tenant_id` (architecture §5.3) — **documented only**.

---

## C. Concurrency

| Scenario | Mitigation today | Residual risk |
|----------|------------------|---------------|
| Sequential double POST | `forUser()` + in-transaction recheck | Low |
| Parallel double POST | None at DB level | Medium — duplicate personal tenants |
| Repeat after partial failure | Transaction rollback (tested) | Low |

**Recommendation:** Accept for staging gate if onboarding is single-threaded per user; add lock/unique in follow-up if load tests require it.

---

## D. Changes in this port vs staging image

| Item | Staging | Canonical repo |
|------|---------|----------------|
| `POST /api/onboarding` middleware | `auth:sanctum` only | **`verified` added** (D-EMAIL-V) |
| Onboarding transaction | Simple create | In-transaction `forUser()` recheck + `created` flag for 200/201 |
| Schema | Four migrations | **Byte-aligned** with staging migrations |