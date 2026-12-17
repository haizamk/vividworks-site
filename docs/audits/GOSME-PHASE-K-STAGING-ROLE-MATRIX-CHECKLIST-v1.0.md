# GOSME ACC — Staging Browser Role-Matrix Checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Purpose** | Manual verification template for **four platform roles** on **staging** (or isolated equivalent) |
| **Rule** | Mark **VERIFIED** only for steps **actually executed** with valid credentials |

**Prerequisite gap (documented):** Phase J final verification reported login **422** without isolated smoke credentials — browser matrix **NOT VERIFIED** in automated passes.

---

## 1. Environment prerequisites (owner / ops)

Complete before browser testing. **Not executed in repository-only task.**

| # | Prerequisite | Verified? | Notes |
|---|--------------|-----------|-------|
| E1 | ACC branch deployed to staging Admin SPA (or local isolated stack with owner-approved parity) | ☐ | |
| E2 | Laravel staging API with `PLATFORM_ADMIN_ENABLED=true` | ☐ | |
| E3 | Migrations applied; `platform_staff`, `platform_audit_events`, `users.account_status` present | ☐ | |
| E4 | Bootstrap: at least one `SUPER_ADMIN` staff row (or test fixtures in isolated env) | ☐ | |
| E5 | Four test users linked to `platform_staff`: SUPER_ADMIN, ADMIN, BILLING_ADMIN, SUPPORT | ☐ | Credentials in secure store — **never commit** |
| E6 | `ADMIN_TOKEN` unchanged on legacy routes (coexistence) | ☐ | |
| E7 | Base URLs recorded: API ______ Admin SPA ______ | ☐ | |

---

## 2. Test matrix (per role)

**Legend:** PASS / FAIL / SKIP / NOT RUN

### 2.1 SUPER_ADMIN

| # | Scenario | Nav / URL | Expected | Result | Notes |
|---|----------|-----------|----------|--------|-------|
| SA-1 | Login | `/login` | 200 dashboard | | |
| SA-2 | Staff list | `/staff` | Visible; can open | | |
| SA-3 | Users | `/users` | List loads | | |
| SA-4 | Tenants / projects | `/tenants`, `/projects` | List loads | | |
| SA-5 | Billing | `/billing` | Sandbox + live visible per matrix | | |
| SA-6 | Payments | `/payments` | Transactions visible | | |
| SA-7 | Inquiries + export | `/inquiries` | List + export button works | | |
| SA-8 | Audit full | `/audit` | Full audit list | | |
| SA-9 | Webhook replay / live catalog | API or UI | Allowed (if exposed in UI) | | |

### 2.2 ADMIN

| # | Scenario | Expected | Result | Notes |
|---|----------|----------|--------|-------|
| AD-1 | Login | Success | | |
| AD-2 | Staff mutate | **No** create/deactivate in UI/API 403 | | |
| AD-3 | Users/tenants/projects mutate | Allowed where matrix allows | | |
| AD-4 | Live catalog / webhook replay | **403** | | |
| AD-5 | Inquiries export | **Allowed** | | |
| AD-6 | Audit | Full audit | | |
| AD-7 | Billing sandbox catalog write | **403** (ADMIN read-focused billing) | | |

### 2.3 BILLING_ADMIN

| # | Scenario | Expected | Result | Notes |
|---|----------|----------|--------|-------|
| BI-1 | Login | Success | | |
| BI-2 | Nav | **No** staff, audit, inquiries | | |
| BI-3 | `/inquiries` direct URL | Blocked or empty nav | | |
| BI-4 | Billing / subscriptions | Manage sandbox catalog | | |
| BI-5 | Users/tenants | Read-only | | |
| BI-6 | Live catalog | **403** | | |

### 2.4 SUPPORT

| # | Scenario | Expected | Result | Notes |
|---|----------|----------|--------|-------|
| SU-1 | Login | Success | | |
| SU-2 | Read users/tenants/projects/inquiries list | **OK** | | |
| SU-3 | Inquiries export | **403** | | |
| SU-4 | Any POST/PATCH suspend/tenant/project | **403** | | |
| SU-5 | Audit | Support-filtered only; no `staff.deactivated` in list | | |

---

## 3. Legacy coexistence spot-checks (optional same session)

| # | Check | Command / action | Expected | Result |
|---|-------|------------------|----------|--------|
| L-1 | Legacy L1 with `ADMIN_TOKEN` on correct host | `curl -H "Authorization: Bearer …" …/api/inquiries` | 200 `{ inquiries: … }` on Laravel host | |
| L-2 | L2 sandbox catalog legacy PUT | Bearer token | 200 flat JSON on Laravel host | |
| L-3 | Confirm marketing Express host behavior if separate | Same curl on preview host | May differ stack — document | |

---

## 4. Evidence to attach

| Artifact | Required? |
|----------|-----------|
| Screen recording or screenshots per role (login → 2–3 critical paths) | Recommended |
| HAR or network log for one 403 negative test per role | Optional |
| API correlation ids / audit rows for inquiry view/export | Optional |

Store under ops ticket — not in git.

---

## 5. Sign-off

| Field | Value |
|-------|--------|
| Environment used | |
| Tester | |
| Date | |
| Overall | ☐ VERIFIED ☐ PARTIAL ☐ FAILED |
| Blockers | |

**K5 closure:** Browser matrix contributes to K5 only when overall **VERIFIED** with evidence.

**Automated pre-check (repo, no staging):** Staff SPA Vitest (role matrix + route guard tests, K5 labels) covers nav + direct-URL guards mapped to §2 rows — run via `npm run test:platform-staff-spa`. Does **not** replace this checklist on staging.

**Report:** `GOSME-PHASE-K-K5-VERIFICATION-REPORT-v1.0.md`

---

## 6. Automated substitutes (already run — not browser VERIFIED)

Repository agent VM (2026-12-16): PHPUnit role tests + Admin Vitest `platformAdminRoleMatrix.test.ts` (32 tests). These **do not** replace this checklist for staging sign-off.