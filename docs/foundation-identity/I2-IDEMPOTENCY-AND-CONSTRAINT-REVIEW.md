# I2 — idempotency and constraint review

**Date:** 8 December 2026 (MYT)  
**Updated:** concurrency fix on branch `cursor/i2-repository-consolidation` (post-`67207fa`)  
**Scope:** Application locking + test plan — **no new migrations executed**

---

## 1. Race condition (exact behaviour before fix)

**Setup:** Two HTTP requests, same user, first-time onboarding, both pass the **pre-transaction** `PersonalTenantResolver::forUser()` check (still `null`).

**Timeline without row locks:**

| Step | Request A | Request B |
|------|-----------|-----------|
| 1 | `forUser()` → null | `forUser()` → null |
| 2 | `BEGIN` | `BEGIN` |
| 3 | In-txn `forUser()` → null | In-txn `forUser()` → null |
| 4 | `INSERT tenant` T1 | `INSERT tenant` T2 |
| 5 | `INSERT membership` (T1, user) | `INSERT membership` (T2, user) |
| 6 | `INSERT subscription` free/active ×2 | |
| 7 | `COMMIT` | `COMMIT` |

**Result:** Two tenants, two owner memberships for one user, two active free subscriptions (on different tenants). Unique `(tenant_id, user_id)` does **not** prevent this because each membership uses a **different** `tenant_id`.

**Root cause:** Read-check-then-insert without **serializing** onboarding per authenticated `users` row; in-transaction `forUser()` recheck is a plain `SELECT` — concurrent txns can both see no membership before either completes. // pragma: allowlist secret

---

## 2. Application-level locking strategy (implemented)

### 2.1 User row `lockForUpdate()`

Inside `DB::transaction`, **first** statement:

```php
User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
```

**Why it fits D-TENANT-RES:**

- Onboarding is always for the **authenticated** user; no client tenant header.
- Locks a stable row (`users.id`) already tied to Sanctum session.
- Second concurrent onboarding for the **same user** blocks until the first transaction commits, then sees membership via `forUser()` → idempotent **200**.

**Scope:** Serializes **per user**, not globally — different users onboard in parallel.

### 2.2 Tenant row `lockForUpdate()` for subscriptions

`ensureFreeActiveSubscription(Tenant $tenant)`:

1. `Tenant::whereKey($id)->lockForUpdate()->first()`
2. If no `subscriptions` row with `plan_code=free` and `status=active` for that `tenant_id`, `INSERT` one.

Used on:

- **Existing tenant** path (in-txn recheck found membership).
- **New tenant** path (after membership insert).

**Why:** If two flows ever targeted the same tenant (retries, repair path), subscription creation is serialized at tenant granularity.

### 2.3 Transaction boundary

All of the following remain in **one** `DB::transaction`:

- User lock → tenant lookup → optional tenant + membership create → `ensureFreeActiveSubscription`.

Rollback on failure still drops partial tenant/membership/subscription (PHPUnit covered).

---

## 3. Subscription uniqueness analysis

| Guarantee | Mechanism | PostgreSQL concurrent? |
|-----------|-----------|-------------------------|
| One free/active per tenant **during onboarding** | User lock + tenant lock + existence check before insert | **Yes**, when locks are honoured (production PG) |
| One free/active per tenant **across all code paths** | Not fully guaranteed — only onboarding calls `ensureFreeActiveSubscription` | Other writers could duplicate without DB constraint |
| One personal tenant per user | User lock + membership recheck | **Yes** for onboarding endpoint only |

**Application checks alone** are insufficient without locks or unique indexes; locks address onboarding races **without schema change**.

---

## 4. PostgreSQL considerations

- `SELECT … FOR UPDATE` on `users` blocks concurrent onboarding transactions that also lock the same user row.
- Default isolation `READ COMMITTED` is sufficient with explicit row locks.
- SQLite (PHPUnit `:memory:`) does not model Postgres row-lock waiting the same way; **concurrency is not proven by PHPUnit alone**.

**Integration test plan (post-approval, staging or CI Postgres):**

1. Open two DB sessions; `BEGIN` both.
2. Session A: `SELECT * FROM users WHERE id = $1 FOR UPDATE`.
3. Session B: same `FOR UPDATE` → **blocks** until A commits.
4. Hit `POST /api/onboarding` twice in parallel (e.g. `curl` background) with same bearer token; assert one tenant, one membership, one active free subscription for user.

---

## 5. Proposed database hardening (NOT implemented — owner approval)

### 5.1 One active subscription per tenant (recommended)

```sql
CREATE UNIQUE INDEX subscriptions_one_active_per_tenant
ON subscriptions (tenant_id)
WHERE status = 'active';
```

**Trade-off:** Prevents duplicate active rows from any code path; may need migration strategy if legacy data has duplicates (staging today: low row counts).

### 5.2 One personal tenant per user (stricter MVP)

Requires definable rule (e.g. all tenants are “personal” in I2 MVP):

```sql
CREATE UNIQUE INDEX tenant_memberships_one_personal_per_user
ON tenant_memberships (user_id);
```

**Trade-off:** Blocks future multi-tenant memberships per user; only adopt if product confirms single-tenant MVP.

---

## 6. Test coverage and limitations

| Test | Proves |
|------|--------|
| Sequential idempotent onboarding | 200, single tenant/membership/subscription |
| Membership without subscription → onboard | Subscription backfilled, no second tenant |
| Rollback on subscription failure | Zero rows |
| Unverified → 403 | No I2 rows |
| Full PHPUnit (I1 + F1 + I2) | Regression green on SQLite |

| **Not proven by local PHPUnit** | Reason |
|--------------------------------|--------|
| True parallel double onboarding | SQLite + single-threaded tests; no concurrent HTTP |

See [I2-TEST-RESULTS.md](./I2-TEST-RESULTS.md) for command output.

---

## 7. Remaining risks

| Risk | Mitigation |
|------|------------|
| Non-onboarding code inserts subscriptions | Partial unique index (proposal §5.1) |
| Manual DB edits / multiple tenants per user | Unique on `user_id` (proposal §5.2) or ops policy |
| Outer `forUser()` before txn (stale fast path) | Harmless — only skips txn when already onboarded; does not create duplicates |

---

## 8. Files changed (concurrency pass)

- `laravel/app/Http/Controllers/Api/OnboardingController.php` — user + tenant locks, `ensureFreeActiveSubscription`
- `laravel/tests/Feature/Auth/I2OnboardingTest.php` — membership/subscription duplication + orphan subscription cases
- This document, `I2-TEST-RESULTS.md`