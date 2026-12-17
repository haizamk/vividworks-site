# GOSME ACC — Phase K Repository Readiness (Workstreams K1–K5)

| Field | Value |
|-------|--------|
| **Project** | GOSME Admin Control Center |
| **Owner** | Khairul |
| **Baseline** | Master Design Record **v1.2** (not modified) |
| **Phase J status** | **VERIFIED — APPROVED FOR OWNER REVIEW** |
| **Report version** | 1.0 |
| **Date** | 16 December 2026 |
| **Scope** | Repository-completable Phase K work only |
| **Companion** | `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` |

**Phase K overall:** **NOT COMPLETE** — K-Gates and owner acceptance remain unsatisfied.

**Classification legend:** VERIFIED · PARTIALLY VERIFIED · NOT VERIFIED · GAP · NOT APPLICABLE

---

## 1. Executive summary

This session executed **coordinated repository-level** Phase K work across **K1–K5**: authorization and authentication review, full in-repo `ADMIN_TOKEN` inventory, API parity analysis, audit/PII review, and **local** automated verification. **No application code, routes, `.env`, migrations, bootstrap, flags, deploy, or `ADMIN_TOKEN` changes** were made. **No commit or push.**

### Workstream completion

| Workstream | Status | Notes |
|------------|--------|-------|
| **A — K1 + K2** (authz + auth) | **Completed** (repository review) | Four roles vs §5; middleware; tokens; session; audit filter |
| **B — K3** (`ADMIN_TOKEN`) | **Completed** (inventory + parity) | Two Laravel legacy routes; repo consumers documented; external ops **NOT VERIFIED** |
| **C — K4** (audit / PII) | **Completed** (recommendations + owner policy recorded in addendum) | OQ-9 **resolved** (7-year retention; deletion job not implemented) |
| **D — K5** (automated verification) | **Completed** (local VM) | Platform 121/340; customer sample 21/98; <vm100-deploy-ssh-user> 32 Vitest; build pass |
| **Browser role-matrix** | **Not executed** | Not marked VERIFIED |
| **Staging / production** | **Not verified** | Local tests only |

### Severity summary

| Severity | Count | Examples |
|----------|-------|----------|
| **High** | 0 | — |
| **Medium** | 4 | External `ADMIN_TOKEN` consumers unknown; API response-shape parity gaps; PII in CSV/audit metadata; ACC unmerged |
| **Low** | 3 | Stale Sanctum tokens after staff deactivate (middleware-blocked); platform `/health` deferred; §2 Decision 9 `--force` doc drift |

### K-Gate snapshot

| Gate | Repository readiness | Blocked by |
|------|---------------------|------------|
| **K-Gate 0** | **Partial** | OQ-5 **DEFERRED**; OQ-6/7/9 **recorded** (addendum v1.0); formal signature + Phase K scope approval still required |
| **K-Gate 1** | **Partial** | In-repo inventory done; external consumers **NOT VERIFIED** |
| **K-Gate 2–4** | **Not ready** | No authorized migration / retirement |

---

## 2. K1 authorization review

### 2.1 Role matrix (§5) vs `PlatformRole`

**Source:** `laravel/app/Support/Platform/PlatformRole.php`, `PlatformPermission.php`  
**Tests:** `laravel/tests/Unit/Platform/PlatformRolePermissionTest.php`

| Role | §5 intent | Enum permissions | Route enforcement | Classification |
|------|-----------|------------------|-----------------|----------------|
| **SUPER_ADMIN** | Full authority | `allPermissions()` | `platform.permission:*` on mutating routes | **VERIFIED** |
| **ADMIN** | Ops + audit; no staff/live catalog/replay | Matches design (no `StaffManage`, no live catalog, no replay) | Feature tests per area | **VERIFIED** |
| **BILLING_ADMIN** | Billing + sandbox catalog; no inquiries/staff/audit full | No `InquiriesView`, no `StaffView`, no `AuditFull` | `PlatformAdminInquiriesTest`, `PlatformAdminBillingTest` | **VERIFIED** |
| **SUPPORT** | Read-only + filtered audit | No mutation permissions in enum | Export 403; mutation routes 403/404 | **VERIFIED** |

**Evidence:** `PlatformLiveCatalogBoundaryTest`, `PlatformWebhookReplayVerificationTest`, `PlatformAdminBillingTest`, `PlatformStaffManagementTest`, `PlatformAuditEventsApiTest`.

### 2.2 `PlatformAuthorizer` and middleware

| Component | Path | Behavior | Classification |
|-----------|------|----------|----------------|
| Authorizer | `laravel/app/Services/Platform/PlatformAuthorizer.php` | Re-reads user; requires `account_status=active` + active `platform_staff` | **VERIFIED** |
| Staff gate | `EnsurePlatformStaff` | 403 if no active staff; sets `platform_staff` on request | **VERIFIED** |
| Permission gate | `EnsurePlatformPermission` | Delegates to `PlatformAuthorizer::authorize` | **VERIFIED** |
| Feature flag | `EnsurePlatformAdminEnabled` | 503 when `platform.<vm100-deploy-ssh-user>.enabled` false | **VERIFIED** |
| Customer account | `RejectSuspendedAccount` | Blocks suspended users on customer + platform stacks | **VERIFIED** |
| Tenant workspace | `EnsureTenantOperational` | 403 for suspended/closed tenant on customer workspace routes | **VERIFIED** |

**Route map:** `laravel/routes/platform-<vm100-deploy-ssh-user>.php` — each endpoint has explicit `platform.permission:{case}`.

### 2.3 Customer vs platform boundary

| Check | Finding | Classification |
|-------|---------|----------------|
| Tenant `owner` does not grant platform permissions | Authorizer ignores `tenant_memberships.role` | **VERIFIED** (`PlatformAuthorizerTest`) |
| Platform routes under `/api/platform/<vm100-deploy-ssh-user>/*` | Separate prefix + middleware stack | **VERIFIED** |
| Customer routes under `/api/*` | No `platform.staff` on customer group | **VERIFIED** (`laravel/routes/api.php`) |
| `ADMIN_TOKEN` legacy routes | Outside platform middleware; shared secret auth | **VERIFIED** |

### 2.4 Suspension enforcement

| Mechanism | Path | Effect | Tests | Classification |
|-----------|------|--------|-------|----------------|
| User suspend | `PlatformCustomerUserService::suspend` | Sets `account_status=suspended`; **deletes all Sanctum tokens** | `PlatformAdminUserSuspensionTest` | **VERIFIED** |
| Staff deactivate | `PlatformStaffService::deactivateStaff` | Sets staff inactive; **revokes platform-prefixed tokens** | `PlatformStaffManagementTest` | **VERIFIED** |
| Tenant suspend/closed | `EnsureTenantOperational` | 403 on customer workspace routes | `PlatformTenantOperationalMiddlewareTest` | **VERIFIED** |

**Note (Low):** After staff deactivate, non-platform Sanctum tokens (if any) on the same user are **not** revoked; platform API access still **blocked** by `EnsurePlatformStaff` when `platform_staff.status` ≠ active. **PARTIALLY VERIFIED** hygiene.

### 2.5 SUPPORT audit filtering

**Source:** `laravel/app/Support/Platform/PlatformAuditFilter.php`  
**Read path:** `PlatformAuditRepository::listForStaff()`  
**Tests:** `PlatformAuditFilterTest`, `PlatformAuditRepositoryTest`, `PlatformAuditEventsApiTest`

Allowlist includes `inquiry.viewed`, `inquiry.exported`, `support.*.viewed`; excludes `staff.deactivated`, `platform_staff.*`, billing mutations. **VERIFIED**.

---

## 3. K2 authentication review

### 3.1 Platform Sanctum token lifecycle

| Topic | Implementation | Classification |
|-------|----------------|----------------|
| Token naming | `platform-<vm100-deploy-ssh-user>:{device}` via `PlatformStaffTokenService::TOKEN_PREFIX` | **VERIFIED** |
| Login | `PlatformAdminLoginController` — requires verified email, active account, active `platform_staff` | **VERIFIED** (`PlatformAdminAuthTest`) |
| Logout | `PlatformAdminLogoutController` — deletes **current** token only | **VERIFIED** |
| Staff deactivate | `revokeAllPlatformTokensForUser` — deletes tokens with platform prefix | **VERIFIED** |
| User suspend | `$target->tokens()->delete()` — all tokens | **VERIFIED** |

**Not implemented (by owner decision):** 2FA rejected **for Phase K** (OQ-6 **C**); email domain allowlist (OQ-5 **DEFERRED**).

### 3.2 Admin SPA session

| Topic | Path | Finding | Classification |
|-------|------|---------|----------------|
| Storage | `<vm100-deploy-ssh-user>/src/lib/platformAdminSession.ts` | `sessionStorage` key `gosme.platform.<vm100-deploy-ssh-user>.session`; token only | **VERIFIED** |
| Auth provider | `<vm100-deploy-ssh-user>/src/app/auth/PlatformAdminAuthProvider.tsx` | Reads session → `GET /me`; login writes session | **VERIFIED** |
| Nav vs API | `platformAdminPermissions.ts` + Vitest matrix | UX hides nav; API 403 authoritative | **VERIFIED** (`platformAdminRoleMatrix.test.ts`) |

**Browser multi-role smoke:** **NOT VERIFIED** (not run this session).

---

## 4. K3 `ADMIN_TOKEN` endpoint and consumer inventory

### 4.1 Configuration

| Item | Location |
|------|----------|
| Env var | `ADMIN_TOKEN` (`laravel/.env.example`, <pve-ssh-user> `.env.example`) |
| Config | `laravel/config/services.php` → `services.<vm100-deploy-ssh-user>.token` |
| Empty token behavior | Legacy controllers return **404** (hidden), not 401 |

### 4.2 Laravel legacy routes (in-repo)

| # | Method | Path | Controller | Auth | Platform replacement |
|---|--------|------|------------|------|----------------------|
| L1 | `GET` | `/api/inquiries` | `InquiryController` | Bearer `ADMIN_TOKEN` | `GET /api/platform/<vm100-deploy-ssh-user>/inquiries`, `.../export`, `.../{inquiryId}` |
| L2 | `PUT` | `/api/billing/sandbox-catalog/grow-monthly` | `BillingSandboxCatalogController` | Bearer `ADMIN_TOKEN` | `PUT /api/platform/<vm100-deploy-ssh-user>/billing/sandbox-catalog/grow-monthly` |

**Route registration:** `laravel/routes/api.php` (lines ~126–129 for L1; ~126–127 for L2).

### 4.3 In-repository consumers and references

| Consumer | Path | Role | Classification |
|----------|------|------|----------------|
| PHPUnit legacy inquiries | `laravel/tests/Feature/InquiryApiTest.php` | Test bearer | **VERIFIED** |
| PHPUnit legacy sandbox catalog | `laravel/tests/Feature/Billing/BillingSandboxCatalogTokenTest.php` | Test bearer | **VERIFIED** |
| Platform inquiry tests | `PlatformAdminInquiriesTest` (legacy path assertions) | Test bearer | **VERIFIED** |
| Express marketing server | `server/index.js` — `GET /api/inquiries` | Uses `process.env.ADMIN_TOKEN` | **VERIFIED** (code present; **production use NOT VERIFIED**) |
| README / ops docs | `README.md` (curl example) | Human/script | **VERIFIED** (documentation) |
| Deploy scripts | `deploy/production/vividworks-prod-deploy.sh` | Expects `ADMIN_TOKEN` in env set | **VERIFIED** (names only) |
| Runbooks | `docs/runbooks/A4.5-R8-rollback-assessment.sh` | Mentions `ADMIN_TOKEN` | **VERIFIED** |
| Admin SPA | `<vm100-deploy-ssh-user>/**` | **No** `ADMIN_TOKEN` usage | **VERIFIED** |

### 4.4 External / operational consumers

Coolify/manual curls, Termius env, owner laptops, CI jobs, and preview hosts that call `GET /api/inquiries` or sandbox catalog PUT with `ADMIN_TOKEN` are **NOT VERIFIED** in this repository pass. They must be treated as **possibly active** until owner inventory confirms otherwise.

---

## 5. API parity matrix

| Legacy (L#) | Platform replacement | Auth parity | Functional parity | Response shape | Classification |
|-------------|---------------------|-------------|-----------------|----------------|--------------|
| **L1** list | `GET /platform/<vm100-deploy-ssh-user>/inquiries` | Token → role + `inquiries.view` | Shared `InquiryAdminService`; legacy limit 100 vs paginated platform | Legacy: `{ inquiries, createdAt }`; Platform: `{ data, meta, created_at }` | **PARTIALLY VERIFIED** |
| **L1** export | `GET .../inquiries/export` | Token → `inquiries.export` | Platform only; filters + 1000 row cap | CSV with full `message` field | **VERIFIED** (platform); legacy has no export |
| **L1** detail | `GET .../inquiries/{id}` | Token → `inquiries.view` | Platform only + `inquiry.viewed` audit | Platform JSON | **VERIFIED** |
| **L2** sandbox catalog | `PUT .../billing/sandbox-catalog/grow-monthly` | Token → `billing.catalog.sandbox.write` | Same `BillingCatalogService::upsertSandboxGrowMonthly` | Legacy: **flat** JSON; Platform: wrapped `{ data: { ... } }` + audit event | **PARTIALLY VERIFIED** |

### Permission parity gaps

| Gap | Detail | Severity |
|-----|--------|----------|
| **G-K3-1** | Legacy token is **all-or-nothing** (no RBAC); platform enforces per-permission roles | **Medium** — migration must assign staff roles correctly |
| **G-K3-2** | Legacy sandbox catalog: any bearer with token; platform: SUPER_ADMIN or BILLING_ADMIN only | **Medium** — intentional; confirm no non-billing ops relied on legacy |
| **G-K3-3** | Response envelope differences (flat vs `data`) | **Medium** — consumers must update parsers |

**No code defects** requiring immediate fix were identified; parity gaps are **migration/documentation** items unless owner approves response-shim changes.

---

## 6. K4 audit and PII review

### 6.1 `platform_audit_events`

| Topic | Finding | Classification |
|-------|---------|----------------|
| Append-only (Eloquent) | `PlatformAuditEvent` blocks `update`/`delete` in model events | **VERIFIED** |
| Query-builder bypass | Direct SQL / `DB::table()` can still mutate | **GAP** (documented in v1.2) |
| Metadata content | Staff/customer/tenant/project/billing/inquiry actions store operational fields (`reason`, `changes`, export `filters` with email) | **VERIFIED** |
| SUPPORT visibility | Filtered list uses allowlist only | **VERIFIED** |
| Full audit API | ADMIN/SUPER_ADMIN via `audit.full` | **VERIFIED** |

### 6.2 Inquiry CSV exports

**Path:** `PlatformAdminInquiriesController::export`

- Columns include **name, email, business, plan, full message** (contact PII).
- Export audit stores `row_count` and **filter keys** (`email`, `plan`, `q`, `from`, `to`) in metadata — may duplicate PII in audit store.

**Classification:** **VERIFIED** exposure; owner policy recorded in addendum (OQ-9).

### 6.3 Owner policy (OQ-9 resolved — addendum)

1. **Retention:** **7 years** for audit data in ACC policy scope.
2. **Export CSV:** Retain all fields including full **message** and **email** (OQ-9b).
3. **Audit metadata:** Retain original **email** in `inquiry.exported` filter metadata (OQ-9c).
4. **Deletion:** Automated deletion **permitted after** 7 years (OQ-9d); **purge job not designed or implemented** in repository-readiness work.
5. **Staff deletion (OQ-7):** **Soft deactivation only** — no hard delete of `platform_staff` in ACC scope.

### 6.4 Engineering recommendations (non-binding)

1. **SUPPORT:** Keep allowlist strict when adding new actions; add review checklist to PR template.
2. **Deletion job:** Separate work item after legal/ops review — do not start without authorization.

---

## 7. K5 automated verification results

**Environment:** Cursor Cloud Agent VM, 2026-12-16. Laravel tests use SQLite `RefreshDatabase` unless noted. Clean env for flag tests: `env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL`.

| # | Command | Result |
|---|---------|--------|
| 1 | `cd laravel && env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit tests/Unit/Platform tests/Feature/Platform` | **PASS** — 121 tests, 340 assertions (~1.6s) |
| 2 | `cd laravel && env -u ... ./vendor/bin/phpunit tests/Feature/InquiryApiTest.php tests/Feature/Billing/BillingSandboxCatalogTokenTest.php tests/Feature/Auth/I1IdentityTest.php tests/Feature/IndexProjectsTest.php tests/Feature/Platform/PlatformSuspendedUserMiddlewareTest.php` | **PASS** — 21 tests, 98 assertions |
| 3 | `cd <vm100-deploy-ssh-user> && npm test -- --run` | **PASS** — 32 tests (10 files) |
| 4 | `cd <vm100-deploy-ssh-user> && npm run typecheck` | **PASS** |
| 5 | `cd <vm100-deploy-ssh-user> && npm run build` | **PASS** (Vite production build) |

**Not run:** Full customer `tests/Feature` suite (excluding Platform); browser role-matrix; staging/production smoke.

**Distinction:** Results prove **repository correctness on agent VM** only — **not** operational approval.

---

## 8. Coexistence and rollback proposal

### 8.1 Coexistence (owner-authorized migration period)

1. Keep `ADMIN_TOKEN` and both legacy routes **enabled**.
2. Enable `PLATFORM_ADMIN_ENABLED` only on **controlled** environments after migrations + bootstrap.
3. Migrate consumers **one at a time** to platform Sanctum + role assignment (see parity matrix).
4. Run parallel verification: legacy call + platform call comparing catalog row / inquiry counts.
5. Document each consumer cutover in ops runbook with date and owner sign-off.

### 8.2 Rollback (per consumer or global)

| Trigger | Action |
|---------|--------|
| Platform regression after consumer switch | Re-point consumer back to legacy route + `ADMIN_TOKEN` |
| Platform flag incident | Set `PLATFORM_ADMIN_ENABLED=false` (platform routes 503); legacy token paths continue |
| Bad catalog upsert via platform | Restore catalog row from DB backup; legacy PUT still available during coexistence |
| Erroneous staff role assignment | Deactivate staff record; revoke platform tokens; consumer uses legacy until fixed |

**Prerequisites for rollback:** Known-good `ADMIN_TOKEN` value in secret store; consumer configs versioned; DB backup before billing mutations.

---

## 9. Outstanding owner decisions

See **addendum** `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md`.

| ID | Status |
|----|--------|
| OQ-5 | **DEFERRED** (no allowlist) |
| OQ-6 | **RESOLVED (Phase K)** — **C** reject 2FA for Phase K (not permanent) |
| OQ-7 | **RESOLVED** — **A** soft deactivation only |
| OQ-8 | **UNCHANGED** — monorepo |
| OQ-9 | **RESOLVED** — 7-year retention; full CSV; retain email in audit filters; deletion after 7y permitted (job TBD) |

**Additional ops decisions (not OQs):**

- Authorize shared DB migrate + bootstrap + staging flag enablement.
- Authorize Admin SPA deploy.
- Complete **external** `ADMIN_TOKEN` consumer inventory.
- Approve Phase K **implementation** beyond repository analysis (K-Gate 0 sign-off).

---

## 10. K-Gate 0–4 readiness assessment

| Gate | Criterion | Repository evidence | Ready? |
|------|-----------|---------------------|--------|
| **K-Gate 0** | OQ-5/6/7/9 + scope approval | OQ-5 deferred; 6/7/9 recorded in addendum; signature + scope doc pending | **Partial** |
| **K-Gate 1** | Inventory + parity + rollback plan | In-repo inventory + §8 proposal | **Partial** (external consumers unknown) |
| **K-Gate 2** | Controlled consumer migration | Not started | **No** |
| **K-Gate 3** | Retirement authorization | Not started | **No** |
| **K-Gate 4** | Closure + owner acceptance | Not started | **No** |

**Phase K completion:** **NOT COMPLETE.**

---

## 11. Recommendations and next actions

1. **Owner:** Confirm external `ADMIN_TOKEN` consumers (preview, vm100, scripts, Express vs Laravel routing on marketing).
2. **Owner:** Formal sign-off on recorded **OQ-6/7/9** decisions; keep OQ-5 deferred.
3. **Engineering (when authorized):** Merge ACC branch; run full CI customer + platform suites.
4. **Engineering (when authorized):** Staging migrate → bootstrap dry-run → bootstrap execute → `PLATFORM_ADMIN_ENABLED=true` → smoke with real staff matrix.
5. **K3 migration:** Per-consumer checklist using §5 parity matrix; update parsers for `{ data: ... }` responses.
6. **K4:** Implement retention/deletion enforcement only after separate engineering authorization (OQ-9 policy recorded).
7. **Optional doc fix (separate task):** Align §2 Decision 9 with §9.3 on `--force` in Master Design Record (not done here).

---

## Appendix — Files inspected (representative)

**Authorization / platform:** `PlatformRole.php`, `PlatformPermission.php`, `PlatformAuthorizer.php`, `EnsurePlatformStaff.php`, `EnsurePlatformPermission.php`, `EnsureTenantOperational.php`, `RejectSuspendedAccount.php`, `platform-<vm100-deploy-ssh-user>.php`, `PlatformStaffService.php`, `PlatformCustomerUserService.php`, `PlatformAuditFilter.php`, `PlatformAuditRepository.php`

**K3 legacy:** `InquiryController.php`, `BillingSandboxCatalogController.php`, `routes/api.php`, `server/index.js`, `InquiryAdminService.php`

**K4 / J:** `PlatformAuditRecorder.php`, `PlatformAuditEvent.php`, `PlatformAdminInquiriesController.php`

**K2 / I:** `PlatformAdminLoginController.php`, `PlatformAdminLogoutController.php`, `PlatformStaffTokenService.php`, `<vm100-deploy-ssh-user>/src/lib/platformAdminSession.ts`, `PlatformAdminAuthProvider.tsx`

**Tests:** `tests/Unit/Platform/*`, `tests/Feature/Platform/*`, `InquiryApiTest.php`, `BillingSandboxCatalogTokenTest.php`, `<vm100-deploy-ssh-user>/**/*.test.ts(x)`

## Appendix — Files modified (this session)

| File | Change |
|------|--------|
| `docs/audits/GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md` | **Created** |
| `docs/audits/GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` | **Created** |

**No application source files modified.**

## Appendix — Re-verification (coordinated session, 2026-12-16 later pass)

Repository readiness deliverables were confirmed present (§1–§11). K1–K4 findings unchanged. **K5** suites re-executed on agent VM with `env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL`:

| Suite | Result |
|-------|--------|
| `tests/Unit/Platform` + `tests/Feature/Platform` | **PASS** — 121 tests, 340 assertions |
| Customer sample (Inquiry, Billing sandbox token, I1 identity, IndexProjects, suspended middleware) | **PASS** — 21 tests, 98 assertions |
| Admin Vitest (`npm test -- --run`) | **PASS** — 32 tests |

No browser role-matrix; no staging/production verification. Phase K remains **NOT COMPLETE**.