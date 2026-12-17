# GOSME ACC — Phase K Owner Gate Preparation (K-Gate 0 & K-Gate 1)

| Field | Value |
|-------|--------|
| **Project** | GOSME Admin Control Center |
| **Owner** | Khairul |
| **Baseline** | Master Design Record **v1.2** (unchanged) |
| **Report version** | 1.0 |
| **Date** | 16 December 2026 |
| **References** | `GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`, `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` |
| **Phase J** | **VERIFIED — APPROVED FOR OWNER REVIEW** (unchanged) |
| **Phase K** | **NOT COMPLETE** |

This document prepares **owner checklists and decision registers** only. It does **not** authorize consumer migration, `ADMIN_TOKEN` removal, migrate, bootstrap, flag enablement, or deploy.

---

## 1. Executive summary

Repository workstreams (K1–K5) identified **two** Laravel legacy `ADMIN_TOKEN` endpoints and **partial** API parity with platform replacements. **External operational consumers are not verified** in git; they must be confirmed by the owner before K-Gate 1 can close.

| Gate | Preparation status | May owner mark complete? |
|------|-------------------|---------------------------|
| **K-Gate 0** | Checklist and decisions **recorded** | **No** — OQ-6/7/9 owner-selected in addendum; formal signature + Phase K scope sign-off pending |
| **K-Gate 1** | Inventory matrix, migration plan, rollback criteria documented | **No** — external inventory incomplete; owner acceptance required |

**Preserved decisions (do not re-litigate here):**

- **OQ-5:** **DEFERRED** — no staff email/domain allowlist; SUPER_ADMIN-only staff creation (`OWNER-DECISION-ADDENDUM-v1.0`).
- **OQ-8:** **UNCHANGED** — monorepo `<vm100-deploy-ssh-user>/` layout.

---

## 2. External consumer inventory

### 2.1 Purpose

Complete this table through **owner verification** on live systems. Rows sourced from the repository are **code/doc references**, not proof of runtime use. Empty or unchecked rows remain **NOT VERIFIED**.

**Legend — operational status**

| Status | Meaning |
|--------|---------|
| **ACTIVE** | Owner confirmed calls in last 90 days (or business-critical) |
| **INACTIVE** | Owner confirmed unused / disabled |
| **UNKNOWN** | Not yet checked |
| **NOT APPLICABLE** | Cannot use this endpoint |

**Legend — migration requirement**

| Code | Meaning |
|------|---------|
| **MIGRATE** | Must move to platform API + Sanctum before token retirement |
| **RETIRE** | Decommission caller |
| **KEEP-LEGACY** | Temporarily keep on `ADMIN_TOKEN` during coexistence (owner-approved) |
| **TBD** | Pending inventory |

### 2.2 Owner verification checklist (by area)

Use this checklist while filling §2.3. Do **not** mark an area “clear” without evidence.

| # | Area | What to verify | Evidence to capture | Owner sign-off |
|---|------|----------------|---------------------|----------------|
| E1 | **Coolify applications** | Each app env vars (`ADMIN_TOKEN`, `PLATFORM_ADMIN_ENABLED`); which container serves `/api/*` (Laravel vs Node) | Coolify UI export / screenshot; env key names only in ticket | ☐ |
| E2 | **Preview VPS** (`51.79.159.241` per repo ops docs) | Whether preview marketing/Laravel exposes legacy routes; who calls inquiries | SSH read-only: `grep ADMIN` in app env (no secret paste); curl dry-run plan | ☐ |
| E3 | **vm100 / production API** | Whether `ADMIN_TOKEN` set on production Laravel; catalog PUT usage | Owner ops log; runbook reference | ☐ |
| E4 | **Manual scripts** | Personal scripts, one-off curls, local `.env` with token | Script paths, schedule | ☐ |
| E5 | **Scheduled jobs** | cron, GitHub Actions, Coolify hooks hitting legacy endpoints | Job definition + last run | ☐ |
| E6 | **Termius / operator workflows** | Saved snippets or env files referencing inquiries/catalog | Termius template names | ☐ |
| E7 | **Express marketing server** | Whether `server/index.js` still deployed vs Laravel-only | Deploy manifest / MKT docs vs live route | ☐ |
| E8 | **Laravel legacy consumers** | Any internal PHP/artisan callers besides HTTP routes | Code search on servers (out of repo) | ☐ |
| E9 | **CI/CD** | Pipelines passing `ADMIN_TOKEN` (repo: `.github` has **no** matches as of 2026-12-16) | Workflow history | ☐ |
| E10 | **Deploy scripts** | `deploy/production/vividworks-prod-deploy.sh` requires `ADMIN_TOKEN` in env bundle — who runs it | Deploy log | ☐ |
| E11 | **Admin SPA** | Confirmed **no** `ADMIN_TOKEN` (repo VERIFIED) | N/A | ☐ (acknowledge) |
| E12 | **Documentation-only** | `README.md` curl examples — human operators | Training / ops awareness | ☐ |

### 2.3 Consumer register (fill per consumer)

| ID | Application / host | Endpoint | Auth method | Operational status | Last verified (date) | Migration req. | Owner confirmation | Notes |
|----|-------------------|----------|-------------|-------------------|----------------------|----------------|------------------|-------|
| C-01 | **PHPUnit (CI/local)** | `GET /api/inquiries` | Bearer test token | **ACTIVE** (tests) | 2026-12-16 (agent VM) | **RETIRE** test path after coexistence plan | ☐ Khairul | In-repo: `laravel/tests/Feature/InquiryApiTest.php` |
| C-02 | **PHPUnit (CI/local)** | `PUT /api/billing/sandbox-catalog/grow-monthly` | Bearer test token | **ACTIVE** (tests) | 2026-12-16 | **RETIRE** or dual-path tests | ☐ | `laravel/tests/Feature/Billing/BillingSandboxCatalogTokenTest.php` |
| C-03 | **Express `server/index.js`** | `GET /api/inquiries` | `process.env.ADMIN_TOKEN` | **UNKNOWN** | — | **TBD** | ☐ | Code present; **production routing NOT VERIFIED** |
| C-04 | **Human / README ops** | `GET /api/inquiries` | Bearer `ADMIN_TOKEN` | **UNKNOWN** | — | **TBD** | ☐ | `README.md` documents curl pattern |
| C-05 | **Production deploy bundle** | (env only) | `ADMIN_TOKEN` in env set | **UNKNOWN** | — | **TBD** | ☐ | `deploy/production/vividworks-prod-deploy.sh` checks key presence |
| C-06 | **Runbook R8 rollback** | (reference) | Name in assessment script | **UNKNOWN** | — | **TBD** | ☐ | `docs/runbooks/A4.5-R8-rollback-assessment.sh` |
| C-07 | **Coolify — marketing preview** | `GET /api/inquiries` (if enabled) | Bearer | **NOT VERIFIED** | — | **TBD** | ☐ | Verify E1/E2 |
| C-08 | **Coolify — Laravel API preview/prod** | L1 / L2 | Bearer | **NOT VERIFIED** | — | **TBD** | ☐ | Verify E1/E3 |
| C-09 | **Termius / operator laptop** | L1 and/or L2 | Bearer | **NOT VERIFIED** | — | **TBD** | ☐ | Verify E6 |
| C-10 | **Scheduled automation** | L1 and/or L2 | Bearer | **NOT VERIFIED** | — | **TBD** | ☐ | Verify E5 |
| C-11 | **Admin SPA** | Platform Sanctum only | N/A | **NOT APPLICABLE** | 2026-12-16 (repo) | **N/A** | ☐ | No `ADMIN_TOKEN` in `<vm100-deploy-ssh-user>/` |

Add rows for every additional consumer discovered. **Do not delete rows** — set **INACTIVE** with evidence instead.

### 2.4 Inventory completion criteria (K-Gate 1 input)

- Every **ACTIVE** consumer has owner sign-off and migration ID (§6).
- Remaining **NOT VERIFIED** rows are either resolved or explicitly listed in **§8 Outstanding owner actions** as accepted risk (owner signature required).

---

## 3. OQ-6 / OQ-7 / OQ-9 decision register

**Status (16 Dec 2026):** Owner decisions **recorded** — see `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` and `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md`. **Formal signature/date pending.**

| ID | Status | Recorded decision |
|----|--------|-------------------|
| **OQ-6** | **RESOLVED (Phase K)** | **C** — REJECT for Phase K (no 2FA); may revisit in future upgrade — not permanent rejection |
| **OQ-7** | **RESOLVED** | **A** — soft deactivation only; no hard delete of `platform_staff` |
| **OQ-9a** | **RESOLVED** | **7-year** retention |
| **OQ-9b** | **RESOLVED** | Full inquiry CSV (message, email) |
| **OQ-9c** | **RESOLVED** | Retain email in audit export metadata filters |
| **OQ-9d** | **RESOLVED** | Automated deletion permitted after 7 years (job TBD; separate engineering) |

### 3.4 Preserved (already decided)

| ID | Status | Record location |
|----|--------|-----------------|
| **OQ-5** | **DEFERRED** | `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` |
| **OQ-8** | **UNCHANGED** (monorepo) | Same addendum |

---

## 4. K-Gate 0 acceptance checklist

**Gate definition:** Owner decisions recorded; Phase K **implementation scope** approved (hardening + controlled `ADMIN_TOKEN` retirement per Master Design Record §14).

| # | Criterion | Evidence required | Status |
|---|-----------|-------------------|--------|
| G0-1 | **OQ-5** recorded as **DEFERRED** | Addendum v1.0 | ☑ **Recorded** (await owner reconfirm if needed) |
| G0-2 | **OQ-6** resolved or **defer/reject** documented | Addendum + package §OQ-6 | ☑ **Recorded** (signature pending) |
| G0-3 | **OQ-7** resolved | Addendum + package §OQ-7 | ☑ **Recorded** (signature pending) |
| G0-4 | **OQ-9** resolved (all sub-topics) | Addendum + package §OQ-9 | ☑ **Recorded** (signature pending) |
| G0-5 | **Phase K scope** explicitly approved (K1–K5 + gates; excludes unauthorized prod cutover) | Owner written approval (ticket/email/PR comment) | ☐ **Incomplete** |
| G0-6 | Phase J remains accepted baseline | Owner review / audit v1.0 | ☑ **Assumed** pending explicit reconfirm |

**K-Gate 0 complete?** ☐ **NO** — G0-2–G0-4 **recorded**; still requires G0-5 scope approval and **formal sign-off** on decision package §5.

---

## 5. K-Gate 1 acceptance checklist

**Gate definition:** Readiness to **plan** controlled migration (K-Gate 2 still required before execution).

| # | Criterion | Evidence required | Status |
|---|-----------|-------------------|--------|
| G1-1 | **External consumer inventory** complete **or** residual risk explicitly accepted | §2.3 all ACTIVE rows signed; NOT VERIFIED list in §8 with owner risk acceptance | ☐ **Incomplete** |
| G1-2 | **API compatibility requirements** documented | §5.1 below + §6 matrix | ☑ **Prepared** (await owner ack) |
| G1-3 | **Consumer migration sequence** agreed | §5.2 | ☑ **Prepared** (await owner ack) |
| G1-4 | **Rollback requirements** documented | §7 | ☑ **Prepared** (await owner ack) |
| G1-5 | Staging migrate + bootstrap + `PLATFORM_ADMIN_ENABLED` plan exists (separate ops gate) | Ops doc / ticket | ☐ **Incomplete** |
| G1-6 | Platform + legacy **automated tests** green on integration branch | CI or owner-run log (121/340 Platform per repo readiness report) | ☐ **Incomplete** (ACC merge pending) |

**K-Gate 1 complete?** ☐ **NO** (default)

### 5.1 API response compatibility requirements (for owner acknowledgment)

| Topic | Requirement |
|-------|-------------|
| **Auth header** | Platform: `Authorization: Bearer {sanctum}` + `platform_staff` + permissions; Legacy: shared `ADMIN_TOKEN` |
| **Inquiries list** | Consumers must handle `{ data, meta }`, snake_case `created_at`, pagination (not single `inquiries[]` / `createdAt`) |
| **Inquiries export** | New capability; `text/csv`; only roles with `inquiries.export` |
| **Sandbox catalog** | Consumers must read `response.data.*` (not top-level `id`/`amount`) on platform |
| **Errors** | Platform 403/503 semantics differ from legacy 404-hidden when token unset |
| **Audit** | Platform mutations write `platform_audit_events`; legacy token paths do not |

Owner acknowledgment: ☐

### 5.2 Recommended consumer migration sequence (not authorized until K-Gate 2)

| Order | Consumer class | Rationale |
|-------|----------------|-----------|
| 1 | **Human / low-frequency** (README curls, Termius) | Easy rollback; validate Sanctum credentials |
| 2 | **Internal automation / CI** | Update scripts; dual-run period |
| 3 | **Deploy / env bundles** | Ensure `ADMIN_TOKEN` retained until all callers migrated |
| 4 | **Express `server/index.js`** (if still live) | Remove duplicate inquiries path or proxy to Laravel platform |
| 5 | **Retire legacy routes** | **K-Gate 3 only** — after zero ACTIVE legacy consumers |

Owner may reorder with written note: ___________________

---

## 6. Legacy consumer migration matrix

**No migration authorized** by this document.

### 6.1 Legacy inquiries — `GET /api/inquiries` (L1)

| Field | Legacy | Platform replacement |
|-------|--------|---------------------|
| **Endpoint** | `GET /api/inquiries` | `GET /api/platform/<vm100-deploy-ssh-user>/inquiries` (+ optional `.../export`, `.../{inquiryId}`) |
| **Route definition** | `laravel/routes/api.php` → `InquiryController` | `laravel/routes/platform-<vm100-deploy-ssh-user>.php` |
| **Auth** | `Authorization: Bearer {ADMIN_TOKEN}` (`services.<vm100-deploy-ssh-user>.token`) | Sanctum + `platform.<vm100-deploy-ssh-user>.enabled` + `inquiries.view` |
| **Permission** | None (all-or-nothing token) | `inquiries.view`; export requires `inquiries.export` |
| **List behavior** | Newest **100**, `{ inquiries: [...] }` | Paginated `per_page` ≤ 100; `{ data, meta }` |
| **Field names** | `createdAt` (camelCase) | `created_at` (ISO8601) in `data[]` |
| **Export** | Not available | `GET .../inquiries/export` (CSV) |
| **Audit** | None | `inquiry.viewed`, `inquiry.exported` |
| **Parser changes** | — | Read `data` array; paginate with `page`/`per_page`; stop assuming 100 cap |
| **Verification** | Legacy curl returns 200 with token | Platform login → list returns same inquiry ids; spot-check email/plan; export 403 for SUPPORT |
| **Rollback** | Revert consumer to legacy URL + `ADMIN_TOKEN` | Disable platform caller; keep token enabled |

### 6.2 Legacy sandbox catalog — `PUT /api/billing/sandbox-catalog/grow-monthly` (L2)

| Field | Legacy | Platform replacement |
|-------|--------|---------------------|
| **Endpoint** | `PUT /api/billing/sandbox-catalog/grow-monthly` | `PUT /api/platform/<vm100-deploy-ssh-user>/billing/sandbox-catalog/grow-monthly` |
| **Route definition** | `laravel/routes/api.php` → `BillingSandboxCatalogController` | `platform-<vm100-deploy-ssh-user>.php` → `PlatformAdminBillingController::upsertSandboxGrowMonthly` |
| **Auth** | Bearer `ADMIN_TOKEN` | Sanctum + `billing.catalog.sandbox.write` |
| **Permission** | None | **SUPER_ADMIN** or **BILLING_ADMIN** only |
| **Body** | `{ amount, currency }` (validated) | Same validation |
| **Response** | Flat `{ id, plan_code, amount, currency, sandbox_test_only }` | `{ data: { id, plan_code, amount, currency, sandbox_test_only } }` |
| **Side effects** | DB upsert only | DB upsert + `platform_audit_events` billing catalog audit |
| **Parser changes** | — | Use `response.data.amount` etc. |
| **Verification** | Legacy PUT updates row | Platform PUT with BILLING_ADMIN token; read catalog row; audit row exists |
| **Rollback** | Legacy PUT with `ADMIN_TOKEN` | Revert script to legacy URL; restore catalog from DB backup if bad write |

---

## 7. Rollback requirements

| # | Requirement | Owner / ops |
|---|-------------|-------------|
| R1 | `ADMIN_TOKEN` value remains in secrets manager for full coexistence period | ☐ |
| R2 | Legacy routes stay enabled until K-Gate 3 approval | ☐ |
| R3 | Per-consumer config versioned (URL + auth mode) | ☐ |
| R4 | DB backup before **L2** migrations (catalog mutations) | ☐ |
| R5 | Documented switch: `PLATFORM_ADMIN_ENABLED=false` disables platform routes (503), legacy token unaffected | ☐ |
| R6 | Runbook entry: re-point consumer to legacy + verify 200 within \_\_\_ minutes SLA | ☐ |
| R7 | Post-rollback incident note + audit of platform changes during failed cutover | ☐ |

---

## 8. Outstanding owner actions

| Priority | Action | Blocks |
|----------|--------|--------|
| P0 | Complete §2.3 consumer register (E1–E10) | K-Gate 1 |
| P0 | Formal **sign-off** on recorded OQ-6/7/9 (decision package §5) | K-Gate 0 |
| P0 | Written **Phase K scope approval** | K-Gate 0 |
| P1 | Acknowledge §5.1 API compatibility | K-Gate 1 |
| P1 | Approve migration sequence (§5.2) or document alternate | K-Gate 1 |
| P1 | Merge ACC branch + CI green | G1-6 |
| P2 | Staging migrate / bootstrap / flag plan (separate ops authorization) | K-Gate 2+ |
| P2 | Update `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM` when OQs decided | Traceability |

**Accepted risk statement (optional):** If owner accepts unresolved NOT VERIFIED consumers:  
“I accept migration risk for consumers not inventoried as of ______” — Signature: __________

---

## 9. Final readiness status

| Item | Status |
|------|--------|
| **This document** | **Complete** (preparation only) |
| **K-Gate 0** | **Not complete** — OQ-6/7/9 recorded; formal signature and scope approval outstanding |
| **K-Gate 1** | **Not complete** — external inventory and owner acks outstanding |
| **K-Gate 2–4** | **Not started** |
| **Phase K overall** | **NOT COMPLETE** |
| **Phase J** | **VERIFIED — APPROVED FOR OWNER REVIEW** |
| **Consumer migration** | **Not authorized** |
| **`ADMIN_TOKEN` retirement** | **Not authorized** |

---

## Appendix — Files inspected (read-only)

- `docs/audits/GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`
- `docs/audits/GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md`
- `docs/audits/GOSME-OWNER-REVIEW-PHASE-J-AND-K-READINESS-v1.0.md`
- `laravel/routes/api.php`, `laravel/routes/platform-<vm100-deploy-ssh-user>.php`
- `laravel/app/Http/Controllers/Api/InquiryController.php`
- `laravel/app/Http/Controllers/Api/Billing/BillingSandboxCatalogController.php`
- `server/index.js`
- `README.md`
- `deploy/production/vividworks-prod-deploy.sh`
- `docs/runbooks/A4.5-R8-rollback-assessment.sh`
- `.github/` (no `ADMIN_TOKEN` matches)
- `AGENTS.md` (preview host reference for checklist E2)

**Files created:** `docs/audits/GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` only.

**Files modified:** None (excluding this create).

**Operational / application changes:** None.