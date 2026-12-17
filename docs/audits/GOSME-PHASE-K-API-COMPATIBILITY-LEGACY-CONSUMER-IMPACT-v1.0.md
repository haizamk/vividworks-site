# GOSME ACC — Phase K API Compatibility & Legacy Consumer Impact (E7)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E7** API compatibility & legacy consumer impact |
| **Authority** | Master Design Record **v1.2** (`docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md`) — **read only; not modified** |
| **Method** | Static repository review (routes, controllers, services, tests, docs); **no** HTTP calls to production/staging legacy endpoints |
| **E7 status** | **COMPLETE** (repository contract analysis); live consumer behavior remains **PARTIALLY VERIFIED** per E1–E6 |
| **Migration** | **Not authorized** |

### Difference classification

| Label | Meaning |
|-------|---------|
| **COMPATIBLE** | Drop-in for a consumer that only needs documented legacy behavior |
| **PARTIALLY COMPATIBLE** | Same domain data/validation; client or ops changes required |
| **BREAKING** | Different URL, auth, shape, or semantics without adapter |
| **NOT APPLICABLE** | Consumer does not use this legacy endpoint |
| **UNKNOWN** | Consumer existence or call pattern not confirmed (E1–E6) |

**Discovery timestamp (UTC):** 2026-12-16.

---

## 1. Executive summary

Legacy GOSME exposes **two** shared-secret HTTP surfaces on the public Laravel `api` router (**L1**, **L2**), plus a **third** implementation of **L1** on the **Express** marketing server. Platform Admin replacements live under `/api/platform/[REDACTED]/*` with **Sanctum**, **RBAC**, optional **503** when `platform.[REDACTED].enabled` is false, and **audit** on platform mutations/views.

| Endpoint | Platform counterpart | Overall compatibility (naïve URL swap) |
|----------|---------------------|----------------------------------------|
| **L1** `GET /api/inquiries` | `GET /api/platform/[REDACTED]/inquiries` (+ `.../export`, `.../{id}`) | **BREAKING** (auth, envelope, pagination, `createdAt` vs `created_at`, feature flag) |
| **L2** `PUT /api/billing/sandbox-catalog/grow-monthly` | `PUT /api/platform/[REDACTED]/billing/sandbox-catalog/grow-monthly` | **PARTIALLY COMPATIBLE** (same body validation and shared `BillingCatalogService`; **BREAKING** response wrapper and auth) |

**Express L1** is **BREAKING** vs Laravel legacy and vs platform: separate process, optional file-backed store, same path only when marketing Node serves `/api/*`.

**Consumer impact:** Admin SPA already uses platform APIs (**NOT APPLICABLE** to legacy). Operators documented on README/M3 runbook/curl face **BREAKING** changes unless given **adapter** scripts or **dual-path coexistence** during K-Gate 2. Inventory rows with **UNKNOWN** live status (**R-04–R-07, R-13–R-15, R-14**) must be assumed **possibly active** until owner acknowledgement (E6).

**Tests:** Legacy L1/L2 and platform inquiries/catalog have **Feature** coverage; **gaps** include cross-stack Express tests, L2 validation **422** matrix, and explicit legacy→platform **response contract** tests for catalog PUT.

---

## 2. Source files and routes inspected

### 2.1 Laravel bootstrap and routing

| Artifact | Role |
|----------|------|
| `laravel/bootstrap/app.php` | Prefix `api`; loads `routes/api.php` and `routes/platform-<vm100-deploy-ssh-user>.php` |
| `laravel/routes/api.php` | L1 line 129; L2 lines 126–127 |
| `laravel/routes/platform-<vm100-deploy-ssh-user>.php` | Platform inquiries + sandbox catalog |

### 2.2 Legacy (Laravel)

| L | File |
|---|------|
| L1 | `laravel/app/Http/Controllers/Api/InquiryController.php` |
| L1 | `laravel/app/Services/Inquiry/InquiryAdminService.php` |
| L2 | `laravel/app/Http/Controllers/Api/Billing/BillingSandboxCatalogController.php` |
| L2 | `laravel/app/Services/Billing/BillingCatalogService.php` |
| Auth config | `laravel/config/services.php` → `env('ADMIN_TOKEN')` |

### 2.3 Legacy (Express)

| File | Role |
|------|------|
| `server/index.js` | `GET /api/inquiries`, `ADMIN_TOKEN` bearer |
| `server/store.js` | `list()` — limit 100, `createdAt` field |

### 2.4 Platform Admin

| File | Role |
|------|------|
| `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminInquiriesController.php` | List, show, export |
| `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminBillingController.php` | `upsertSandboxGrowMonthly` |
| `laravel/app/Http/Middleware/EnsurePlatformAdminEnabled.php` | 503 when disabled |
| `laravel/app/Http/Middleware/EnsurePlatformStaff.php` | Staff gate |
| `laravel/app/Http/Middleware/EnsurePlatformPermission.php` | RBAC |
| `laravel/app/Services/Platform/PlatformAuditRecorder.php` | Audit side effects (referenced by controllers) |
| `laravel/app/Services/Platform/PlatformAuthorizer.php` | 403 `Tidak dibenarkan.` |

### 2.5 Permissions authority (MDR v1.2 §5.3)

| Permission | Roles (MDR) | L1/L2 use |
|------------|-------------|-----------|
| `inquiries.view` | SUPER_ADMIN, ADMIN, SUPPORT | L1 list/show |
| `inquiries.export` | SUPER_ADMIN, ADMIN | CSV export (no legacy equivalent) |
| `billing.catalog.sandbox.write` | SUPER_ADMIN, BILLING_ADMIN | L2 |
| `billing.catalog.live.write` | SUPER_ADMIN | Not L2 |

### 2.6 Tests and SPA

| File | Scope |
|------|--------|
| `laravel/tests/Feature/InquiryApiTest.php` | L1 Laravel + contact/health |
| `laravel/tests/Feature/Billing/BillingSandboxCatalogTokenTest.php` | L2 legacy |
| `laravel/tests/Feature/Platform/PlatformAdminInquiriesTest.php` | Platform L1 + legacy coexistence |
| `laravel/tests/Feature/Platform/PlatformAdminBillingTest.php` | Platform sandbox/live catalog + audit |
| `<vm100-deploy-ssh-user>/src/lib/platformAdminApi.ts` | Platform base URL only |
| `<vm100-deploy-ssh-user>/README.md` | No `ADMIN_TOKEN` |

### 2.7 Operator documentation

| Doc | Legacy reference |
|-----|------------------|
| `README.md` | L1 curl (E4) |
| `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | L2 PUT |
| `docs/runbooks/A4.5-termius-env-creation-R10.md` | `ADMIN_TOKEN` in `.env` template only (E6) |

---

## 3. Legacy API contracts

### 3.1 L1 — `GET /api/inquiries`

#### 3.1.1 Laravel

| Aspect | Contract |
|--------|----------|
| **Route** | `Route::get('/inquiries', InquiryController::class)` — **no** route middleware (no throttle on route) |
| **Auth** | `Authorization: Bearer {token}` compared to `config('services.[REDACTED].token')` from `ADMIN_TOKEN` |
| **Authorization** | All-or-nothing; no RBAC |
| **Query params** | **None** |
| **Success 200** | `{ "inquiries": [ { id, name, email, business, plan, message, createdAt } ] }` — `createdAt` is `Y-m-d\TH:i:s.v\Z` UTC |
| **Empty token config** | **404** `{ "message": "Tidak dijumpai." }` |
| **Missing/wrong bearer** | **401** `{ "message": "Tidak dibenarkan." }` — case-sensitive `Bearer ` prefix |
| **List limit** | Newest **100** (`InquiryAdminService::LEGACY_LIST_LIMIT`) |
| **DB** | Read `inquiries` table |
| **Audit** | None |
| **Tenant isolation** | **NOT APPLICABLE** — global marketing inquiries |

#### 3.1.2 Express (`server/index.js`)

| Aspect | Contract |
|--------|----------|
| **Route** | `GET /api/inquiries` |
| **Auth** | Same bearer pattern; `ADMIN_TOKEN` unset → **404** (not 401) |
| **Success 200** | `{ "inquiries": [...] }` — items include `createdAt` |
| **Storage** | File `data/inquiries.json` **or** Postgres if `DATABASE_URL` set — **not** guaranteed same DB as Laravel on a given host |
| **List limit** | 100 (SQL `LIMIT 100` or file slice) |
| **L2** | **NOT APPLICABLE** on Express |

### 3.2 L2 — `PUT /api/billing/sandbox-catalog/grow-monthly`

#### 3.2.1 Laravel only

| Aspect | Contract |
|--------|----------|
| **Route** | `PUT` with `middleware('throttle:12,1')` |
| **Auth** | Same `ADMIN_TOKEN` bearer as L1 |
| **Body** | `amount` required regex `^\d+(\.\d{1,2})?$`; `currency` required string size 3 |
| **Validation failure** | Laravel default **422** JSON (not customized in controller) |
| **Success 200** | **Flat** JSON: `{ id, plan_code, amount, currency, sandbox_test_only: true }` — amounts as string |
| **Empty token** | **404**; wrong token **401** |
| **DB** | Upsert `billing_catalog_prices` row: `plan_code=grow`, monthly, `sandbox_test_only=true`; currency uppercased |
| **Audit** | None |

---

## 4. Platform API contracts

### 4.1 Inquiries — platform

| Method | Path | Permission | Notes |
|--------|------|------------|-------|
| GET | `/api/platform/[REDACTED]/inquiries` | `inquiries.view` | Paginated |
| GET | `/api/platform/[REDACTED]/inquiries/export` | `inquiries.export` | CSV stream |
| GET | `/api/platform/[REDACTED]/inquiries/{inquiryId}` | `inquiries.view` | Single + `inquiry.viewed` audit |

**Group middleware:** `platform.[REDACTED].enabled` → `auth:sanctum` → `account.active` → `platform.staff` → `throttle:platform-[REDACTED]`.

| Aspect | Contract |
|--------|----------|
| **Disabled flag** | **503** `{ "message": "Platform [REDACTED] tidak tersedia." }` |
| **Unauthenticated** | **401** (Sanctum) |
| **Wrong role** | **403** `{ "message": "Tidak dibenarkan." }` (e.g. BILLING_ADMIN on list) |
| **List 200** | `{ "data": [ { id, name, email, business, plan, message, created_at } ], "meta": { current_page, last_page, per_page, total } }` |
| **Query filters** | `per_page` (1–100), `page`, `email`, `plan`, `q`, `from`, `to` |
| **Export** | No legacy equivalent; SUPPORT **403** on export |
| **Tenant isolation** | **NOT APPLICABLE** — same global `inquiries` table via `InquiryAdminService` |

### 4.2 Sandbox catalog — platform

| Method | Path | Permission |
|--------|------|------------|
| PUT | `/api/platform/[REDACTED]/billing/sandbox-catalog/grow-monthly` | `billing.catalog.sandbox.write` |

| Aspect | Contract |
|--------|----------|
| **Body** | Identical validation rules to legacy L2 |
| **Success 200** | `{ "data": { id, plan_code, amount, currency, sandbox_test_only: true } }` |
| **DB** | Same `BillingCatalogService::upsertSandboxGrowMonthly` |
| **Audit** | `billing.sandbox_catalog_updated` (transactional with upsert) |
| **Roles** | BILLING_ADMIN and SUPER_ADMIN may write; ADMIN **403** on live catalog only (separate route) |

---

## 5. Detailed compatibility matrix

### 5.1 L1 — Laravel legacy vs platform list

| Dimension | Classification | Analysis |
|-----------|----------------|----------|
| Endpoint | **BREAKING** | Path prefix and login flow differ |
| Authentication | **BREAKING** | `ADMIN_TOKEN` vs Sanctum personal access token / session token |
| Authorization | **BREAKING** | Token = full access vs `inquiries.view`; BILLING_ADMIN blocked on platform |
| Request | **PARTIALLY COMPATIBLE** | Legacy: no params; Platform: optional filters + pagination |
| Response shape | **BREAKING** | `inquiries[]` vs `data[]` + `meta`; `createdAt` vs `created_at` |
| Status codes | **PARTIALLY COMPATIBLE** | Both use 401/404 patterns but **404 semantics differ** (unset `ADMIN_TOKEN` vs missing route) |
| Pagination | **BREAKING** | Legacy fixed 100; platform paginated |
| Filtering | **BREAKING** | Platform only |
| Side effects | **COMPATIBLE** | Read-only list |
| Audit | **BREAKING** | Platform records `inquiry.viewed` on **show** and export metadata on export |
| Tenant isolation | **NOT APPLICABLE** | Global inquiries |
| Consumer impact | — | Any script parsing `inquiries[0].createdAt` or assuming ≤100 rows **breaks**; SUPPORT may gain list but never had legacy token scope split |

### 5.2 L1 — Express vs Laravel legacy

| Dimension | Classification | Analysis |
|-----------|----------------|----------|
| Endpoint path | **COMPATIBLE** | Same path string |
| Authentication | **COMPATIBLE** | Same env var name and bearer rules |
| Response item fields | **PARTIALLY COMPATIBLE** | Both use `createdAt`; Express Postgres vs Laravel may differ in timestamp serialization |
| Data source | **BREAKING** | File volume vs Central PG — **different rows** on same host if both used |
| Consumer impact | — | README curl to **preview** hits Express (E2); staging API hits Laravel — **host determines stack** |

### 5.3 L2 — Laravel legacy vs platform

| Dimension | Classification | Analysis |
|-----------|----------------|----------|
| Endpoint | **BREAKING** | Under `/api/platform/[REDACTED]/` |
| Authentication | **BREAKING** | Sanctum + staff |
| Authorization | **BREAKING** | Legacy token anyone; platform requires `billing.catalog.sandbox.write` |
| Request body | **COMPATIBLE** | Same `amount`, `currency` rules |
| Response shape | **BREAKING** | Flat vs `{ data: { ... } }` |
| Status codes | **PARTIALLY COMPATIBLE** | 401/403/404/422 families align; platform adds **503** when flag off |
| Pagination / filtering | **NOT APPLICABLE** | N/A |
| Side effects (DB) | **COMPATIBLE** | Shared service method |
| Audit | **BREAKING** | Platform writes audit event |
| Tenant isolation | **NOT APPLICABLE** | Catalog row is global sandbox price |
| Consumer impact | — | M3 runbook curl must change URL, auth, and JSON path (`data.amount`) |

---

## 6. Consumer impact register

Cross-reference: `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` (E1–E6). Operational status preserved from inventory; impact is **contract-level** if the consumer is ACTIVE.

| ID | Consumer | L1 impact | L2 impact | Live status (inventory) |
|----|----------|-----------|-----------|-------------------------|
| **R-01** | Local dev marketing / Express | **BREAKING** if moving to platform (auth + shape); Express L1 unaffected until retired | N/A | VERIFIED code |
| **R-02** | PHPUnit legacy tests | Tests lock legacy contract — update when retiring L1/L2 | Same | VERIFIED |
| **R-03** | Platform PHPUnit + legacy path | Dual-path tests exist | N/A | VERIFIED |
| **R-04** | Preview `vividpreview-site` | Express L1 — **not** platform; migrating ops to platform **BREAKING** + wrong host if still on preview | N/A unless misrouted | UNKNOWN |
| **R-05** | Marketing prod site | Express L1 optional; data store split risk | N/A | UNKNOWN |
| **R-06** | Staging Laravel API | **PARTIALLY COMPATIBLE** with login + parser changes | **PARTIALLY COMPATIBLE** | UNKNOWN |
| **R-07** | Production vm100 Laravel | E3: empty runtime token → L1 **404**; if token set later, same as R-06 | L2 route absent in deployed list (E3) | NOT VERIFIED |
| **R-08** | M3 runbook operator | N/A | **BREAKING** without adapter | DOCUMENTATION ONLY |
| **R-09** | README / human curl | **BREAKING**; wrong host on preview (E4) | N/A | DOCUMENTATION ONLY |
| **R-10** | Termius R10 | Env only — no L1/L2 in repo blocks | N/A | UNKNOWN / ack pending |
| **R-11** | Prod deploy script | Bundles `ADMIN_TOKEN` key — enables legacy if set | Same | UNKNOWN operator |
| **R-12** | R8 rollback script | Name reference only | N/A | VERIFIED name |
| **R-13** | Coolify staging Laravel | Same as R-06 if env set | Same | NOT VERIFIED |
| **R-14** | Owner laptop / manual | **UNKNOWN** — assume **BREAKING** if ACTIVE | Same | ACK pending |
| **R-15** | n8n / schedulers | No repo proof of L1/L2 | Same | PARTIALLY VERIFIED E5 |
| — | **Admin SPA** | **NOT APPLICABLE** — platform already | **NOT APPLICABLE** | VERIFIED |
| — | **GitHub Actions** | No legacy in YAML (E5) | N/A | PARTIALLY VERIFIED |
| — | **Coolify deploy hooks** | No on-disk L1/L2 cron (E5) | N/A | UI **UNKNOWN** |

---

## 7. Migration recommendations (per consumer)

No migration executed. Recommendations assume K-Gate 2 authorization and `PLATFORM_ADMIN_ENABLED` on target environment.

| ID | Recommendation | Rationale |
|----|----------------|-----------|
| **R-01** | **DUAL-PATH COEXISTENCE** then retire Express L1 | Dev may need Express contact + separate inquiry store until marketing unified |
| **R-02** | **DUAL-PATH COEXISTENCE** → update tests at K-Gate 3 | Keep legacy tests until route retirement |
| **R-03** | **NOT APPLICABLE** (already platform-focused) | Coexistence tests are guardrails |
| **R-04**, **R-05** | **RETIRE AFTER OWNER CONFIRMATION** or **NOT APPLICABLE** | If `ADMIN_TOKEN` unset (E2), legacy L1 inactive; confirm before removing route |
| **R-06**, **R-13** | **DIRECT MIGRATION** for operators with staff token | Staging-first; parsers for `data` + `created_at` |
| **R-07** | **BLOCKED — EVIDENCE REQUIRED** | Confirm prod token policy + route deployment before migration |
| **R-08** | **ADAPTER REQUIRED** | Update runbook: platform URL, Sanctum, `data.*` JSON |
| **R-09** | **ADAPTER REQUIRED** | Fix README host (`api-staging` / platform) + auth docs |
| **R-10** | **BLOCKED — EVIDENCE REQUIRED** | E6 acknowledgement before changing snippets |
| **R-11** | **NOT APPLICABLE** to HTTP unless deploy sets token | Env bundle is enabler, not caller |
| **R-12** | **NOT APPLICABLE** | Assessment script only |
| **R-14** | **BLOCKED — EVIDENCE REQUIRED** | Owner inventory §E6 |
| **R-15** | **BLOCKED — EVIDENCE REQUIRED** | n8n export + workflow grep (E5) |
| **Admin SPA** | **NOT APPLICABLE** | Already on platform |
| **M3 / manual curl** | **ADAPTER REQUIRED** | L2 response wrapper + Sanctum |

---

## 8. Test coverage and gaps

### 8.1 Covered (repository)

| Area | Evidence |
|------|----------|
| Legacy L1 auth, 404/401, order, 100-cap, `createdAt` | `InquiryApiTest::test_inquiries_follow_*`, `test_inquiries_return_only_the_newest_hundred` |
| Legacy L2 bearer contract | `BillingSandboxCatalogTokenTest` |
| Platform inquiries list/show/export/RBAC | `PlatformAdminInquiriesTest` |
| Platform sandbox catalog + audit | `PlatformAdminBillingTest::test_sandbox_catalog_*` |
| Legacy + platform same row fields | `PlatformAdminInquiriesTest::test_platform_and_legacy_share_same_inquiry_fields` |
| Feature flag 503 | `PlatformAdminInquiriesTest::test_feature_flag_disabled_blocks_platform_inquiries` |
| Admin SPA RBAC (no legacy) | `<vm100-deploy-ssh-user>/src/lib/platformAdminRoleMatrix.test.ts`, `InquiriesPage.test.tsx` |

### 8.2 Missing or weak

| Gap | Risk |
|-----|------|
| **No automated Express** test for `GET /api/inquiries` | Marketing L1 regressions undetected |
| **No test** asserting L2 legacy vs platform **response wrapper** equivalence | Operator scripts may miss `data` nesting |
| **No explicit 422** cases for invalid `amount`/`currency` on L2 (legacy or platform) | Client error handling **UNKNOWN** |
| **No integration test** Express file store vs Laravel PG on same inquiry id | Dual-stack data divergence |
| **Compatibility matrix not enforced in CI** | Future drift between `toLegacyPayload` and `toPlatformPayload` |
| **Tenant isolation** | **NOT APPLICABLE** for L1/L2 (documented only) |

---

## 9. Blocking issues

| # | Issue | Severity |
|---|--------|----------|
| B1 | **Host routing ambiguity** — same path `/api/inquiries` on Express vs Laravel | High for R-04, R-05, R-09 |
| B2 | **Response envelope and field names** — consumers must not assume legacy shape on platform | High |
| B3 | **Auth model** — shared secret vs per-staff Sanctum + role matrix (BILLING_ADMIN: L2 yes, L1 no) | High |
| B4 | **`PLATFORM_ADMIN_ENABLED=false`** → platform **503** while legacy may still answer | Medium (coexistence planning) |
| B5 | **Production `ADMIN_TOKEN` empty** (E3) — legacy L1 hidden as **404**; operators may confuse with “removed” | Medium |
| B6 | **Owner acknowledgement pending** (E6) + **E5 n8n/secrets** — unknown ACTIVE consumers | High for K-Gate 1 closure |
| B7 | **K-Gate 0 signature + scope approval** not complete | Blocks implementation |

---

## 10. Recommended E8 next step

Per `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.2 **E8** — **Laravel legacy consumers** (internal PHP/artisan callers besides public HTTP routes):

1. **Repository pass (read-only):** ripgrep Laravel `app/` for `ADMIN_TOKEN`, `services.[REDACTED].token`, `InquiryAdminService`, `BillingCatalogService::upsertSandboxGrowMonthly` outside HTTP controllers.
2. **Server pass (owner or agent with SSH read-only):** confirm no artisan commands or queued jobs call L1/L2 URLs or duplicate catalog logic.
3. **Deliverable:** `GOSME-PHASE-K-INTERNAL-LARAVEL-LEGACY-CONSUMER-VERIFICATION-v1.0.md` linking any caller to **DIRECT MIGRATION** vs **NOT APPLICABLE**.
4. **Sync inventory** row extensions if new consumer IDs are discovered (preserve R-01–R-15).

E7 does **not** replace E8; HTTP contract review is necessary but not sufficient for K-Gate 1.

---

## 11. Verification limitations

- **No** live HTTP requests to production or staging legacy endpoints with bearer tokens.
- **No** runtime inspection of `PLATFORM_ADMIN_ENABLED`, `ADMIN_TOKEN`, or Sanctum tokens on hosts (E1–E3 snapshots may be stale).
- **MDR v1.2** cited from Phase B document; no re-validation of every platform route outside L1/L2 scope.
- **Consumer ACTIVE/INACTIVE** not inferred — **UNKNOWN** preserved per E1–E6.
- **No** commit, push, deploy, schema, or code/test changes.
- Master Design Record v1.2 and Phase J owner review report **unchanged**.

---

## 12. Operational integrity confirmation

- Read-only static analysis and documentation only.
- No secrets read or recorded.
- Uncommitted and untracked work preserved.