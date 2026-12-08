# I2 production E2E — controlled execution plan

**Date:** 8 December 2026 (MYT)  
**Baseline:** [I2-PRODUCTION-E2E-READINESS-AUDIT-2026-12-08.md](./I2-PRODUCTION-E2E-READINESS-AUDIT-2026-12-08.md) (accepted)  
**API:** `https://api.vividworks.my` (vm100, deploy fingerprint **`c1679af`**, I2 only — no I3)  
**Canonical `main` at plan time:** **`0943a0b`** (verify `git fetch origin main` before execution)

**Status:** **PLAN ONLY — no production mutations authorized by this document.**

---

## 1. Preconditions

| # | Precondition | Owner / operator |
|---|--------------|------------------|
| P1 | Written authorization to execute (separate message) after this plan is accepted | Khairul |
| P2 | Readiness audit accepted; prod **12** migrations and I2 tables (re-check optional via read-only vm100) | Operator |
| P3 | G6 dump exists: `pre-i2-g6-20261208T051917Z.dump` on hub (no new backup required unless policy says otherwise) | Document path only |
| P4 | Resend production mail operational (`noreply@mail.vividworks.my`, `APP_URL` = `https://api.vividworks.my`) | Per I1-A6 |
| P5 | Dedicated **receivable** test inbox (see §2) — not a sink domain | Khairul |
| P6 | Execution window: avoid rate-limit pile-up (`throttle:6,1` on register/login) | Operator |
| P7 | Results recorded in **`I2-PRODUCTION-E2E-EXECUTION-YYYY-MM-DD.md`** (create at run time; no secrets in git) | Operator |
| P8 | **Do not** deploy `main` I3 code during this test | Khairul |

**HTTP client note (prod @ `c1679af`):** For Sanctum-protected routes, send `Accept: application/json` on all requests so unauthenticated calls return **401 JSON** (not **500** from guest redirect).

---

## 2. Test identity strategy

### 2.1 Primary journey user (E1–E7)

| Field | Policy |
|-------|--------|
| Email | Owner-approved **receivable** address; prefer plus-tag e.g. `i2-prod-e2e+<UTCSTAMP>@<approved-domain>` (same pattern as A4.64 staging, but **production** Resend must deliver to this domain) |
| Password | Generated at run time; stored in **operator secret store only** (1Password / Cursor secrets / local — **never** commit) |
| `name` | `I2 Prod E2E <UTCSTAMP>` |
| `device_name` | `i2-prod-e2e-<UTCSTAMP>` |

**Do not use** `@test.vividworks.invalid` unless owner confirms inbound mail routing exists (unlikely on prod).

### 2.2 Secondary users (E8 only)

| Identity | Purpose |
|----------|---------|
| **U-unverified** | Register + login **before** E2 verify click → bearer, `email_verified: false` |
| **U-no-onboard** | Register + verify + login → **skip** onboarding |

Passwords and emails: same handling as §2.1; distinct plus-tags per user.

### 2.3 Email verification procedure (E2)

1. Complete **E1**; record `user_id` from JSON (uuid only — safe for git).
2. Open **owner inbox** (webmail); locate Resend message (subject per app locale, typically verify email).
3. Click verification link **once** in browser (or copy URL **only** into local notes, not git).
4. Expect JSON response `E-mel disahkan.` (or already-verified message on repeat).
5. **Never** paste full signed URL, token, or hash into repository or this plan’s execution log — log outcome + timestamp only.

### 2.4 Session token (E3+)

- Obtain via `POST /api/login`; keep `Authorization: Bearer <token>` in operator session only.
- Execution log may record: `token_length`, `email_verified` flag from login JSON — **not** the token string.

---

## 3. Execution order

Run **sequentially** in this order. Stop on abort criteria (§8).

| Phase | Steps |
|-------|--------|
| Identity | **E1** → **E2** → **E3** |
| I2 happy path | **E4** (first) → **E5** → **E6** → **E7** |
| Negatives | **E8a** → **E8b** → **E8c** (separate users where noted) |

**E7 placement:** After **E5** so idempotency is proven with an existing project row (matches staging D2).

---

## 4. Steps E1–E8

### E1 — Register (primary user)

| Item | Specification |
|------|-----------------|
| Method | `POST /api/register` |
| Auth | None |
| Headers | `Content-Type: application/json`, `Accept: application/json` |
| Body | `{ "name", "email", "password", "password_confirmation" }` (min password per `Password::defaults()`) |
| Expected HTTP | **201** |
| Expected JSON | `message`: Pendaftaran berjaya…; `user_id`: uuid |
| DB effect | One `users` row; `email_verified_at` null; verification notification queued |
| Evidence | HTTP status, `user_id`, timestamp MYT; Resend “sent” if checked in panel |

---

### E2 — Verify email (production flow)

| Item | Specification |
|------|-----------------|
| Method | `GET /api/email/verify/{id}/{hash}` |
| Auth | Laravel **signed URL** (from mail) |
| Expected HTTP | **200** (first success); **200** with sudah disahkan if repeated |
| Failure modes | **403** invalid/expired signature or hash |
| DB effect | `users.email_verified_at` set |
| Evidence | Response message text only; no URL in git |

---

### E3 — Login (primary user)

| Item | Specification |
|------|-----------------|
| Method | `POST /api/login` |
| Auth | None |
| Body | `{ "email", "password", "device_name" }` |
| Expected HTTP | **200** |
| Expected JSON | `token` (opaque); `email_verified`: **true** |
| DB effect | `personal_access_tokens` row |
| Evidence | `email_verified`, token length; store token locally for subsequent steps |

---

### E4 — Onboarding (first call)

| Item | Specification |
|------|-----------------|
| Method | `POST /api/onboarding` |
| Auth | `Authorization: Bearer <primary token>` |
| Body | `{}` or empty JSON |
| Expected HTTP | **201** |
| Expected JSON | `message`: Onboarding berjaya.; `tenant_id` (uuid); `slug`; `plan_code`: `free` |
| DB effect | One `tenants`, one `tenant_memberships` (role `owner`), one `subscriptions` (`free`/`active`) |
| Evidence | Capture `tenant_id`, `slug` (uuids/slugs OK in execution log) |

---

### E5 — Create project

| Item | Specification |
|------|-----------------|
| Method | `POST /api/projects` |
| Auth | Bearer primary + verified |
| Body | `{ "display_name": "I2 Prod E2E <UTCSTAMP>" }` |
| Expected HTTP | **201** |
| Expected JSON | `message`; `project_id`; `public_id`; `display_name` |
| Format checks | `project_id` matches `^vw_[a-z0-9]+_[a-z0-9]+$` (see `ProjectIdGenerator`); length ≤ 64; `public_id` valid UUID |
| Public URL rule | **No** assertion on marketing URLs containing `project_id` — internal id only in API JSON / F1 payloads |
| DB effect | One `projects` row linked to tenant from E4 |
| Evidence | `project_id`, `public_id` in execution log (operational ids, not customer PII) |

---

### E6 — Ownership verification

**No new production endpoint.** Use layered evidence:

| Layer | Method | When | Pass criterion |
|-------|--------|------|----------------|
| **E6-A (API)** | Correlate E4 + E5 | Always | Same bearer succeeds on `POST /api/projects` after E4; E5 returns 201 with consistent tenant-scoped ids |
| **E6-B (read-only DB)** | vm100 scoped SELECT via `php artisan tinker` **read-only** | **Requires owner OK for DB read in execution auth** | For primary `user_id`: exactly **1** owner membership; **1** active free subscription for that tenant; **1** project with `created_by_user_id` = user and `project_id` = E5 value; **no** second tenant for user |
| **E6-C (isolation)** | Optional during E8 / second user | If U-no-onboard creates project | User B’s `project_id` ≠ user A’s; tenants differ |

If owner **forbids** E6-B: rely on **E6-A + E6-C** only and mark ownership **PARTIALLY VERIFIED** in execution record.

**BLOCKED:** `GET /api/projects/{id}` — does not exist. **Do not** add one for this test.

**Do not** query unrelated `users` / `projects` rows (no `SELECT * FROM projects` without `user_id` filter).

---

### E7 — Onboarding idempotency (repeat)

| Item | Specification |
|------|-----------------|
| Method | `POST /api/onboarding` (second call, same token as E4) |
| Expected HTTP | **200** |
| Expected JSON | `message`: Onboarding sudah lengkap.; same `tenant_id` / `slug` as E4 |
| DB effect | **No** new tenant; **no** duplicate owner membership; **no** second active free subscription |
| Evidence | Compare `tenant_id` to E4; optional E6-B counts unchanged |

---

### E8 — Negative access (prepare only)

Execute only in authorized run; order below.

#### E8a — Unverified onboarding (U-unverified)

| Item | Specification |
|------|-----------------|
| Setup | Register **U-unverified**; `POST /api/login` **without** completing E2 for that user |
| Method | `POST /api/onboarding` with U-unverified bearer |
| Expected HTTP | **403** |
| Expected | Laravel verified middleware (email not verified) |
| DB | No new tenant for U-unverified |

#### E8b — Project without onboarding (U-no-onboard)

| Item | Specification |
|------|-----------------|
| Setup | Register, verify, login **U-no-onboard**; **do not** call onboarding |
| Method | `POST /api/projects` with body `{ "display_name": "…" }` |
| Expected HTTP | **403** |
| Expected JSON | `message` contains onboarding requirement (PersonalTenantResolver) |
| DB | No `projects` row for U-no-onboard |

#### E8c — Anonymous onboarding

| Item | Specification |
|------|-----------------|
| Method | `POST /api/onboarding` **without** `Authorization` |
| Headers | `Accept: application/json` |
| Expected HTTP | **401** |
| DB | None |

---

## 5. Evidence to capture (execution log template)

Store under `docs/operations/I2-PRODUCTION-E2E-EXECUTION-<date>.md` or `/opt/cursor/artifacts/` — **no secrets**.

| Field | Include |
|-------|---------|
| Run id | UTC timestamp |
| Operator | Name |
| `main` / prod commit | `0943a0b` / `c1679af` fingerprint |
| Per step E1–E8 | HTTP status, selected JSON keys (no token/password/url) |
| `user_id`, `tenant_id`, `project_id`, `public_id` | Allowed |
| Resend | sent/bounced timestamp only |
| E6-B | Counts and booleans only (e.g. `memberships=1`) |
| Verdict | PASS / FAIL / BLOCKED per step |

Optional: redacted screenshot hashes filenames only.

---

## 6. Cleanup plan (not executed — separate approval)

| Action | Scope | Approval |
|--------|--------|----------|
| Delete test users | Primary + U-unverified + U-no-onboard | **Owner + DB write** |
| Delete tenants / memberships / subs / projects | Rows tied to test users only | **Owner** |
| Revoke Sanctum tokens | `personal_access_tokens` for test users | **Owner** |
| Leave rows in place | Tagged email; inert data | **Owner policy** |

**Default recommendation:** Leave test users **in place** until post-I3 gate unless PII policy requires removal. Document decision in execution log.

**This plan does not authorize cleanup.**

---

## 7. Rollback / abort criteria

**Abort immediately** (do not continue E-steps; notify owner):

| Condition | Action |
|-----------|--------|
| Unexpected **5xx** on register/login/onboard/project | Stop; capture response body (no secrets); no retries that hammer throttle |
| **500** on anon onboard (E8c) without `Accept` | Retry once with `Accept: application/json`; if still 500, note config drift vs staging |
| Migration count ≠ **12** mid-test | Stop; no ad-hoc migrate |
| Duplicate tenant on E7 | **FAIL** — stop and incident doc |
| Resend failure / no verify mail within 15 min | Stop at E2; do not bypass verification |

**Rollback (owner only):** restore G6 dump; redeploy pre-I2 artifact — per [I2-PRODUCTION-EXECUTION-2026-12-08.md](../foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md). **Not** part of E2E run.

---

## 8. Actions requiring separate owner authorization

| Action | Authorization |
|--------|----------------|
| Any **E1–E8** HTTP mutation on `api.vividworks.my` | **Explicit** «execute I2 prod E2E» (or equivalent) |
| **E6-B** read-only DB on vm100 | Include in execution authorization or separate ops OK |
| **Cleanup** §6 | Separate written OK |
| **I3** deploy / F1 gate change | Separate I3 prod gate |
| **Deploy** vm100 to newer `main` | Separate from E2E |

---

## 9. Tests that cannot be performed safely / limitations

| Item | Reason |
|------|--------|
| Ownership via public GET API | No approved read endpoint — use §E6 layers |
| Full mail content in repo | Secrets / PII |
| Automated CI on prod | Policy — manual controlled run |
| F1 `design-generations` ownership on prod | I3 not deployed; F1 still public — **out of scope** |
| Concurrent onboarding stress | Out of minimum sequence (staging already smoked) |

---

## 10. Success criteria (post-execution, not claimed now)

Minimum for **I2 prod E2E PASS**:

- **E1–E5** and **E7** PASS  
- **E6** PASS (E6-A minimum; E6-B if authorized)  
- **E8a–E8c** PASS if negatives included in scope  

Then readiness audit can be superseded by an execution record recommending **I2 operational sign-off** before **I3 production gate**.

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Initial plan (no execution) |