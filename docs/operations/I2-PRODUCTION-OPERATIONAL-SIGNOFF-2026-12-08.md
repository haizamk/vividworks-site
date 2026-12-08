# I2 production — operational sign-off

**Date:** 8 December 2026 (MYT)  
**Owner:** Khairul  
**Canonical `main` (E2E evidence):** `461273f` — [I2-PRODUCTION-E2E-EXECUTION-2026-12-08.md](./I2-PRODUCTION-E2E-EXECUTION-2026-12-08.md)  
**Production deploy fingerprint (I2 code, pre-I3):** `c1679af`  
**API:** `https://api.vividworks.my` (vm100)

**Verdict:** **I2 PRODUCTION OPERATIONAL — SIGNED OFF** for the scoped journey below.

---

## 1. Evidence reviewed

| Document | Role |
|----------|------|
| [I2-PRODUCTION-E2E-READINESS-AUDIT-2026-12-08.md](./I2-PRODUCTION-E2E-READINESS-AUDIT-2026-12-08.md) | Structural readiness (read-only) |
| [I2-PRODUCTION-E2E-EXECUTION-PLAN.md](./I2-PRODUCTION-E2E-EXECUTION-PLAN.md) | Controlled test design |
| [I2-PRODUCTION-E2E-EXECUTION-2026-12-08.md](./I2-PRODUCTION-E2E-EXECUTION-2026-12-08.md) | Execution record |
| [I2-PRODUCTION-EXECUTION-2026-12-08.md](../foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md) | G5 migrate + deploy |

---

## 2. E1–E8 production E2E confirmation

| Step | Scope | Result |
|------|--------|--------|
| E1 | Register | **PASS** (201) |
| E2 | Verify (Resend prod) | **PASS** (200) |
| E3 | Login | **PASS** (200, verified) |
| E4 | First onboarding | **PASS** (201, `free`) |
| E5 | Create project | **PASS** (201, `vw_*` + UUID `public_id`) |
| E6 | Ownership | **PASS** (E6-A + owner-authorized E6-B) |
| E7 | Onboarding idempotency | **PASS** (200, same tenant) |
| E8a | Unverified onboard | **PASS** (403) |
| E8b | Project without onboard | **PASS** (403) |
| E8c | Anonymous onboard | **PASS** (401) |

Run id `20261208T073012Z`; test users remain in DB (cleanup not authorized).

---

## 3. Migration and route evidence

| Item | Evidence | Status |
|------|----------|--------|
| Migration count | **12** (I2 batch [3] × four `2026_12_01_*`) | **PASS** |
| I2 tables | `tenants`, `tenant_memberships`, `subscriptions`, `projects` | **PASS** |
| `POST /api/onboarding` | `auth:sanctum` + `verified` on prod tree | **PASS** |
| `POST /api/projects` | Same | **PASS** |
| I3 on prod | `design-generations` **outside** Sanctum at `c1679af`; no `ProjectAuthorizer` | **PASS** (intentionally pre-I3) |
| G6 backup | `pre-i2-g6-20261208T051917Z.dump` documented at I2 G5 | **PASS** (documented) |

Exact git SHA on vm100 host metadata: **NOT VERIFIED** in E2E run; behaviour matches documented **`c1679af`** fingerprint.

---

## 4. Remaining limitations (explicit)

| Limitation | Notes |
|------------|--------|
| **I1 regression** | Register/verify/login/forgot/reset on prod **not** re-run in the I2 E2E matrix (I1 closed 7 Dec per I1-A6; no claim of full I1 regression here). |
| **F1 invoke (I3)** | `POST /api/ai/design-generations` remains **public** on prod until I3 deploy. |
| **F1 callback** | Secret-auth middleware unchanged; **not** exercised in I2 E2E. |
| **Marketing / SaaS CTA** | Out of scope; no customer-facing registration funnel claimed. |
| **W2 / n8n async** | Out of scope for I2 sign-off. |
| **Sanctum 401 without `Accept`** | Prod @ `c1679af` lacks `redirectGuestsTo` fix; E2E used `Accept: application/json`. |
| **Test data** | Three plus-address test users + one project row remain in production DB. |
| **I2 gate checklist “expected state” table** | [I2-PRODUCTION-GATE-CHECKLIST](../foundation-identity/I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md) still contains pre-G5 “8 migrations” template text — superseded by execution docs. |

---

## 5. Sign-off statement

Production **I2 SaaS identity and project creation** (register → verify → login → onboard → project, with documented negatives) is **operationally verified** on `api.vividworks.my` as of the E2E execution record.

This sign-off **does not** approve I3 production deploy, F1 auth gate on prod, n8n workflow changes, or marketing go-live.

---

## 6. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Post-E2E operational sign-off |