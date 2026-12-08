# I2 production E2E — execution record

**Date:** 8 December 2026 (MYT)  
**Authorization:** Khairul — explicit «I2 PRODUCTION E2E EXECUTION» (8 Dec 2026)  
**Plan:** [I2-PRODUCTION-E2E-EXECUTION-PLAN.md](./I2-PRODUCTION-E2E-EXECUTION-PLAN.md)  
**API:** `https://api.vividworks.my`  
**Run id:** `20261208T073012Z`  
**Operator:** Cursor Cloud Agent  

**No passwords, bearer tokens, or verification URLs are stored in this document.**

---

## 1. Preconditions (before first mutation)

| # | Check | Result | Evidence (MYT / UTC) |
|---|--------|--------|----------------------|
| P1 | Owner execution authorization | **PASS** | This run |
| P2 | Prod **12** migrations + I2 tables | **PASS** | vm100 `migrate:status` — batch [3] four `2026_12_01_*` tables; `migrations=12` |
| P3 | G6 backup present | **PASS** | Hub `sudo ls` — `pre-i2-g6-20261208T051917Z.dump` (30955 bytes, 8 Dec ~21:19 MYT). Agent SSH user cannot read file directly; presence confirmed via sudo |
| P4 | Deployment fingerprint **I2-only** (`c1679af` layout) | **PASS** | vm100 `routes/api.php`: onboarding/projects inside `auth:sanctum`+`verified`; `design-generations` **outside** group; `ProjectAuthorizer` **absent** |
| P5 | Dedicated inbox receives verification mail | **PASS** | Gmail delivery to `vpsrush+i2-prod-e2e-20261208T073012Z@gmail.com` at **2026-12-08 15:30:39 MYT** (07:30:39Z); analogous for E8 users |
| P6 | `Accept: application/json` on API calls | **PASS** | All steps below |
| P7 | `GET /api/health` | **PASS** | **200** `ok:true`, `storage:postgres` before E1 |

Exact git SHA on vm100 was **not** re-verified (no `.git` on app path); structural fingerprint matches documented **`c1679af`** behaviour.

---

## 2. Test identities (no secrets)

| Role | `user_id` | Email tag pattern (inbox: owner Gmail) |
|------|-----------|----------------------------------------|
| Primary (E1–E7, E6-B) | `01a2548f-c67d-71b4-81c7-ce3d1a21a821` | `vpsrush+i2-prod-e2e-20261208T073012Z@gmail.com` |
| U-unverified (E8a) | `01a25490-489b-730c-8d93-4af378ce5e8e` | `vpsrush+i2-uv-20261208T073012Z@gmail.com` |
| U-no-onboard (E8b) | `01a25490-6270-7289-a75d-d246e37c0c6b` | `vpsrush+i2-noob-20261208T073012Z@gmail.com` |

Passwords and tokens: operator session only (`/tmp`, not committed).

---

## 3. Step results

Timestamps approximate **MYT** from API/mail observation window **15:30–15:32**, 8 Dec 2026.

### E1 — Register (primary)

| Field | Value |
|-------|--------|
| HTTP | **201** |
| `message` | Pendaftaran berjaya. Sila sahkan e-mel anda. |
| `user_id` | `01a2548f-c67d-71b4-81c7-ce3d1a21a821` |
| **Verdict** | **PASS** |

### E2 — Verify email (production flow)

| Field | Value |
|-------|--------|
| Mail | Received; `Verify your email address` from `noreply@mail.vividworks.my` |
| HTTP | **200** |
| `message` | E-mel disahkan. |
| **Verdict** | **PASS** |

### E3 — Login (primary)

| Field | Value |
|-------|--------|
| HTTP | **200** |
| `email_verified` | `true` |
| `token` | Present (length recorded locally, not here) |
| **Verdict** | **PASS** |

### E4 — First onboarding

| Field | Value |
|-------|--------|
| HTTP | **201** |
| `message` | Onboarding berjaya. |
| `tenant_id` | `01a25490-285b-7132-b207-98d845f0bca1` |
| `slug` | `i2-prod-e2e-20261208t073012z` |
| `plan_code` | `free` |
| **Verdict** | **PASS** |

### E5 — Create project

| Field | Value |
|-------|--------|
| HTTP | **201** |
| `message` | Projek dicipta. |
| `project_id` | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` (length **38**, matches `^vw_[a-z0-9]+_[a-z0-9]+$`) |
| `public_id` | `8e1e87d2-bfdb-4605-b5ec-680501935194` (UUID) |
| `display_name` | I2 Prod E2E 20261208T073012Z |
| **Verdict** | **PASS** |

### E6 — Ownership verification

| Layer | Result |
|-------|--------|
| **E6-A** | Same bearer: E4 **201** then E5 **201**; ids consistent with tenant onboarding |
| **E6-B** | vm100 scoped read (user `01a2548f-c67d-71b4-81c7-ce3d1a21a821`, project `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j`, tenant `01a25490-285b-7132-b207-98d845f0bca1`): `memberships=1`, `owner_memberships=1`, `tenants_for_user=1`, `active_free_subs=1`, `project_by_creator=1`, `project_tenant_match=1` |
| **E6-C** | Not exercised (U-no-onboard did not create a project). Isolation via distinct tenants for secondary users implied by failed E8 paths only |

| **Verdict** | **PASS** (E6-A + E6-B) |

### E7 — Onboarding idempotency

| Field | Value |
|-------|--------|
| HTTP | **200** |
| `message` | Onboarding sudah lengkap. |
| `tenant_id` | Same as E4 (`01a25490-285b-7132-b207-98d845f0bca1`) |
| **Verdict** | **PASS** |

### E8a — Unverified onboarding rejection

| Field | Value |
|-------|--------|
| Setup | Register + login **without** verify click; `email_verified: false` on login |
| HTTP | **403** |
| `message` | Your email address is not verified. |
| **Verdict** | **PASS** |

### E8b — Project without onboarding

| Field | Value |
|-------|--------|
| Setup | Register, verify mail, login; **no** `POST /api/onboarding` |
| HTTP | **403** |
| `message` | Onboarding diperlukan. Panggil POST /api/onboarding. |
| **Verdict** | **PASS** |

### E8c — Anonymous onboarding

| Field | Value |
|-------|--------|
| HTTP | **401** |
| `message` | Unauthenticated. |
| **Verdict** | **PASS** |

---

## 4. Overall verdict

| Scope | Result |
|-------|--------|
| E1–E8 (authorized matrix) | **PASS** — all steps completed as specified |
| Customer impact | **None observed** — no 5xx; no duplicate tenant/subscription on primary user; queries scoped to test `user_id`s only |

**I2 production E2E (register → verify → login → onboard → project → ownership → idempotency → negatives)** is **operationally verified** on `api.vividworks.my` for this run.

---

## 5. Not in scope / follow-ups

| Item | Status |
|------|--------|
| Cleanup of test users/rows | **Not executed** — requires separate authorization |
| Rollback / redeploy | **Not executed** |
| I3 / F1 gate on production | **Unchanged** |
| `redirectGuestsTo` / anon **401** without `Accept` | Not regression-tested (all calls used `Accept: application/json`) |

---

## 6. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Controlled E2E execution record |