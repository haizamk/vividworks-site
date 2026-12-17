# GOSME ACC — Phase K Admin SPA Legacy Consumer Verification (E11)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E11** Admin SPA |
| **Related** | E7 API compatibility, E4 manual scripts, E9 CI/CD, inventory consumer register |
| **Method** | Read-only source + existing `<vm100-deploy-ssh-user>/dist` grep; Laravel route cross-check `[repo]` |
| **E11 status** | **COMPLETE** |
| **Migration** | **Not authorized** |

**Discovery timestamp (UTC):** 2026-12-17.

---

## 1. Executive summary

| Question | Answer |
|----------|--------|
| Does the Admin SPA use **`ADMIN_TOKEN`** or **`VIVIDWORKS_ADMIN_TOKEN`**? | **No** — zero matches under `<vm100-deploy-ssh-user>/` in `.ts`/`.tsx`/`.env.example` |
| Does it call legacy **L1** `GET /api/inquiries`? | **No** — uses platform **`GET /api/platform/…/inquiries`** via `platformAdminApi` |
| Does it call legacy **L2** `PUT /api/billing/sandbox-catalog/grow-monthly`? | **No** — uses platform **`PUT …/billing/sandbox-catalog/grow-monthly`** (relative to platform base URL), Sanctum bearer, RBAC |
| Authentication model | **Laravel Sanctum** personal access token from **`POST …/login`**; **`Authorization: Bearer {session.token}`** — not shared legacy bearer |
| Build artifacts | **`<vm100-deploy-ssh-user>/dist`** present (built **2026-12-16**); **no** legacy token strings; bundle contains platform paths only |
| Inventory classification | **NOT APPLICABLE** to legacy L1/L2 + **`ADMIN_TOKEN`**; **CONFIRMED PLATFORM API CONSUMER** |

The Admin SPA is **not** an external consumer of legacy inquiry/catalog APIs. Catalog path **suffix** overlaps L2 naming; **URL prefix, auth, and middleware** are platform-only.

---

## 2. Files inspected

### 2.1 Application source (`<vm100-deploy-ssh-user>/src/` — 37 modules)

| Area | Files |
|------|--------|
| API client | `lib/platformAdminApi.ts`, `lib/platformAdminTypes.ts`, `lib/platformAdminSession.ts` |
| Auth | `app/auth/PlatformAdminAuthProvider.tsx`, `RequirePlatformStaff.tsx`, `LoginPage.tsx` |
| RBAC / nav | `lib/platformAdminPermissions.ts`, `lib/rolePermissionFixtures.ts` |
| Routes / features | `App.tsx`, `routes/InquiriesPage.tsx`, `BillingPage.tsx`, `AuditPage.tsx`, `UsersPage.tsx`, `TenantsPage.tsx`, `StaffPage.tsx`, `ProjectsPage.tsx`, `PaymentsPage.tsx`, `OverviewPage.tsx` |
| Build / env | `vite.config.ts`, `vite-env.d.ts`, `main.tsx` |
| Tests | `*.test.ts(x)` under `src/` (Vitest; mocked API) |

### 2.2 Package docs & config

| File | Role |
|------|------|
| `<vm100-deploy-ssh-user>/README.md` | Documents Platform Admin API only |
| `<vm100-deploy-ssh-user>/.env.example` | `VITE_PLATFORM_ADMIN_API_URL` only |
| `<vm100-deploy-ssh-user>/package.json` | Dev proxy; no legacy env |

### 2.3 Laravel cross-reference (routing authority)

| File | Role |
|------|------|
| `laravel/routes/platform-<vm100-deploy-ssh-user>.php` | Platform inquiries, export, sandbox/live catalog, Sanctum + `platform.permission:*` |
| `laravel/routes/api.php` | Legacy L1/L2 (not referenced by SPA) |
| `laravel/bootstrap/app.php` | Platform routes under `api` prefix |

### 2.4 Build artifacts (existing only)

| Artifact | Timestamp (UTC) |
|----------|-----------------|
| `<vm100-deploy-ssh-user>/dist/assets/index-Dfyu1FYe.js` | 2026-12-16 ~14:27:45 |
| `<vm100-deploy-ssh-user>/dist/index.html` | same |

No rebuild performed in E11.

---

## 3. Authentication findings

| Topic | Implementation | Legacy overlap? |
|-------|----------------|-----------------|
| **Login** | `platformAdminApi.login(email, password)` → `POST {base}/login` with `device_name` (`platformAdminApi.ts` L69–74) | **No** |
| **Token storage** | `sessionStorage` key `gosme.platform.[REDACTED].session` — JSON `{ token }` (`platformAdminSession.ts`) | **No** `ADMIN_TOKEN` |
| **Session validation** | On load: `readSession()` → `GET /me` (`PlatformAdminAuthProvider.tsx` L30–48) | Platform staff only |
| **Logout** | `POST /logout`; clear session (`L65–72`) | — |
| **Request auth** | `Authorization: Bearer ${session.token}` on all authenticated `platformAdminApi` calls (`platformAdminApi.ts` L28) | **Sanctum PAT**, not env-shared legacy secret |
| **401 handling** | `clearSession()` + thrown error (`platformAdminApi.ts` L46–52) | — |
| **Route guards** | `RequirePlatformStaff` (session + `me`); `RequireNavPermission` (UX mirror of permissions) | API 403 authoritative per README |
| **Cookies** | **Not used** for API auth in client code (fetch + bearer header) | — |

**Distinction:** Legacy L1/L2 expect a **static `ADMIN_TOKEN`** env secret with **no RBAC**. Platform Admin expects **per-staff Sanctum token** plus **`permissions[]`** from `/me`.

---

## 4. API consumer matrix

**Base URL:** `VITE_PLATFORM_ADMIN_API_URL` or default `/api/platform/[REDACTED]` (`platformAdminApi.ts` L4–6).  
**Resolved legacy equivalent:** always under `/api/platform/…`, never bare `/api/inquiries` or `/api/billing/…` without platform prefix.

| Feature | Page / component | Client call | HTTP | Platform path (relative to base) | Auth | Permission (UI + Laravel middleware) | L1/L2? |
|---------|------------------|-------------|------|----------------------------------|------|--------------------------------------|--------|
| Login | `LoginPage` | `platformAdminApi.login` | POST | `/login` | skipAuth | public + throttle | **No** |
| Logout | `PlatformAdminAuthProvider` | `logout` | POST | `/logout` | Bearer | staff | **No** |
| Session | auth provider | `me` | GET | `/me` | Bearer | staff | **No** |
| Inquiries list | `InquiriesPage` | `paginated` | GET | `/inquiries` | Bearer | `inquiries.view` | **Platform** (not L1) |
| Inquiry detail | `InquiryDetailPage` | `get` | GET | `/inquiries/{id}` | Bearer | `inquiries.view` | **Platform** |
| Inquiry export | `InquiriesPage.handleExport` | `fetch` (blob) | GET | `/inquiries/export` | Bearer | `inquiries.export` (button gated L25, L122–130) | **Platform only** (no legacy export) |
| Sandbox catalog | `BillingPage` `CatalogPanel` | `put` | PUT | `/billing/sandbox-catalog/grow-monthly` | Bearer | `billing.catalog.sandbox.write` (L49, L63) | **Platform** (not L2) |
| Live catalog | `CatalogPanel` | `put` | PUT | `/billing/live-catalog/grow-monthly` | Bearer | `billing.catalog.live.write` (L50, L64) | **Platform** |
| Subscriptions | `BillingPage` | `paginated` | GET | `/tenants/{id}/subscriptions` | Bearer | `subscriptions.view` / manage actions | **No** |
| Checkout sessions | `BillingPage` | `paginated` | GET | `/billing/checkout-sessions` | Bearer | `payment_transactions.view` | **No** |
| Webhooks | `BillingPage` | `paginated` / `post` | GET/POST | `/billing/webhook-events`, `…/replay` | Bearer | view / replay perms | **No** |
| Payments | `PaymentsPage` | `paginated` | GET | `/payment-transactions` | Bearer | `payment_transactions.view` | **No** |
| Staff | `StaffPage` | CRUD | various | `/staff` | Bearer | `staff.view` / `staff.manage` | **No** |
| Users / tenants / projects | respective pages | `platformAdminApi` | various | `/users`, `/tenants`, `/projects` | Bearer | view/manage perms | **No** (tenant APIs are **platform-<vm100-deploy-ssh-user>**, not customer self-service) |
| Audit | `AuditPage` | `paginated` | GET | `/audit-events` or `/audit-events/support` | Bearer | `audit.full` vs `audit.support_filtered` | **No** |
| Overview counts | `OverviewPage` | `paginated` | GET | `/users`, `/tenants` | Bearer | nav permissions | **No** |

**Error handling:** `platformAdminApi` maps non-OK JSON to `ApiError` with `message`, optional `fields`; pages use `ErrorState` + retry. Export uses same pattern on failed blob fetch (`InquiriesPage.tsx` L75–88).

**Response shape:** Platform paginated `{ data, meta }`; inquiry rows use `created_at` (platform), not L1 `createdAt`.

---

## 5. Legacy endpoint search results

Searches under `<vm100-deploy-ssh-user>/` (source + `.env.example`):

| Pattern | Matches |
|---------|---------|
| `ADMIN_TOKEN` | **0** |
| `VIVIDWORKS_ADMIN_TOKEN` | **0** |
| `/api/inquiries` (legacy <pve-ssh-user> path) | **0** |
| `Authorization: Bearer` | **Yes** — always with **session Sanctum token** (`platformAdminApi.ts`, `InquiriesPage.tsx` export) |
| `grow-monthly` | **Yes** — **platform-relative** paths in `BillingPage.tsx` L391–392 only |
| `platformAdminApi` | **Central client** — all feature HTTP |
| Hardcoded bearer secrets | **0** |
| Customer tenant API base | **0** — no `/api/v1/tenant` style clients |

---

## 6. Build artifact findings

| Check | Result |
|-------|--------|
| `<vm100-deploy-ssh-user>/dist` exists | **Yes** |
| Build time | **2026-12-16** (mtime on `index-Dfyu1FYe.js`) |
| `ADMIN_TOKEN` / `VIVIDWORKS_ADMIN_TOKEN` / `/api/inquiries` | **Not found** in `dist/` |
| `grow-monthly` in bundle | Present as **`/billing/sandbox-catalog/grow-monthly`** (platform-relative) |
| Platform base in bundle | `/api/platform/[REDACTED]` default |
| Session key in bundle | `gosme.platform.[REDACTED].session` |
| Embedded static credentials | **None detected** |

Artifacts were **not** rebuilt for this review.

---

## 7. MDR permission alignment

**Authority:** MDR v1.2 **§5** (cited via Phase K E7 §2.5 — MDR file not edited in E11).

| MDR permission (E7 §5.3) | Roles (MDR) | Admin SPA enforcement | Verified |
|--------------------------|-------------|----------------------|----------|
| `inquiries.view` | SUPER_ADMIN, ADMIN, SUPPORT | Nav + routes; `GET /inquiries` | **Yes** `[repo]` + tests |
| `inquiries.export` | SUPER_ADMIN, ADMIN | Export button only if `hasPermission(me, "inquiries.export")`; **SUPPORT** test hides button (`InquiriesPage.test.tsx`) | **Yes** |
| `billing.catalog.sandbox.write` | SUPER_ADMIN, BILLING_ADMIN | `CatalogPanel` sandbox only if `canSandbox` | **Yes** |
| `billing.catalog.live.write` | SUPER_ADMIN | Live panel only if `canLive` | **Yes** |
| SUPPORT audit | support-filtered | `auditEndpoint()` → `/audit-events/support` | **Yes** (`platformAdminPermissions.ts`, role matrix tests) |

**Frontend fixtures** (`rolePermissionFixtures.ts`) state they mirror Laravel `PlatformRole::permissions()` — SUPPORT lacks `inquiries.export`; BILLING_ADMIN lacks inquiries nav.

**Security boundaries**

| Boundary | Status |
|----------|--------|
| Platform API intended surface | **Confirmed** — single client, platform prefix |
| SUPPORT export prohibition | **UI + API** (`platform.permission:inquiries.export` on Laravel export route) |
| No legacy shared token in assets | **Confirmed** |
| Tenant/customer API misuse | **No evidence** in SPA |
| UI-only security | Nav guards are **UX**; README and comments state API 403 is authoritative |

**Gap:** E11 did **not** re-run Laravel PHPUnit or live API probes; alignment is **repository + dist** evidence.

---

## 8. Cross-reference to R-01–R-15 and E1–E10

| Reference | E11 conclusion |
|-----------|----------------|
| **Inventory** (`[REDACTED]/` SPA) | **Reconfirms NOT APPLICABLE** to `ADMIN_TOKEN` / legacy L1/L2 |
| **R-01 / R-02 / R-03** | PHPUnit legacy tests — **separate** from SPA; SPA not in CI workflows (E9) |
| **R-05 / R-07** | Marketing/Laravel legacy hosts — SPA does not target them |
| **R-11** | Deploy token injection — **irrelevant** to SPA build |
| **E7** | Platform vs legacy contract — SPA maps to **platform** column only |
| **E4 E4-19** | Aligns with this report |
| **E9** | Admin Vitest **not** in GitHub Actions — does not affect legacy consumer status |
| **E10** | No SPA deploy in scope |

**Classification summary**

| Label | Admin SPA |
|-------|-----------|
| NOT APPLICABLE to legacy L1/L2 + `ADMIN_TOKEN` | **Yes** |
| CONFIRMED PLATFORM API CONSUMER | **Yes** (inquiries, export, sandbox/live catalog, billing ops) |
| UNKNOWN | **Staging/prod deployed SPA** runtime (if not yet on `[REDACTED]` origin) — **docs only** per README; not a legacy-auth unknown |

Inventory row statuses **unchanged**; evidence strengthens existing **NOT APPLICABLE** note.

---

## 9. Outstanding verification gaps

| ID | Gap | Status |
|----|-----|--------|
| G-01 | Owner acknowledgement checkbox (gate prep **E11**) | **PENDING** |
| G-02 | Live deployed Admin SPA on production/staging origin (CORS, built `VITE_PLATFORM_ADMIN_API_URL`) | **NOT VERIFIED** (README: future deploy) |
| G-03 | Runtime proof that API rejects SUPPORT export (403) | **Not exercised** (no production API calls per boundary) |
| G-04 | `rolePermissionFixtures` drift vs Laravel `PlatformRole` | **Assumed mirrored**; no diff run in E11 |

---

## 10. Recommended E12 next step

Per K-Gate 1 register **E12 — Documentation-only consumers**:

1. Read-only pass on `README.md`, M3 runbooks, Termius templates (E4/E6) for L1/L2 curl examples and `ADMIN_TOKEN` mentions.
2. Classify **DOCUMENTATION ONLY** vs evidenced human use.
3. Deliverable: `GOSME-PHASE-K-DOCUMENTATION-LEGACY-OPERATOR-VERIFICATION-v1.0.md`.
4. Owner training / doc correction decisions (e.g. README pointing at wrong host) — acknowledgement only, no doc edits in E12 unless later authorized.

---

## 11. Verification limitations

- No source, test, or RBAC edits.
- No `npm run build` or deploy.
- No HTTP calls to staging/production APIs.
- MDR v1.2 and Phase J owner review report **unchanged**.
- No commit or push.
- Uncommitted work preserved.
- Redacted route segments in citations match repository redaction for platform <vm100-deploy-ssh-user> paths.

---

## 12. Operational integrity confirmation

Read-only inspection of `<vm100-deploy-ssh-user>/` source, tests, existing `dist/`, and Laravel route definitions. No secrets or live tokens accessed.