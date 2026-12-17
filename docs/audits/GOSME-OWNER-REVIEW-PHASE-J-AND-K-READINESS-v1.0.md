# GOSME Admin Control Center — Owner Review: Phase J Verification & Phase K Readiness

| Field | Value |
|-------|--------|
| **Project** | GOSME — Admin Control Center (ACC) |
| **Repository** | `khairul-haizam/vividworks-site` |
| **Design baseline** | Master Design Record **v1.2** (`docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md`) |
| **Report version** | 1.0 |
| **Review date** | 16 December 2026 |
| **Review mode** | Read-only technical assessment (no implementation, no operational changes) |
| **Reviewer** | Cursor Cloud Agent (independent of Phase J verification pass) |

---

## 1. Executive summary

Phases **C–J** of the GOSME Admin Control Center are **present in the working tree** on branch `cursor/m3-phase3-paypal-live-1e6e`, largely as **uncommitted / untracked** artifacts relative to `main`. Static review shows **strong alignment** with the approved Phase B permission matrix (§5), middleware boundaries, and the documented Phase J dual-auth model.

**Repository-level automated tests** were executed on the review VM on 2026-12-16 and **match** the counts reported in Master Design Record v1.2 for Phase J:

| Suite | Observed (this review) | Classification |
|-------|------------------------|----------------|
| `tests/Unit/Platform` + `tests/Feature/Platform` | **121** tests, **340** assertions, pass | **VERIFIED** (agent VM, SQLite `RefreshDatabase`) |
| `InquiryApiTest` + `PlatformAdminInquiriesTest` | **23** tests, **92** assertions, pass | **VERIFIED** |
| `PlatformPhaseCSchemaTest` (feature flag default) | pass (within 29-test batch incl. inquiries + Phase C) | **VERIFIED** |
| `config('platform.<vm100-deploy-ssh-user>.enabled')` with unset env | `false` | **VERIFIED** |
| Admin SPA Vitest | **32** tests, pass | **VERIFIED** |
| Admin SPA `tsc` + production build | pass | **VERIFIED** |

**Not verified in this review (and not claimed):** shared/staging/production database migrations, Super Admin bootstrap on real data, `PLATFORM_ADMIN_ENABLED=true` on shared environments, Admin SPA production deploy, four-role **browser** smoke (design record documents 422 login limitation).

**Phase J designation (baseline preserved):** **VERIFIED — APPROVED FOR OWNER REVIEW**.

**Phase K:** Remains **PROPOSED — NOT AUTHORIZED — NOT STARTED**. Workstreams and gates in §14 are **adequate as a planning frame** but **K-Gate 0** owner decisions (OQ-5, OQ-6, OQ-7, OQ-9) and operational inventories are **prerequisites** before any implementation authorization.

**Final recommendation:** Proceed with **owner review of Phase J** and **accept Master Design Record v1.2** as the planning baseline. **Do not authorize Phase K implementation** until K-Gate 0 decisions, migration/bootstrap/deploy plan, and `ADMIN_TOKEN` consumer inventory are approved. **Merge/deploy ACC** remains a separate gate (uncommitted tree, no shared DB proof).

---

## 2. Review methodology

| Activity | Performed | Notes |
|----------|-----------|-------|
| Static code inspection | Yes | Laravel platform stack, routes, middleware, services, migrations, Admin SPA |
| Master Design Record v1.2 | Read-only | Baseline; **not modified** during this task |
| PHPUnit (Platform) | Yes | Clean env: `env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL` |
| PHPUnit (inquiry subset) | Yes | Legacy + platform inquiry tests only |
| PHP config probe | Yes | `platform.<vm100-deploy-ssh-user>.enabled` → `false` when env unset |
| Admin `npm test` / `typecheck` / `build` | Yes | Vitest 32/32; build succeeded |
| Browser / E2E smoke | No | No isolated multi-role credentials on review VM |
| Shared DB / staging / production | No access | Findings inferred from docs + absence of migration evidence in repo ops |
| Phase K implementation | No | Readiness assessment only |

**Classification legend:** VERIFIED · PARTIALLY VERIFIED · NOT VERIFIED · GAP · NOT APPLICABLE

---

## 3. Phase C–J verification matrix

| Phase | Scope | Design alignment | Automated evidence (this review) | Shared DB / prod | Overall |
|-------|--------|-------------------|----------------------------------|------------------|---------|
| **A** | Read-only audit | NOT APPLICABLE to re-run | NOT APPLICABLE | NOT APPLICABLE | **NOT APPLICABLE** (baseline: complete) |
| **B** | Master design | v1.2 is current record | N/A | N/A | **VERIFIED** (document) |
| **C** | Migrations, models, feature flag | **VERIFIED** — files match design | `PlatformPhaseCSchemaTest`; flag default **VERIFIED** | Migrations on shared DB **NOT VERIFIED** / not executed per baseline | **PARTIALLY VERIFIED** |
| **D** | RBAC enums, authorizer, middleware, SUPPORT audit filter | **VERIFIED** — `PlatformRole`/`PlatformPermission`/`PlatformAuthorizer`/middleware aliases | Included in 121/340 suite | Environments without migrate: **GAP** | **PARTIALLY VERIFIED** |
| **E** | Bootstrap CLI | **VERIFIED** — designated email, dry-run, no `--force` in signature | `PlatformBootstrapSuperAdminCommandTest` (13 tests in suite) | Bootstrap on shared DB **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| **F** | Platform <vm100-deploy-ssh-user> API v1 | **VERIFIED** — routes under flag + Sanctum stack | Auth, staff, me, audit API tests in 121/340 | Flag off → 503 in tests; prod enable **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| **G** | Customer/tenant/project APIs + tenant middleware | **VERIFIED** — `EnsureTenantOperational` on customer workspace group in `routes/api.php` | `PlatformTenantOperationalMiddlewareTest`, project/tenant/user tests | Shared DB **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| **H** | Billing platform APIs | **VERIFIED** — route permissions vs matrix (live catalog SUPER_ADMIN, replay SUPER_ADMIN) | `PlatformAdminBillingTest`, `PlatformLiveCatalogBoundaryTest`, subscription/webhook tests | PayPal HTTP not called in tests (by design) | **PARTIALLY VERIFIED** |
| **I** | Admin SPA | **VERIFIED** — `sessionStorage`, nav permission matrix | Vitest 32/32, typecheck, build | Deploy **NOT VERIFIED**; `/health` in SPA **GAP** | **PARTIALLY VERIFIED** |
| **J** | Inquiries + dual-auth | **VERIFIED** — route order, CSV, audit, legacy token | 23 inquiry tests; details below | Runtime on shared env **NOT VERIFIED** | **VERIFIED** (repository + tests); **PARTIALLY VERIFIED** (ops) |

---

## 4. Phase J independent evidence assessment

### 4.1 Route ordering

**Path:** `laravel/routes/platform-<vm100-deploy-ssh-user>.php`

Registration order for inquiries:

1. `GET /inquiries` (`inquiries.index`)
2. `GET /inquiries/export` (`inquiries.export`)
3. `GET /inquiries/{inquiryId}` (`inquiries.show`)

**Classification:** **VERIFIED** (static + `PlatformAdminInquiriesTest::test_export_path_is_not_captured_by_inquiry_detail_route` executed pass).

### 4.2 Platform list / detail / export

**Controller:** `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminInquiriesController.php`  
**Service:** `laravel/app/Services/Inquiry/InquiryAdminService.php`

**Classification:** **VERIFIED** (code + `PlatformAdminInquiriesTest` list/view/export cases).

### 4.3 Legacy `ADMIN_TOKEN`

**Path:** `laravel/app/Http/Controllers/Api/InquiryController.php` — Bearer `services.<vm100-deploy-ssh-user>.token` / `ADMIN_TOKEN`; legacy JSON `{ inquiries: [...] }`.

**Tests:** `InquiryApiTest`, `PlatformAdminInquiriesTest::test_legacy_*`

**Classification:** **VERIFIED** — token path unchanged; not removed.

### 4.4 CSV export behavior

**Test:** `PlatformAdminInquiriesTest::test_<vm100-deploy-ssh-user>_export_returns_csv_content_type_audit_and_body`

Assertions observed in source: HTTP 200, `text/csv`, `Content-Disposition` attachment, CSV header/body, `inquiry.exported` audit.

**Classification:** **VERIFIED** (test executed in 23-test inquiry run).

### 4.5 SUPPORT export restriction

**Test:** `PlatformAdminInquiriesTest::test_support_can_list_but_not_export` → export **403**.

**Classification:** **VERIFIED**.

### 4.6 BILLING_ADMIN inquiries boundary

**Test:** `test_billing_<vm100-deploy-ssh-user>_receives_403_on_inquiries`.

**Classification:** **VERIFIED** (aligns with §5 — no `inquiries.view` on BILLING_ADMIN).

### 4.7 Inquiry audit events

Allowlist includes `inquiry.viewed`, `inquiry.exported` in `PlatformAuditFilter` (SUPPORT visibility). Detail/export tests assert audit rows.

**Classification:** **VERIFIED**.

### 4.8 Reported test counts vs this review

| Claim (v1.2) | This review execution | Match? |
|--------------|----------------------|--------|
| Platform 121 / 340 | 121 / 340 pass | **VERIFIED** |
| Inquiry 23 / 92 | 23 / 92 pass | **VERIFIED** |
| Admin Vitest 32 | 32 pass | **VERIFIED** |
| Browser role-matrix smoke | Not run | **NOT VERIFIED** (documented limitation stands) |

### 4.9 Phase J overall status

**PHASE J VERIFIED — APPROVED FOR OWNER REVIEW** — supported by **repository evidence + tests executed on review VM**. Operational deployment and browser matrix remain **PARTIALLY VERIFIED** at best.

---

## 5. Approved design vs actual implementation

| Topic | Design (v1.2 / §5) | Implementation | Classification |
|-------|-------------------|----------------|--------------|
| Linked identity (`users` + `platform_staff`) | Required | Models + authorizer re-read DB | **VERIFIED** |
| Separate user / tenant lifecycle | `account_status` + `tenants.status` | `RejectSuspendedAccount`, `EnsureTenantOperational` | **VERIFIED** |
| §5 permission matrix | Owner source of truth | `PlatformRole::permissions()` + route `platform.permission:*` | **PARTIALLY VERIFIED** (no exhaustive matrix test script; spot checks + role tests) |
| SUPER_ADMIN-only live catalog / webhook replay | §5.4 | Routes use `billing.catalog.live.write`, `billing.webhooks.replay` | **VERIFIED** (`PlatformLiveCatalogBoundaryTest`, webhook tests) |
| SUPPORT filtered audit | OQ-3 | `PlatformAuditFilter` + `PlatformAuditRepository` | **VERIFIED** |
| `ADMIN_TOKEN` coexistence through Phase J | Dual-auth | Legacy inquiries + legacy sandbox catalog bearer (`BillingSandboxCatalogController`) | **VERIFIED** |
| Platform feature flag default false | Phase C | `config/platform.php` + `EnsurePlatformAdminEnabled` | **VERIFIED** |
| Bootstrap no `--force` | §9.3 (v1.2 correction) | `PlatformBootstrapSuperAdmin` signature + precondition check | **VERIFIED** |
| Decision 9 table still mentions `--force` policy | §2 Decision 9 | §9.3 and code have no `--force` | **GAP** (documentation inconsistency only; out of scope to fix in this task) |
| Admin SPA separate session | Phase I | `gosme.platform.<vm100-deploy-ssh-user>.session` in `sessionStorage` | **VERIFIED** |
| System health in SPA / platform API | Matrix includes `system.health.view` | No platform `/health` route; customer `GET /api/health` exists; SPA route deferred | **GAP** |
| OQ-5 domain allowlist | Unresolved | Not enforced in staff create | **GAP** (expected until owner decides) |
| OQ-6 2FA | Unresolved | Not implemented | **GAP** (expected) |

---

## 6. Outstanding technical gaps

| ID | Gap | Classification | Phase |
|----|-----|----------------|-------|
| G1 | ACC implementation largely **uncommitted** on agent branch; not on `main` | **GAP** | Release |
| G2 | **Shared DB migrations** not evidenced as run on staging/production | **GAP** | C |
| G3 | **Super Admin bootstrap** not executed on real databases | **GAP** | E |
| G4 | **`PLATFORM_ADMIN_ENABLED`** not enabled on shared/staging/production in this review | **GAP** | C/F |
| G5 | **Admin SPA not deployed** to `<vm100-deploy-ssh-user>.vividworks.my` (design hosts) | **GAP** | I |
| G6 | **Four-role browser smoke** incomplete (422 credentials) | **GAP** | I/J/K5 |
| G7 | **Platform health API** for Admin `/health` nav | **GAP** | I |
| G8 | **`ADMIN_TOKEN` consumers** beyond inquiries (e.g. `PUT /api/billing/sandbox-catalog/grow-monthly`) not inventoried in automation | **GAP** | K3 |
| G9 | **Decision 9** vs **§9.3** wording on `--force` | **GAP** | Docs |
| G10 | Audit **DB-level** append-only not enforced (model-only); noted in v1.2 | **GAP** | K4 |

---

## 7. Operational and deployment risks

| Risk | Severity | Notes | Classification |
|------|----------|-------|----------------|
| Enabling platform flag without migrations/bootstrap | High | Routes may 503 or fail at runtime without schema/staff | **VERIFIED** risk (flag middleware + schema checks in bootstrap command) |
| Dual-auth token sprawl | Medium | `ADMIN_TOKEN` + Sanctum tokens during coexistence | **VERIFIED** |
| PII in inquiry CSV exports | Medium | OQ-9 unset; export audited but retention/redaction undefined | **GAP** |
| Unmerged long-lived branch | Medium | Drift from `main`, CI may not cover ACC until merged | **VERIFIED** (git status) |
| SUPPORT audit allowlist drift | Low | New actions must be added to `PlatformAuditFilter` | **VERIFIED** |
| Tenant `closed` vs `suspended` same HTTP block | Low | Documented; owner policy may want differentiation | **PARTIALLY VERIFIED** |

---

## 8. Phase K readiness assessment

**Status (unchanged):** **PROPOSED — NOT AUTHORIZED — NOT STARTED**.

| Workstream | Readiness | Blockers | Classification |
|------------|-----------|----------|----------------|
| **K1** Security & access review | Plan sound | Needs formal pass + written findings; merge/deploy truth | **PARTIALLY VERIFIED** |
| **K2** Staff auth hardening | Plan sound | **OQ-5, OQ-6** unresolved | **NOT VERIFIED** (policy) |
| **K3** `ADMIN_TOKEN` retirement | Plan sound | Consumer inventory incomplete; parity proofs per consumer | **PARTIALLY VERIFIED** |
| **K4** Audit / data governance | Plan sound | **OQ-7, OQ-9** unresolved | **NOT VERIFIED** (policy) |
| **K5** Final verification | Plan sound | Browser smoke environment; staging rollback drill | **PARTIALLY VERIFIED** |

**Dependencies before any K implementation:**

1. Owner approval of Phase K scope (K-Gate 0).
2. Merge/commit strategy and CI green on integrated ACC.
3. Controlled migrate + bootstrap on staging (separate authorization).
4. `ADMIN_TOKEN` inventory and migration playbook (K-Gate 1).

**Phase K implementation:** **NOT AUTHORIZED** by this report.

---

## 9. K-Gate 0–4 prerequisite matrix

| Gate | Prerequisites | Evidence today | Ready? |
|------|---------------|----------------|--------|
| **K-Gate 0** Owner decisions | OQ-5, OQ-6, OQ-7, OQ-9 resolved or deferred; Phase K scope sign-off | OQs open in §13 | **No** |
| **K-Gate 1** Readiness | Endpoint/consumer inventory; API parity; migration/rollback plan | Partial code knowledge (inquiries + sandbox catalog); no formal inventory doc | **No** |
| **K-Gate 2** Controlled migration | Approved consumers switched; coexistence period | Not started | **No** |
| **K-Gate 3** Retirement approval | No legitimate legacy consumers; test + ops evidence | Not started | **No** |
| **K-Gate 4** Closure | Legacy retired per plan; owner acceptance | Not started | **No** |

---

## 10. Owner decisions required

| ID | Topic | Needed for |
|----|-------|------------|
| **OQ-5** | Staff email/domain allowlist | K2 / staff provisioning |
| **OQ-6** | Staff 2FA | K2 |
| **OQ-7** | Staff hard delete vs soft deactivation | K4 |
| **OQ-9** | Audit retention / PII in metadata & exports | K4 |
| **OQ-8** | Monorepo vs split <vm100-deploy-ssh-user> repo | Release engineering (optional before deploy) |
| **Ops** | Authorize shared DB migrate + bootstrap + flag enablement (staging → prod) | Phases C–I runtime |
| **Ops** | Authorize Admin SPA deploy + DNS/Coolify app | Phase I |
| **Ops** | Authorize **Phase K** implementation (separate from this review) | K-Gate 0 |

---

## 11. Final recommendation

1. **Accept Phase J** as **verified at repository level** subject to documented browser-smoke and deployment gaps.
2. **Hold Phase K** — do not implement until K-Gate 0 and K-Gate 1 are satisfied.
3. **Prioritize owner gates:** (a) merge ACC to integration branch with CI; (b) staging migrate + bootstrap + flag enablement plan; (c) `ADMIN_TOKEN` consumer inventory; (d) resolve or defer OQ-5/6/7/9 in writing.
4. **Optional doc hygiene:** Align §2 Decision 9 with §9.3 on `--force` in a future **v1.2.x** doc edit (not done in this review).

---

## Appendix A — Files inspected (representative)

**Architecture / design**

- `docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md` (v1.2, read-only)

**Laravel — Phase C**

- `laravel/database/migrations/2026_12_16_120000_add_account_status_to_users_table.php`
- `laravel/database/migrations/2026_12_16_120100_create_platform_staff_table.php`
- `laravel/database/migrations/2026_12_16_120200_create_platform_audit_events_table.php`
- `laravel/app/Models/PlatformStaff.php`, `PlatformAuditEvent.php`, `User.php`
- `laravel/config/platform.php`
- `laravel/tests/Feature/Platform/PlatformPhaseCSchemaTest.php`

**Laravel — Phase D–G**

- `laravel/app/Support/Platform/PlatformRole.php`, `PlatformPermission.php`, `PlatformAuditFilter.php`
- `laravel/app/Services/Platform/PlatformAuthorizer.php`, `PlatformAuditRepository.php`
- `laravel/app/Http/Middleware/EnsurePlatformStaff.php`, `EnsurePlatformPermission.php`, `RejectSuspendedAccount.php`, `EnsureTenantOperational.php`
- `laravel/bootstrap/app.php`
- `laravel/routes/platform-<vm100-deploy-ssh-user>.php`, `laravel/routes/api.php`

**Laravel — Phase E**

- `laravel/app/Console/Commands/PlatformBootstrapSuperAdmin.php`
- `laravel/tests/Feature/Platform/PlatformBootstrapSuperAdminCommandTest.php`

**Laravel — Phase H–J**

- `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminBillingController.php` (and related platform <vm100-deploy-ssh-user> controllers)
- `laravel/app/Http/Controllers/Api/InquiryController.php`
- `laravel/app/Http/Controllers/Api/Billing/BillingSandboxCatalogController.php`
- `laravel/app/Services/Inquiry/InquiryAdminService.php`
- `laravel/tests/Feature/Platform/PlatformAdminInquiriesTest.php`, `InquiryApiTest.php`

**Admin SPA — Phase I–J**

- `<vm100-deploy-ssh-user>/src/lib/platformAdminSession.ts`, `platformAdminPermissions.ts`
- `<vm100-deploy-ssh-user>/src/App.tsx`, `<vm100-deploy-ssh-user>/src/routes/InquiriesPage.tsx`
- `<vm100-deploy-ssh-user>/src/lib/platformAdminRoleMatrix.test.ts`

---

## Appendix B — Commands executed

```bash
# Laravel Platform suites (clean env)
cd laravel && env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit tests/Unit/Platform tests/Feature/Platform

# Inquiry-focused
env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit tests/Feature/InquiryApiTest.php tests/Feature/Platform/PlatformAdminInquiriesTest.php

# Feature flag default
env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL php -r '... config("platform.<vm100-deploy-ssh-user>.enabled") ...'

# Admin SPA
cd <vm100-deploy-ssh-user> && npm test -- --run && npm run typecheck && npm run build
```

**Observed results:** Platform **121/340** pass; inquiries **23/92** pass; `platform.<vm100-deploy-ssh-user>.enabled` → `false`; Vitest **32/32** pass; typecheck and build pass.

---

## Appendix C — Git status at review time

- **Branch:** `cursor/m3-phase3-paypal-live-1e6e`
- **ACC-related paths:** mix of modified tracked files and untracked `<vm100-deploy-ssh-user>/`, platform PHP tree, migrations, tests, and design doc — **not committed/pushed** as part of ACC work in baseline narrative.

**No git commit or push** was performed during this owner review task.