# GOSME Admin Control Center — Master Design Record (Phase B baseline)

| Field | Value |
|-------|--------|
| **Project** | GOSME (VividWorks SaaS) |
| **Document type** | Master design record (architecture & data model; Phase B foundation) |
| **Version** | **1.2** |
| **Date** | 16 December 2026 |
| **Status** | **Phases A–J verified in code and automated tests on agent VM 2026-12-16; Phase J **VERIFIED — APPROVED FOR OWNER REVIEW**; Phase K scope proposed (not authorized). Shared DB migrate, production bootstrap, `PLATFORM_ADMIN_ENABLED` on shared/staging/production, and deploy — not executed unless separately verified.** |
| **Repository** | `khairul-haizam/vividworks-site` |
| **Predecessor** | Phase A read-only audit (conversation / ops notes, December 2026) |

---

## 1. Executive summary

The GOSME Admin Control Center (ACC) introduces **platform-level operations** distinct from customer Studio usage. Architecture pillars (unchanged): **linked identity** (`users` + `platform_staff`), a **separate Admin SPA** on `<vm100-deploy-ssh-user>.vividworks.my` / `<vm100-deploy-ssh-user>-staging.vividworks.my`, and **read-only SUPPORT** (no impersonation).

Version **1.1** records owner decisions: **separate** user (`users.account_status`) and tenant (`tenants.status`) lifecycles, **filtered** SUPPORT audit access (server-enforced), **SUPER_ADMIN-only** PayPal Live / production pricing changes, **gateway-neutral** read-only payment transaction viewing for ADMIN/BILLING_ADMIN, and **full operational project permissions** for ADMIN. **Version 1.2** consolidates verified implementation status through **Phase J** and adds **Phase K** proposed scope (documentation only; not authorized for implementation).

Customer-facing capabilities remain: Laravel Sanctum auth, tenant-scoped APIs, M3 billing, and legacy **`ADMIN_TOKEN`** operator endpoints (**Phase K** retires these after owner approval; unchanged through Phase J).

### Implementation status (master record)

| Phase | Status |
|-------|--------|
| **A** | Complete (read-only audit) |
| **B** | Approved (this document) |
| **C** | Implemented in repository; **shared-database migrations not executed** by agents |
| **D** | Implemented and tested (`tests/Unit/Platform`, `tests/Feature/Platform` — green with clean env) |
| **E** | Implemented (`gosme:platform-bootstrap-super-<vm100-deploy-ssh-user>` CLI); **real bootstrap not executed** on shared DB |
| **F** | Implemented (platform <vm100-deploy-ssh-user> API v1) |
| **G** | Verified (customer/tenant/project APIs + suspension middleware) |
| **H** | Implemented (billing platform APIs) |
| **I** | Verified (Admin SPA); **not deployed** |
| **J** | **VERIFIED — APPROVED FOR OWNER REVIEW** (inquiries + dual-auth) |
| **K** | **NOT STARTED** — scope prepared for owner review (see §14) |

The §5 permission matrix remains the **owner-approved source of truth**; Phases D–J implement and enforce it in PHP (`PlatformRole`, `PlatformPermission`, `PlatformAuthorizer`, route middleware) and in the Admin SPA (navigation UX only; API 403 authoritative). Customer login, onboarding, and `PersonalTenantResolver` are unchanged.

**Super Admin bootstrap (Phase E):** designated identity **`vpsrush@gmail.com`** (link via `platform_staff` only). Bootstrap **not executed** on shared or production databases without separate owner authorization.

**Operational boundaries (unchanged unless owner verifies otherwise):** no agent-executed shared DB migrate, no `PLATFORM_ADMIN_ENABLED=true` on staging/production, no production deploy of Admin SPA, design-record updates do not imply commit/push.

---

## 2. Confirmed owner decisions

### Decision 1 — Identity architecture: LINKED

| Rule | Design implication |
|------|-------------------|
| Credentials live only on `users` | Staff authenticate with same email/password as any user record |
| Staff metadata on `platform_staff` | Role and staff lifecycle are not columns on `users` |
| No row ⇒ customer only | Customer APIs ignore `platform_staff` entirely |
| `tenant_memberships.role` ≠ platform power | No middleware may infer platform access from tenant membership |
| Staff creation only by Super Admin | Enforced in `PlatformStaffService`, not registration |
| No duplicate password store | Single `User` model for `Hash::check` on login |

### Decision 2 — Admin application: SEPARATE

| Environment | Admin SPA origin (future) |
|-------------|---------------------------|
| Production | `https://<vm100-deploy-ssh-user>.vividworks.my` |
| Staging | `https://<vm100-deploy-ssh-user>-staging.vividworks.my` |

| Rule | Design implication |
|------|-------------------|
| Separate deploy from Studio | New frontend package (see §7); not mounted under `/studio` |
| Dedicated API prefix | `/api/platform/<vm100-deploy-ssh-user>/*` |
| Reuse Laravel auth | Sanctum tokens on same `users` / `personal_access_tokens` |
| No Studio nav changes | `src/stitch/studio/Shell.tsx` unchanged |
| **This phase** | No DNS, Coolify, or domain configuration |

### Decision 3 — Support access: READ-ONLY

| Allowed | Forbidden |
|---------|-----------|
| Search/view customers, tenants, subscriptions, projects (support scope) | Impersonation |
| View **filtered** support-relevant audit records (see OQ-3) | Change customer profile fields |
| | Change subscription/payment state |
| | Staff/role mutations |
| | Tenant suspension or other <vm100-deploy-ssh-user>istrative mutations |

SUPPORT permissions are **read-only** at the API layer; mutating routes return **403** even if the UI is tampered with.

### Decision 4 — User suspension (OQ-1): SEPARATE

| Rule | Design implication |
|------|-------------------|
| Column | `users.account_status` |
| Values | `active`, `suspended` |
| Effect | Blocks authentication and **all** API access for that identity |
| Sessions/tokens | On suspend: revoke or reject all Sanctum tokens for that user; platform and customer tokens |
| Not a substitute | Tenant status must **not** replace user-level suspension |

### Decision 5 — Tenant status (OQ-2): SEPARATE

| Rule | Design implication |
|------|-------------------|
| Column | `tenants.status` (existing) |
| Values | `active`, `suspended`, `closed` |
| Effect | Freezes **that workspace** and its product operations |
| Independence | Must **not** auto-suspend the user’s global account |
| Multi-tenant future | Tenant A suspended: the user may still access another eligible tenant if `account_status = active`. |

**Clarification:** User suspension blocks **all** access across tenants. Tenant suspension affects **only** that tenant’s workspace.

Enforcement: customer routes use **`RejectSuspendedUser`** (user) and **`EnsureTenantOperational`** (tenant after `PersonalTenantResolver`). Platform <vm100-deploy-ssh-user> routes still require active user account.

### Decision 6 — SUPPORT audit visibility (OQ-3): FILTERED

| Rule | Design implication |
|------|-------------------|
| SUPPORT audit API | **Filtered** query only — not full `platform_audit_events` |
| Examples | `inquiry.viewed`, `inquiry.exported`, approved customer support activity, relevant tenant/project support events |
| Enforcement | **Server-side** repository or policy; UI hiding alone is insufficient |
| Full audit | SUPER_ADMIN and ADMIN only |

### Decision 7 — PayPal Live / production pricing (OQ-4): OWNER ONLY

| Rule | Design implication |
|------|-------------------|
| SUPER_ADMIN only may modify | PayPal Live catalog, production pricing, live billing configuration |
| BILLING_ADMIN | Sandbox/test catalog and subscription ops per matrix; **no** Live catalog / production price writes |
| ADMIN | **No** live billing configuration changes |

**Payment transaction visibility (separate owner decision):**

| Rule | Design implication |
|------|-------------------|
| ADMIN | May **view** payment transaction records (including PayPal Live) — **read-only** |
| ADMIN must not | Modify transactions, refunds, cancel/reverse payments, replay webhooks/ops, change gateway config or production prices |
| Design | Gateway-neutral **`payment_transactions.view`** permission; extensible to Stripe, HitPay, etc. |

### Decision 8 — ADMIN project permissions (OQ-10): FULL

| Rule | Design implication |
|------|-------------------|
| ADMIN authorized | View, create (when platform ops require), update metadata/settings, delete projects for platform operations |
| Not authorized | Impersonation, credential access |
| BILLING_ADMIN / SUPPORT | Project **read** only; no project mutations |
| SUPER_ADMIN | Full authority |

### Decision 9 — Super Admin bootstrap identity

| Field | Value |
|-------|--------|
| Designated email | `vpsrush@gmail.com` (normalized per `User::normalizeEmail`) |
| User record | **Existing** `users` row — retain all tenant memberships, projects, billing, relationships |
| Prohibited in bootstrap | Delete user, duplicate user, password reset/replace |
| Future link | `platform_staff`: `platform_role = SUPER_ADMIN`, `status = active` |
| Command example | `--email=vpsrush@gmail.com` |
| Safety | Fail if user missing, ineligible, or another active platform superuser exists (**no `--force` option** — see §9.3) |

### Decision record summary (OQ resolution)

| ID | Decision | Status |
|----|----------|--------|
| OQ-1 | User suspension: **SEPARATE** (`users.account_status`) | **Resolved** |
| OQ-2 | Tenant status: **SEPARATE** (`tenants.status` vocabulary) | **Resolved** |
| OQ-3 | SUPPORT audit: **FILTERED** (server-enforced) | **Resolved** |
| OQ-4 | Live catalog / production pricing: **OWNER ONLY** (SUPER_ADMIN); ADMIN transaction view read-only | **Resolved** |
| OQ-10 | ADMIN projects: **FULL** operational | **Resolved** |

---

## 3. Proposed database schema

### 3.1 Enum / vocabulary (application-level)

Store as `varchar` with PHP enum validation (no DB enum type required on PostgreSQL unless owner prefers).

**`platform_role`** (on `platform_staff` only):

- `SUPER_ADMIN`
- `ADMIN`
- `BILLING_ADMIN`
- `SUPPORT`

**`platform_staff.status`**:

- `active` — may authenticate to Admin SPA and call platform <vm100-deploy-ssh-user> APIs
- `inactive` — record retained; cannot authenticate; revoke `platform-<vm100-deploy-ssh-user>:*` tokens

**`users.account_status`** (owner decision OQ-1):

- `active` (default)
- `suspended`

**`tenants.status`** (owner decision OQ-2):

- `active` (default)
- `suspended`
- `closed`

**`platform_audit_events.action`** (namespaced string, examples):

- `platform_staff.created`, `platform_staff.role_changed`, `platform_staff.deactivated`, `platform_staff.reactivated`
- `customer.user.suspended`, `customer.user.unsuspended`, `customer.user.updated`
- `tenant.status_changed`
- `support.tenant.viewed`, `support.project.viewed`, `support.customer.viewed`
- `billing.catalog_updated`, `billing.subscription_adjusted`, `billing.live_catalog_updated`
- `inquiry.viewed`, `inquiry.exported`
- `payment_transaction.viewed` (audit of staff viewing sensitive payment data — optional)
- `system.health_viewed`

**SUPPORT-visible actions (filter allowlist — illustrative):** `inquiry.*`, `support.*`, and other keys approved in `PlatformAuditFilter::supportAllowlist()` — maintained in code, not open-ended.

### 3.2 Table `platform_staff`

Linked 1:1 to `users` (at most one staff record per user).

| Column | Type | Nullable | Notes |
|--------|------|----------|--------|
| `id` | `uuid` | NO | PK |
| `user_id` | `uuid` | NO | FK → `users.id`, **ON DELETE RESTRICT** |
| `platform_role` | `varchar(32)` | NO | One of four roles |
| `status` | `varchar(16)` | NO | Default `active` |
| `created_by_user_id` | `uuid` | YES | FK → `users.id`, null only for CLI bootstrap row |
| `deactivated_at` | `timestamptz` | YES | Set when `status` → `inactive` |
| `deactivated_by_user_id` | `uuid` | YES | FK → `users.id` |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Constraints & indexes:**

- `UNIQUE (user_id)`
- `INDEX (platform_role)` WHERE `status = 'active'`
- `INDEX (status)`

**Invariants (application):**

- At least one active `SUPER_ADMIN` at all times **after** the initial Super Admin bootstrap has completed successfully. The bootstrap CLI is the **explicit controlled exception** that may create the **first** `SUPER_ADMIN` when none exists. This exception does **not** relax the invariant for subsequent staff deactivation, role changes, or other operations.
- Only `SUPER_ADMIN` may insert/update roles (except bootstrap CLI)
- Deactivation is soft; does not delete `users`

### 3.3 Table `platform_audit_events`

Append-only <vm100-deploy-ssh-user>istrative audit log at the **application layer** (Phase C).

**Phase C implementation note:** `PlatformAuditEvent` blocks Eloquent `update` and `delete` via model events. This is **not** a database-level guarantee: query-builder `update()` / `delete()`, `DB::table()`, or direct SQL bypass model events. Phase D+ audit writes must use the approved logger/repository; do not mutate `platform_audit_events` through the query builder.

| Column | Type | Nullable | Notes |
|--------|------|----------|--------|
| `id` | `uuid` | NO | PK |
| `actor_user_id` | `uuid` | NO | FK → `users.id` |
| `action` | `varchar(128)` | NO | Stable action key |
| `target_type` | `varchar(64)` | YES | E.g. `platform_staff`, `user`, `tenant`, `project`, `payment_transaction` |
| `target_id` | `uuid` | YES | Target entity id when applicable |
| `metadata` | `jsonb` | NO | Default `{}`; no secrets |
| `request_id` | `varchar(64)` | YES | |
| `ip_address` | `varchar(45)` | YES | |
| `user_agent` | `text` | YES | |
| `created_at` | `timestamptz` | NO | Immutable |

**Indexes:** `(created_at DESC)`, `(actor_user_id, created_at DESC)`, `(target_type, target_id, created_at DESC)`, `(action, created_at DESC)`.

**Retention:** policy TBD (OQ-9).

### 3.4 User and tenant lifecycle (owner-confirmed)

**Current codebase (pre-migrate):**

- `users`: `account_status` added by Phase C migration `2026_12_16_120000_add_account_status_to_users_table.php` (not applied until owner runs migrate)
- `tenants.status`: exists, default `active`; **enforced in repository code (Phase G)** via `EnsureTenantOperational` on **customer workspace** routes after `PersonalTenantResolver` (product operations such as billing, projects, and generations). Middleware enforcement does **not** imply Phase C/G migrations have been applied on shared, staging, or production databases unless separately verified.

**Distinction (mandatory in implementation):**

| Dimension | User (`account_status`) | Tenant (`status`) |
|-----------|-------------------------|-------------------|
| What it controls | **Identity** — login and tokens | **Workspace** — product operations for one org |
| `suspended` effect | No auth/API for that user | No product mutations/publish/billing checkout for that tenant |
| Cross-effect | User suspend blocks all tenants for that user | Tenant suspend does **not** set `users.account_status` |
| Multi-tenant | N/A | User may still use **other** active tenants if account is `active` |

**Implementation hooks:**

1. **`RejectSuspendedUser`** — customer and platform routes after `auth:sanctum`; reject if `account_status = suspended`; revoke tokens on suspend action.
2. **`EnsureTenantOperational`** — after `PersonalTenantResolver::requireForUser` on customer routes; reject product actions if tenant is `suspended` or `closed` (policy per action for `closed`).
3. Platform **mutations** on tenants (ADMIN) set `tenants.status` only; never infer user suspension.

**Phase placement:** `users.account_status` ships in Phase C migration with default `active`; tenant enforcement in Phase G with platform + customer middleware.

### 3.5 Laravel migration sketch (reference only — not executed until authorized)

```php
// Illustrative — do not run until implementation authorized.

Schema::table('users', function (Blueprint $table) {
    if (! Schema::hasColumn('users', 'account_status')) {
        $table->string('account_status', 16)->default('active');
        $table->index('account_status');
    }
});

Schema::create('platform_staff', function (Blueprint $table) {
    $table->uuid('id')->primary();
    $table->foreignUuid('user_id')->constrained('users')->restrictOnDelete();
    $table->string('platform_role', 32);
    $table->string('status', 16)->default('active');
    $table->foreignUuid('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
    $table->timestampTz('deactivated_at')->nullable();
    $table->foreignUuid('deactivated_by_user_id')->nullable()->constrained('users')->nullOnDelete();
    $table->timestampsTz();
    $table->unique('user_id');
    $table->index(['platform_role', 'status']);
});

Schema::create('platform_audit_events', function (Blueprint $table) {
  // ... as §3.3
});
```

---

## 4. Entity relationship diagram

```mermaid
erDiagram
    users ||--o| platform_staff : "has optional staff profile"
    users ||--o{ personal_access_tokens : "Sanctum"
    users ||--o{ tenant_memberships : "customer org"
    tenants ||--o{ tenant_memberships : "members"
    tenants ||--o{ subscriptions : "entitlement"
    tenants ||--o{ projects : "sites"
    users ||--o{ platform_audit_events : "actor"
    users ||--o{ platform_staff : "created_by"
    users ||--o{ billing_recurring_consents : "customer billing"

    users {
        uuid id PK
        string email UK
        string password
        string account_status
        timestamptz email_verified_at
    }

    platform_staff {
        uuid id PK
        uuid user_id FK UK
        string platform_role
        string status
        uuid created_by_user_id FK
        timestamptz deactivated_at
    }

    platform_audit_events {
        uuid id PK
        uuid actor_user_id FK
        string action
        string target_type
        uuid target_id
        jsonb metadata
        timestamptz created_at
    }

    tenant_memberships {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string role
    }

    tenants {
        uuid id PK
        string slug UK
        string status
    }

    subscriptions {
        uuid id PK
        uuid tenant_id FK
        string plan_code
        string status
    }
```

**Boundary:** `tenant_memberships.role` does **not** grant platform access. Authorization for `/api/platform/<vm100-deploy-ssh-user>/*` flows only through `platform_staff`.

---

## 5. Role and permission matrix

Legend: **R** = read, **W** = create/update/delete, **—** = no access.

**Note:** This matrix is the **owner-approved source of truth** for platform capabilities and role assignments (v1.1). **Phases D–J** implement the role→permission mapping in code and enforce it on `/api/platform/<vm100-deploy-ssh-user>/*` routes; the Admin UI reflects permissions for navigation only. Matrix rows below are unchanged unless a later owner revision amends §5.

### 5.1 Summary matrix (owner v1.1)

| Capability | SUPER_ADMIN | ADMIN | BILLING_ADMIN | SUPPORT |
|------------|:-----------:|:-----:|:-------------:|:-------:|
| Staff management | Full (RW) | Read | — | — |
| Customer user operations | Full | Operational (RW per rows below) | Read | Read |
| Tenant operations | Full | Operational (RW status, etc.) | Read | Read |
| Project operations | Full | **Full** (RW + create/delete) | Read | Read |
| Subscription viewing | Yes | Yes | Yes | Yes |
| Payment transaction viewing (`payment_transactions.view`) | Yes | Yes (read-only) | Yes (read-only) | No (default) |
| Payment transaction mutation (refund, reverse, replay) | Owner-authorized ops | **No** | **No** (default) | **No** |
| Sandbox catalog management | Yes | No | Yes | No |
| PayPal Live catalog / production pricing | **Yes only** | No | No | No |
| Filtered support audit | Yes | Yes | No | **Yes** |
| Full platform audit | Yes | Yes | No | No |

### 5.2 Detailed matrix

| Capability | SUPER_ADMIN | ADMIN | BILLING_ADMIN | SUPPORT |
|------------|:-----------:|:-----:|:-------------:|:-------:|
| **Staff management** | | | | |
| List staff | R | R | — | — |
| Create staff / link user | W | — | — | — |
| Change staff role | W | — | — | — |
| Deactivate/reactivate staff | W | — | — | — |
| **Customer users** | | | | |
| Search / view profile | R | R | R | R |
| Suspend / unsuspend (`account_status`) | W | W | — | — |
| Edit customer fields | W | W | — | — |
| Force email verify / reset flows | W | W | — | — |
| **Tenants** | | | | |
| Search / view tenant | R | R | R | R |
| View memberships | R | R | R | R |
| Change `tenants.status` | W | W | — | — |
| **Projects** | | | | |
| View projects / generations summary | R | R | R | R |
| Create project (platform ops) | W | W | — | — |
| Update project metadata / settings | W | W | — | — |
| Delete project | W | W | — | — |
| **Subscriptions** | | | | |
| View subscriptions / checkout sessions | R | R | R | R |
| Adjust subscription / comp / cancel | W | — | W | — |
| **Payment transactions (gateway-neutral)** | | | | |
| List/view transactions (`payment_transactions.view`) | R | R | R | — |
| Refund / cancel / reverse / replay | W* | — | — | — |
| **Billing catalog & live config** | | | | |
| View catalog prices | R | R | R | — |
| Upsert **sandbox/test** catalog | W | — | W | — |
| PayPal Live catalog / production pricing / live billing config | W | — | — | — |
| View billing webhook events | R | R | R | — |
| Replay webhooks | W | — | — | — |
| **Inquiries** | | | | |
| List / view / export | R/W | R/W | — | R |
| **Audit log** | | | | |
| Full `platform_audit_events` | R | R | — | — |
| Filtered support audit | R | R | — | R |
| **System health** | | | | |
| View health / dependency status | R | R | — | R |

\* SUPER_ADMIN only for payment mutations and webhook replay unless a future owner decision delegates specific ops.

### 5.3 `PlatformPermission` cases (Phase D code)

Implemented as string-backed enum in `laravel/app/Support/Platform/` (assignments per table):

| Permission | Typical roles |
|------------|----------------|
| `staff.manage` | SUPER_ADMIN |
| `staff.view` | SUPER_ADMIN, ADMIN |
| `users.view` | SUPER_ADMIN, ADMIN, BILLING_ADMIN, SUPPORT |
| `users.manage` | SUPER_ADMIN, ADMIN |
| `tenants.view` | all staff |
| `tenants.manage` | SUPER_ADMIN, ADMIN |
| `projects.view` | all staff |
| `projects.manage` | SUPER_ADMIN, ADMIN |
| `subscriptions.view` | all staff |
| `subscriptions.manage` | SUPER_ADMIN, BILLING_ADMIN |
| `payment_transactions.view` | SUPER_ADMIN, ADMIN, BILLING_ADMIN |
| `payment_transactions.mutate` | SUPER_ADMIN |
| `billing.catalog.sandbox.write` | SUPER_ADMIN, BILLING_ADMIN |
| `billing.catalog.live.write` | SUPER_ADMIN |
| `billing.webhooks.view` | SUPER_ADMIN, ADMIN, BILLING_ADMIN |
| `billing.webhooks.replay` | SUPER_ADMIN |
| `inquiries.view` | SUPER_ADMIN, ADMIN, SUPPORT |
| `inquiries.export` | SUPER_ADMIN, ADMIN |
| `audit.full` | SUPER_ADMIN, ADMIN |
| `audit.support_filtered` | SUPER_ADMIN, ADMIN, SUPPORT |
| `system.health.view` | SUPER_ADMIN, ADMIN, SUPPORT |

### 5.4 Enforcement rules

1. **SUPER_ADMIN** — only role with `staff.manage`, `billing.catalog.live.write`, `payment_transactions.mutate`, `billing.webhooks.replay`.
2. **ADMIN** — full `projects.manage` and `tenants.manage`; **no** staff writes, **no** live billing config, **no** payment mutations; **may** `payment_transactions.view` only.
3. **BILLING_ADMIN** — sandbox catalog + subscription manage; view payment transactions; **no** live catalog, **no** project/tenant/staff mutations.
4. **SUPPORT** — read-only APIs only; audit via **`audit.support_filtered`** repository; no POST/PATCH/DELETE except safe exports if explicitly read-classified.
5. **Tenant `owner`** — customer API only; never platform permissions.

---

## 6. Authentication and authorization flow

### 6.1 Current customer flow (unchanged)

```
POST /api/login → User + password → Sanctum token
→ RejectSuspendedUser (when account_status exists)
→ Customer routes: auth:sanctum [→ verified] → PersonalTenantResolver → EnsureTenantOperational
```

### 6.2 Proposed platform staff login

**Recommended: dedicated endpoint**

```
POST /api/platform/<vm100-deploy-ssh-user>/login
  → Validate credentials (same User table)
  → Require: users.account_status = active
  → Require: platform_staff.status = active
  → Issue Sanctum token: name platform-<vm100-deploy-ssh-user>:{device}
  → Response: token, platform_role, staff_id
```

Generic `POST /api/login` remains unchanged and does **not** advertise staff capability.

**Email verification:** platform login **403** if `email_verified_at` is null.

### 6.3 Token handling

| Concern | Approach |
|---------|----------|
| Storage | Same `personal_access_tokens` table |
| Prefix | `platform-<vm100-deploy-ssh-user>:{device}` |
| User suspended | Revoke **all** tokens for user id (customer + platform) |
| Staff deactivated | Revoke tokens where name `LIKE 'platform-<vm100-deploy-ssh-user>:%'` |
| Authorization | Re-load `platform_staff` + `PlatformPermission` on every request; abilities column optional supplement only |

### 6.4 Middleware stack (platform routes)

1. `auth:sanctum`
2. `RejectSuspendedUser`
3. `EnsurePlatformStaff`
4. `EnsurePlatformPermission:...` or `EnsurePlatformRole:...`
5. `throttle:platform-<vm100-deploy-ssh-user>`

**SUPPORT audit routes:** use `GET /audit-events/support` or same path with internal `PlatformAuditQuery::forRole()` — **never** run unfiltered query for SUPPORT.

### 6.5 CORS (future)

Allow origins: `https://<vm100-deploy-ssh-user>-staging.vividworks.my`, `https://<vm100-deploy-ssh-user>.vividworks.my`.

### 6.6 Admin SPA guard (`RequirePlatformStaff`)

Separate `sessionStorage` key from Studio; `GET /api/platform/<vm100-deploy-ssh-user>/me`; role-based nav; API authoritative.

### 6.7 Dual-hat users

`vpsrush@gmail.com` may retain customer tenant data **and** `platform_staff` after bootstrap. Admin SPA and Studio use separate sessions. No impersonation.

---

## 7. Admin SPA architecture

### 7.1 Repository layout (proposal)

```
<vm100-deploy-ssh-user>/                          # Vite + React (separate from Studio bundle)
  src/
    routes/
    sections/
    lib/platformAdminApi.ts
    auth/RequirePlatformStaff.tsx
```

**Deploy:** separate Coolify app — not in scope until authorized.

### 7.2 Navigation & role visibility

| Section | Route | SUPER_ADMIN | ADMIN | BILLING_ADMIN | SUPPORT |
|---------|-------|:-----------:|:-----:|:-------------:|:-------:|
| Overview | `/` | ✓ | ✓ | ✓ | ✓ |
| Staff & Access | `/staff` | ✓ | view | — | — |
| Users | `/users` | ✓ | ✓ | view | ✓ |
| Tenants | `/tenants` | ✓ | ✓ | view | ✓ |
| Projects | `/projects` | ✓ | ✓ | view | ✓ |
| Billing & Subscriptions | `/billing` | ✓ | view | ✓ | view |
| Payment transactions | `/payments` | ✓ | ✓ (read-only) | ✓ (read-only) | — |
| Inquiries | `/inquiries` | ✓ | ✓ | — | ✓ |
| Activity Log | `/audit` | ✓ full | ✓ full | — | ✓ **filtered only** |
| System Health | `/health` | ✓ | ✓ | — | ✓ |

Live catalog / production pricing UI: **SUPER_ADMIN only** (section under Billing or guarded route).

### 7.3 UX principles

- Destructive actions: confirmation + audit `metadata.reason`
- Payment views: read-only for ADMIN/BILLING_ADMIN; no refund/replay buttons for those roles
- SUPPORT Activity Log: label clearly as “Support activity” (filtered dataset)

---

## 8. API endpoint proposal

Prefix: **`/api/platform/<vm100-deploy-ssh-user>`**. Design only — no routes implemented in Phase B.

### 8.1 Auth & session

| Method | Path | Roles |
|--------|------|-------|
| POST | `/login` | public |
| POST | `/logout` | staff |
| GET | `/me` | staff |

### 8.2 Staff

| Method | Path | Roles |
|--------|------|-------|
| GET | `/staff` | SUPER_ADMIN, ADMIN |
| POST | `/staff` | SUPER_ADMIN |
| PATCH | `/staff/{staffId}` | SUPER_ADMIN |
| POST | `/staff/{staffId}/deactivate` | SUPER_ADMIN |
| POST | `/staff/{staffId}/reactivate` | SUPER_ADMIN |

### 8.3 Customers

| Method | Path | Roles |
|--------|------|-------|
| GET | `/users` | SUPER_ADMIN, ADMIN, BILLING_ADMIN, SUPPORT |
| GET | `/users/{userId}` | SUPER_ADMIN, ADMIN, BILLING_ADMIN, SUPPORT |
| PATCH | `/users/{userId}` | SUPER_ADMIN, ADMIN |
| POST | `/users/{userId}/suspend` | SUPER_ADMIN, ADMIN |
| POST | `/users/{userId}/unsuspend` | SUPER_ADMIN, ADMIN |

Suspend sets `account_status = suspended` and revokes tokens.

### 8.4 Tenants & projects

| Method | Path | Roles |
|--------|------|-------|
| GET | `/tenants` | all staff |
| GET | `/tenants/{tenantId}` | all staff |
| GET | `/tenants/{tenantId}/memberships` | all staff |
| PATCH | `/tenants/{tenantId}` | SUPER_ADMIN, ADMIN (`status`, name per policy) |
| GET | `/tenants/{tenantId}/projects` | all staff |
| GET | `/projects/{projectId}` | all staff |
| POST | `/tenants/{tenantId}/projects` | SUPER_ADMIN, ADMIN |
| PATCH | `/projects/{projectId}` | SUPER_ADMIN, ADMIN |
| DELETE | `/projects/{projectId}` | SUPER_ADMIN, ADMIN |

Does **not** grant credential access or impersonation.

### 8.5 Billing & subscriptions (M3)

| Method | Path | Roles |
|--------|------|-------|
| GET | `/tenants/{tenantId}/subscriptions` | SUPER_ADMIN, ADMIN, BILLING_ADMIN, SUPPORT |
| GET | `/billing/checkout-sessions` | SUPER_ADMIN, ADMIN, BILLING_ADMIN |
| GET | `/billing/webhook-events` | SUPER_ADMIN, ADMIN, BILLING_ADMIN |
| PUT | `/billing/sandbox-catalog/grow-monthly` | BILLING_ADMIN, SUPER_ADMIN |
| PUT | `/billing/live-catalog/*` | **SUPER_ADMIN only** |
| POST | `/tenants/{tenantId}/subscriptions/adjust` | BILLING_ADMIN, SUPER_ADMIN |
| POST | `/billing/webhook-events/{id}/replay` | **SUPER_ADMIN only** |

No refund/cancel/replay endpoints for ADMIN.

### 8.6 Payment transactions (gateway-neutral)

| Method | Path | Roles |
|--------|------|-------|
| GET | `/payment-transactions` | SUPER_ADMIN, ADMIN, BILLING_ADMIN |

**Query filters (server-side):** `gateway` (e.g. `paypal`, `stripe`, `hitpay`), `status`, `from`, `to`, `tenant_id`, `reference` (provider transaction / subscription id).

**Response:** normalized DTO across providers (amount, currency, status, gateway, tenant_id, timestamps, external_reference) — backed initially by M3 PayPal tables + webhook/checkout session data; extendable without new roles.

**No** POST/PATCH/DELETE on this resource for ADMIN or BILLING_ADMIN.

### 8.7 Inquiries

| Method | Path | Roles |
|--------|------|-------|
| GET | `/inquiries` | SUPER_ADMIN, ADMIN, SUPPORT |

### 8.8 Audit & health

| Method | Path | Roles |
|--------|------|-------|
| GET | `/audit-events` | SUPER_ADMIN, ADMIN — **full** query |
| GET | `/audit-events/support` | SUPPORT (and SUPER_ADMIN/ADMIN if desired) — **filtered allowlist only** |
| GET | `/health` | SUPER_ADMIN, ADMIN, SUPPORT |

Filtering implemented in `PlatformAuditRepository::listForStaff(PlatformStaff $staff)` — SUPPORT path **must not** accept arbitrary `action` filter that bypasses allowlist.

### 8.9 Code layout

```
laravel/app/Http/Controllers/Platform/Admin/
laravel/routes/platform-<vm100-deploy-ssh-user>.php
```

---

## 9. Super Admin bootstrap procedure

**Goal:** Link designated owner user to first `SUPER_ADMIN` without public registration.

### 9.1 Designated identity

| Item | Value |
|------|--------|
| Email | `vpsrush@gmail.com` |
| User row | Must already exist; **do not** create, delete, or change password |
| Preserve | Tenant memberships, projects, billing, all relationships |
| Creates | `platform_staff` row only |

### 9.2 Preconditions

1. Migrations applied (`platform_staff`, `platform_audit_events`, `users.account_status`).
2. User `vpsrush@gmail.com` exists with verified email.
3. Operator shell access for authorized maintenance window.

### 9.3 Command (specified — Phase E; not run in doc tasks)

```bash
php artisan gosme:platform-bootstrap-super-<vm100-deploy-ssh-user> \
  --email=vpsrush@gmail.com \
  --dry-run
```

**Behavior:**

1. `--dry-run`: print intended actions; no writes.
2. Resolve user by normalized email; **fail** if not found.
3. **Fail** if user already has `platform_staff`.
4. **Fail** if another active `SUPER_ADMIN` exists. The command implements **no `--force` option**; bootstrap must abort when an active `SUPER_ADMIN` is already present (matches `PlatformBootstrapSuperAdmin` validation).
5. **Fail** if `account_status` would block staff (must be `active`).
6. Insert `platform_staff`: `SUPER_ADMIN`, `active`, `created_by_user_id = null`.
7. Audit: `platform_staff.created` with `metadata.bootstrap = true`.
8. Do not print or alter passwords.

### 9.4 Post-bootstrap

- Login via `POST /api/platform/<vm100-deploy-ssh-user>/login`.
- Provision additional staff via UI.
- Retire `ADMIN_TOKEN` only per §10.3 after migration.

---

## 10. Migration and rollback plan

(Unchanged strategy: feature flag, gradual `ADMIN_TOKEN` coexistence — do not remove token until owner authorizes Phase K.)

| Stage | `ADMIN_TOKEN` | Staff JWT |
|-------|---------------|-----------|
| Now | inquiries, sandbox catalog | — |
| Transition | token **or** staff permission | parallel |
| Target | disabled | staff only |

---

## 11. Existing system compatibility

| Component | Interaction |
|-----------|-------------|
| `users` | Add `account_status`; same row for staff |
| `personal_access_tokens` | `platform-<vm100-deploy-ssh-user>:` prefix; revoke all on user suspend |
| `tenant_memberships` | Unchanged; not used for platform auth |
| `PersonalTenantResolver` | Customer routes only; tenant suspend independent of user suspend |
| `tenants.status` | Enforce on customer product routes; ADMIN may set via platform API |
| `ProjectAuthorizer` | Customer routes; platform uses `projects.manage` with audit |
| M3 `billing_*` | Platform read/write per matrix; live catalog SUPER_ADMIN only |
| `InquiryController` + `BillingSandboxCatalogController` | Keep `ADMIN_TOKEN` until Phase K; mirror under platform <vm100-deploy-ssh-user> |
| Studio SPA | No <vm100-deploy-ssh-user> nav |
| `generation_audit_events` | Separate from `platform_audit_events` |

**Linked identity + separate lifecycles:** no conflict with owner decisions if middleware boundaries are kept strict.

---

## 12. Implementation phases and dependencies

| Phase | Deliverables | Depends on |
|-------|--------------|------------|
| **B** | This document v1.1 | A |
| **C** | Migrations incl. `account_status`, models | B sign-off |
| **D** | `PlatformPermission`, middleware, audit filter for SUPPORT | C |
| **E** | Bootstrap CLI (`vpsrush@gmail.com` in runbook) | D |
| **F–I** | APIs, SPA per prior plan + payment-transactions read, project CRUD | D, E |
| **J** | Platform inquiries + dual-auth coexistence (legacy `ADMIN_TOKEN` + platform Sanctum paths). **Complete — verified** (see appendix) | F, I |
| **K** | Hardening + `ADMIN_TOKEN` retirement. **Proposed scope only** (§14); **not authorized** for implementation | J + owner authorization |

**Next step:**

- **Phases C–J** — implemented and verified in repository (see appendix); **shared DB migrate / production bootstrap / deploy** remain owner-gated.
- **Phase K** — **proposed scope only** (§14); **not authorized** for implementation.
- **Next gate (post–Phase J):** owner review of Phases C–J; separate authorization for migrate, flag enablement, bootstrap execution, deploy, and **Phase K** start.

---

## 13. Open questions

### 13.1 Resolved (owner decisions recorded in §2)

| ID | Decision |
|----|----------|
| **OQ-1** | **SEPARATE** — `users.account_status`: `active` \| `suspended` |
| **OQ-2** | **SEPARATE** — `tenants.status`: `active` \| `suspended` \| `closed` |
| **OQ-3** | **FILTERED** — SUPPORT audit server-side allowlist |
| **OQ-4** | **OWNER ONLY** — SUPER_ADMIN for Live catalog/production pricing; ADMIN read-only `payment_transactions.view` |
| **OQ-10** | **FULL** — ADMIN `projects.manage` |

### 13.2 Unresolved (do not assume)

| ID | Topic |
|----|-------|
| **OQ-5** | Email domain allowlist for new staff |
| **OQ-6** | Staff 2FA requirement |
| **OQ-7** | `platform_staff` hard delete vs soft-only (design still recommends soft-only) |
| **OQ-8** | Monorepo `<vm100-deploy-ssh-user>/` vs separate repo (design still recommends monorepo) |
| **OQ-9** | Audit retention / PII in `metadata` exports |


---

## 14. Phase K — Hardening & ADMIN_TOKEN retirement

| Field | Value |
|-------|--------|
| **Status** | **PROPOSED SCOPE — NOT AUTHORIZED FOR IMPLEMENTATION** |
| **Depends on** | Owner approval; Phases A–J verified in repository |
| **Out of scope until authorized** | Removing or disabling `ADMIN_TOKEN`, production flag enablement, consumer migration execution |

Phase K is **hardening, governance, and controlled retirement** of legacy `ADMIN_TOKEN` access. This section records proposed workstreams and gates for **owner review only**. No Phase K implementation is authorized by v1.2 of this document.

### K1 — Security and access review

- Review platform route middleware and role-permission enforcement end-to-end.
- Validate SUPER_ADMIN, ADMIN, BILLING_ADMIN, and SUPPORT behavior against §5 matrix (including negative tests).
- Review account suspension (`users.account_status`), tenant suspension (`tenants.status`), Sanctum token lifecycle, and platform staff deactivation.
- Review audit event coverage and SUPPORT filtered audit boundaries.
- Confirm customer routes remain isolated from platform permissions (`tenant_memberships.role` must not grant platform power).
- Document findings and remediation recommendations (no silent policy decisions).

### K2 — Staff authentication hardening

- Review staff login, Sanctum platform token naming/lifecycle, logout, and concurrent sessions.
- Evaluate **OQ-6** (staff 2FA requirement) — do not implement without owner decision.
- Evaluate **OQ-5** (staff email/domain allowlist) — do not implement without owner decision.
- Review session/tab scope for Admin SPA (`sessionStorage`), token expiry, and staff deactivation effects on existing tokens.
- Document approved vs deferred policies explicitly.

### K3 — ADMIN_TOKEN migration and retirement

- Inventory **every** remaining `ADMIN_TOKEN` endpoint and consumer (minimum: `GET /api/inquiries`, sandbox catalog `PUT /api/billing/sandbox-catalog/grow-monthly`, and any ops scripts).
- Identify internal scripts, integrations, and operational callers still sending `Authorization: Bearer {ADMIN_TOKEN}`.
- Map each legacy operation to its `/api/platform/<vm100-deploy-ssh-user>/*` replacement with permission notes.
- Verify functional and authorization parity before switching each consumer.
- Define a **controlled coexistence period** (legacy + platform both available).
- Define **rollback procedure** (re-enable legacy consumer + token path if migration fails).
- Disable legacy token paths only after **K-Gate 3** owner approval.
- Remove obsolete configuration (`ADMIN_TOKEN` env, `services.<vm100-deploy-ssh-user>.token`) only after confirming **no remaining legitimate consumer**.

**Phase J dual-auth:** coexistence is **implemented in repository code** (legacy `ADMIN_TOKEN` routes and platform inquiry routes both present). This does **not** mean the platform has been enabled on shared, staging, or production environments, or that the Admin SPA or API has been deployed. **`ADMIN_TOKEN` is not removed** (retirement is Phase K, owner-gated).

### K4 — Audit and data governance

- Define audit retention policy (**OQ-9**).
- Review PII and sensitive values in `platform_audit_events.metadata` and inquiry CSV exports.
- Define redaction rules, export handling, and support for data-subject requests if applicable.
- Decide staff record deletion policy (**OQ-7**); current design recommendation remains **soft deactivation** with preserved audit accountability.
- Preserve append-only audit integrity; no query-builder mutation of audit rows.

### K5 — Final verification and closure

- Run backend Platform suite and customer regression suites on release candidate.
- Run Admin SPA typecheck, Vitest, and production build.
- Run browser smoke for **all four roles** when an isolated test environment with valid credentials is available.
- Verify legacy endpoints during coexistence; verify platform routes without `ADMIN_TOKEN` after consumer migration.
- Exercise rollback procedure in staging (owner-gated).
- Publish final Phase K report and owner acceptance checklist.

### Phase K gates

| Gate | Requirement |
|------|-------------|
| **K-Gate 0 — Owner decisions** | Resolve or document approved deferrals for **OQ-5, OQ-6, OQ-7, OQ-9**; owner approves Phase K implementation scope. |
| **K-Gate 1 — Readiness** | Complete endpoint and consumer inventory; confirm replacement API parity; approve migration and rollback plan. |
| **K-Gate 2 — Controlled migration** | Migrate approved consumers; keep legacy token available during approved coexistence; **no production switch without separate authorization**. |
| **K-Gate 3 — Retirement approval** | Confirm no active legitimate legacy consumers; review test and operational evidence; **explicit owner authorization** before disabling/removing legacy token paths. |
| **K-Gate 4 — Closure** | Verify legacy paths retired as approved; publish final audit/verification report; mark Phase K complete only after **owner acceptance**. |

---

## Appendix A — Implementation checklist

### Phase B — Design

- [x] Owner decisions v1.0 pillars
- [x] OQ-1, OQ-2, OQ-3, OQ-4, OQ-10 resolved in document
- [x] Bootstrap identity `vpsrush@gmail.com` documented
- [x] Permission matrix v1.1
- [x] v1.1 documentation corrections (Decision 5 wording, SUPER_ADMIN invariant, §8.5 role notation)
- [x] **Owner sign-off on Phase B design — approved 2026-12-16**

### Phase C — Database & models (commenced 2026-12-16)

- [x] Migration `users.account_status` (default `active`) — `2026_12_16_120000_add_account_status_to_users_table.php`
- [x] Migration `platform_staff` — `2026_12_16_120100_create_platform_staff_table.php`
- [x] Migration `platform_audit_events` — `2026_12_16_120200_create_platform_audit_events_table.php`
- [x] Eloquent models (`PlatformStaff`, `PlatformAuditEvent`) and `User` relationships
- [x] `platform.<vm100-deploy-ssh-user>.enabled` feature flag — `config/platform.php`, env `PLATFORM_ADMIN_ENABLED` (default false)
- [x] Phase C tests — `tests/Feature/Platform/PlatformPhaseCSchemaTest.php`
- [ ] Migrations executed on any shared DB (owner-run only; not executed by agent)
- [x] Tenant status enforcement — `EnsureTenantOperational` on customer API (Phase G); `closed` returns distinct message, same 403 block as `suspended` until owner policy says otherwise

### Phase D — Authorization core (implemented 2026-12-16)

- [x] `PlatformRole` / `PlatformPermission` enums — `app/Support/Platform/PlatformRole.php`, `app/Support/Platform/PlatformPermission.php` (explicit role→permission map per §5; no `ADMIN+` inheritance)
- [x] `PlatformAuthorizer` — `app/Services/Platform/PlatformAuthorizer.php` (DB re-read; active user + active `platform_staff`; no tenant membership inference)
- [x] Middleware `EnsurePlatformStaff` / `EnsurePlatformPermission` — `app/Http/Middleware/`; aliases `platform.staff`, `platform.permission` in `bootstrap/app.php`
- [x] SUPPORT audit allowlist — `app/Support/Platform/PlatformAuditFilter.php`; read path `PlatformAuditRepository::listForStaff()` — `app/Services/Platform/PlatformAuditRepository.php`
- [x] Service registration — `AppServiceProvider` singletons for authorizer and audit repository
- [x] PHPUnit tests authored — `tests/Unit/Platform/PlatformRolePermissionTest.php`, `PlatformAuditFilterTest.php`; `tests/Feature/Platform/PlatformAuthorizerTest.php`, `PlatformMiddlewareTest.php`, `PlatformAuditRepositoryTest.php` (plus Phase C `PlatformPhaseCSchemaTest.php`)
- **PHPUnit execution (Phase D — historical):** v1.1 document control rev. 4–5 recorded Phase D PHPUnit **not run** on agent VM (validation blocked: no PHP/vendor). No separate Phase D–only run count is recorded in document history.
- [x] Phase D–scoped tests **passing** in cumulative Platform suites on agent VM 2026-12-16 (e.g. after Phase G: full `tests/Unit/Platform` + `tests/Feature/Platform` — **91** tests, **255** assertions; suite grows in Phases H–J).
- **Consolidated Platform Unit + Feature suite (Phase J final verification — not attributable to Phase D alone):** **121** tests, **340** assertions with clean process env (`env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL`). See *Phase J — Final verification record* (appendix, after document control).
- [ ] Platform API routes / Admin SPA (deferred at Phase D — delivered in Phases F–I)
- [x] Super Admin bootstrap command (Phase E — see Phase E section)

**Excluded (not in Phase D scope):** platform login/me endpoints, staff lifecycle APIs, `PLATFORM_ADMIN_ENABLED=true`, migrations on shared DB, Phase E+.

OQ-5 through OQ-9 remain **unresolved**.

### Phase E — Super Admin bootstrap CLI (implemented 2026-12-16)

- [x] Command `php artisan gosme:platform-bootstrap-super-<vm100-deploy-ssh-user> {--email=} {--dry-run}` — `app/Console/Commands/PlatformBootstrapSuperAdmin.php`
- [x] Audit writes — `app/Services/Platform/PlatformAuditRecorder.php` (`platform_staff.created`, `metadata.bootstrap=true`)
- [x] PHPUnit — `tests/Feature/Platform/PlatformBootstrapSuperAdminCommandTest.php` (**13 tests, 58 assertions**, all passed with full Platform suite on agent VM 2026-12-16)
- [ ] Actual bootstrap executed on any shared/staging/production database (**not executed**)
- [ ] SUPER_ADMIN row created in production (**not created**)
- [ ] Migrations on shared DB (owner-run only)

**Dry-run:** read-only validation and intended-action output; exit 0 on success. **Execution:** DB transaction, `lockForUpdate` on designated `users` row, single `platform_staff` insert + audit; actor `actor_user_id` = designated user (bootstrap self-attribution). No `--force`.

**Next gate:** Owner review → **separate written authorization** before running the command **without** `--dry-run` on any non-test database.


### Phase F — Platform Admin API v1 (implemented 2026-12-16)

- [x] Routes `routes/platform-<vm100-deploy-ssh-user>.php` under `/api/platform/<vm100-deploy-ssh-user>` (feature flag `platform.<vm100-deploy-ssh-user>.enabled`)
- [x] Auth: login (Sanctum `platform-<vm100-deploy-ssh-user>:` tokens), logout (current token), `GET /me`
- [x] Staff CRUD lifecycle (SUPER_ADMIN mutate; ADMIN list; OQ-5 domain allowlist **not** enforced)
- [x] Audit list: `GET /audit-events` (audit.full), `GET /audit-events/support` (audit.support_filtered allowlist)
- [x] PHPUnit: `PlatformAdminAuthTest`, `PlatformAdminMeTest`, `PlatformStaffManagementTest`, `PlatformAuditEventsApiTest` — **111** Platform tests total passed on agent VM
- [ ] 2FA (OQ-6 unresolved — not implemented)
- [x] Phase H billing APIs — implemented (appendix)
- [x] Phase I Admin SPA — `<vm100-deploy-ssh-user>/` package (Vitest + build green on agent VM 2026-12-16)
- [ ] Production bootstrap / `PLATFORM_ADMIN_ENABLED=true` on shared environments — not executed

**Next gate:** Owner review → enable flag only on controlled environments → separate authorization for production bootstrap (Phase E command without `--dry-run`).


### Phase G — Customer, tenant & project platform APIs (implemented 2026-12-16)

**Endpoints** (prefix `/api/platform/<vm100-deploy-ssh-user>`; middleware stack per Phase F plus per-route permissions): users list/detail/update/suspend/unsuspend; tenants list/detail/memberships/status; tenant-scoped projects list; project show/create/update/delete. Mutations require `users.manage`, `tenants.manage`, or `projects.manage` per §5 matrix.

**Enforcement:** `RejectSuspendedAccount` (`account.active`) on customer Sanctum + platform protected routes; `EnsureTenantOperational` on post-onboarding customer routes. `PersonalTenantResolver` prefers `active` tenant.

**Audit:** `customer.user.updated`, `customer.user.suspended`, `customer.user.unsuspended`, `tenant.status_changed`, support view events, `project.created` / `updated` / `deleted`.

**PHPUnit (agent VM):** Phase G six files — 13 tests, 58 assertions; all Platform — 91 tests, 255 assertions; customer regression sample — 18 tests, 77 assertions — all passed.

**Gap:** `closed` tenant API block matches `suspended` (403); message only differs.

**Not done:** shared DB migrations; `PLATFORM_ADMIN_ENABLED=true`; production bootstrap; commit/push.

### Phase H — Billing platform APIs (implemented 2026-12-16)

- [x] Platform billing read/write per §5 matrix — subscriptions adjust (`end_active`), sandbox/live catalog upsert (SUPER_ADMIN for Live), webhook replay from stored summary (SUPER_ADMIN), gateway-neutral `payment_transactions.view` merge
- [x] PHPUnit covered in cumulative Platform Feature suite (counts grow through Phase J; no Phase H–exclusive total recorded)
- **Detail:** *Phase H — Billing Admin API* (verification appendix, after document control)

### Phase I — Admin SPA (verified 2026-12-16; not deployed)

- [x] Separate `[REDACTED]/` package — login, staff, users, tenants, projects, billing, payments, audit routes; `sessionStorage` session key distinct from Studio
- [x] Agent VM: typecheck, Vitest, production build green; final verification **32/32** Vitest (post–Phase J)
- [ ] Production/staging deploy — **not executed**; `/health` still deferred pending platform health API
- **Detail:** *Phase I — Admin SPA* (verification appendix)

### Phase J — Platform inquiries & dual-auth (**verified — complete**)

- [x] `InquiryAdminService`; platform inquiry list/detail/export + legacy `GET /api/inquiries` + `ADMIN_TOKEN` unchanged
- [x] Route order, CSV export tests, inquiry audit events; consolidated Platform suite **121** / **340** at final verification
- **Status:** **PHASE J VERIFIED — APPROVED FOR OWNER REVIEW**
- **Detail:** *Phase J — Platform inquiries & dual-auth* and *Phase J — Final verification record* (verification appendix)

### Phase K — Hardening & `ADMIN_TOKEN` retirement (**not started**)

- [ ] **PROPOSED SCOPE ONLY** — **not authorized** for implementation (see §14: K1–K5, K-Gate 0–4)
- [ ] No consumer migration, legacy path disable, or `ADMIN_TOKEN` removal until owner gates satisfied

---

## Document control

| Version | Date | Author | Change |
|---------|------|--------|--------|
| 1.0 | 2026-12-16 | Cursor Cloud Agent | Initial Phase B design |
| **1.1** | **2026-12-16** | **Cursor Cloud Agent** | Resolved OQ-1/2/3/4/10; `users.account_status` + tenant status separation; filtered SUPPORT audit; SUPER_ADMIN-only Live catalog; gateway-neutral `payment_transactions.view`; ADMIN full project ops; designated bootstrap `vpsrush@gmail.com`; matrix & API alignment |
| **1.1** (rev. 2) | **2026-12-16** | **Cursor Cloud Agent** | Doc corrections: Decision 5 tenant wording; post-bootstrap SUPER_ADMIN invariant; explicit §8.5 roles; Phase B approved; Phase C commenced |
| **1.1** (rev. 3) | **2026-12-16** | **Cursor Cloud Agent** | Phase C: migrations, models, `platform.<vm100-deploy-ssh-user>.enabled`, tests (code in repo; migrate not executed) |
| **1.1** (rev. 4) | **2026-12-16** | **Cursor Cloud Agent** | Phase D: enums, `PlatformAuthorizer`, middleware aliases, SUPPORT audit filter/repository, PHPUnit tests (NOT RUN on agent VM) |
| **1.1** (rev. 5) | **2026-12-16** | **Cursor Cloud Agent** | Phase D closure validation: matrix review OK; PHPUnit NOT RUN; feature-flag literal key blocked on agent VM; recommendation **HOLD** |

| **1.1** (rev. 6) | **2026-12-16** | **Cursor Cloud Agent** | Phase G implementation + PHPUnit green; **APPROVED FOR OWNER REVIEW** |
| **1.2** | **2026-12-16** | **Cursor Cloud Agent** | Phase H–J implementation status consolidation; Phase J final route/export/legacy compatibility verification; final automated test results; browser role-matrix smoke limitation documented; Phase K scope (§14) added for owner review only — no implementation authorized |

**Next gate (v1.2):** Owner review **Phase J** verification record (appendix) and **Phase K** proposed scope (§14). Separate owner authorization required before: shared-database migrate, `gosme:platform-bootstrap-super-<vm100-deploy-ssh-user>` on real DB, `PLATFORM_ADMIN_ENABLED=true` on staging/production, Admin SPA production deploy, **Phase K implementation**, legacy `ADMIN_TOKEN` retirement, or any production/staging runtime change. Do not infer commit/push from design-record updates alone.
### Phase G verification (2026-12-16) — **VERIFIED**

| Check | Result |
|-------|--------|
| SUPPORT audit allowlist includes `support.project.viewed` | Pass |
| Project hard delete semantics | Pass — hard delete; profile cascade; no asset/storage cleanup |
| Tenant operational middleware | Pass — includes billing/projects/generations; `workspaceTenantForUser` |
| Closed tenant behavior | Pass — 403 with distinct message; same block as suspended |

### Phase H — Billing Admin API (2026-12-16)

Implemented platform billing read/write per matrix. Adjust: `operation=end_active` only. Webhook replay from `payload_summary` (SUPER_ADMIN). Catalog: DB upsert sandbox/live (no PayPal HTTP). Payment transactions: checkout + webhook DTO merge.

### Phase I — Admin SPA (2026-12-16)

**Package:** `<vm100-deploy-ssh-user>/` — Vite 8, React 19.3, TypeScript 6, Tailwind 4, `lucide-react`, port **4322** (dev proxy `/api` → 8787).

**Session:** `sessionStorage` key `gosme.platform.<vm100-deploy-ssh-user>.session` (Studio uses separate `vividworks.auth.session`); `VITE_PLATFORM_ADMIN_API_URL` (default `/api/platform/<vm100-deploy-ssh-user>`).

**Implemented routes:** `/login`, `/`, `/staff`, `/users`, `/users/:id`, `/tenants`, `/tenants/:id`, `/projects`, `/billing`, `/payments`, `/audit`.

**Deferred:** `/health` (pending platform health API). **Inquiries** delivered in **Phase J** (`/inquiries` in Admin SPA).

**Remediation (2026-12-16):** Session moved to `sessionStorage`; billing/audit/user/tenant surfaces use tables/cards with optional JSON diagnostics; role matrix tests (4 roles); local GUI smoke PASS on isolated SQLite + `artisan serve` :8791 with `ADMIN_API_PROXY_TARGET` (port 8787 occupied by marketing shim on agent VM).

**Verification (agent VM):** `cd <vm100-deploy-ssh-user> && npm ci && npm run typecheck && npm test && npm run build` — **32** Vitest tests (post–Phase J), all pass in final verification.

**Boundaries respected:** No new backend routes, migrations, `PLATFORM_ADMIN_ENABLED` on shared env, bootstrap, PayPal calls, or git push in this phase.


### Phase J — Platform inquiries & dual-auth (2026-12-16)

**Final status:** **PHASE J VERIFIED — APPROVED FOR OWNER REVIEW**

**Shared service:** `App\Services\Inquiry\InquiryAdminService` — legacy list (newest 100, camelCase `createdAt`) and platform paginated/export payloads.

**Dual-auth (Phase J; retirement = Phase K):**

| Path | Auth | Endpoints |
|------|------|-----------|
| Legacy | `Authorization: Bearer {ADMIN_TOKEN}` | `GET /api/inquiries` → `{ inquiries: [...] }` (unchanged) |
| Platform | Sanctum + `platform_staff` + permissions | `GET /api/platform/<vm100-deploy-ssh-user>/inquiries`, `GET .../inquiries/export`, `GET .../inquiries/{inquiryId}` |

`ADMIN_TOKEN` remains configured via `services.<vm100-deploy-ssh-user>.token` / `ADMIN_TOKEN` env. **Not removed** in Phase J. Sandbox catalog and other legacy `ADMIN_TOKEN` routes remain until Phase K.

**Route registration order (`laravel/routes/platform-<vm100-deploy-ssh-user>.php`):**

1. `GET /inquiries`
2. `GET /inquiries/export`
3. `GET /inquiries/{inquiryId}`

Export route ordering is **correct** — `/inquiries/export` is not captured by the inquiry detail route.

**Permissions:** `inquiries.view` (list/detail), `inquiries.export` (CSV). BILLING_ADMIN: neither. SUPPORT: view only; export returns **403**.

**Audit:** `inquiry.viewed` (detail), `inquiry.exported` (export metadata only).

**Admin SPA:** `/inquiries`, `/inquiries/:id` with export for roles holding `inquiries.export`.

**Code change during final verification (only pass-related diff):** strengthened `laravel/tests/Feature/Platform/PlatformAdminInquiriesTest.php` (export HTTP assertions: status 200, `text/csv`, `Content-Disposition` attachment, CSV header/body, `inquiry.exported` audit, export route not captured by detail route, SUPPORT 403 on export).

### Phase J — Final verification record (owner-provided Cursor report, 2026-12-16)

| Area | Result |
|------|--------|
| Route order | Index → export → `{inquiryId}` — **pass** |
| CSV feature tests | HTTP 200, `text/csv`, attachment disposition, header/row data, `inquiry.exported`, routing isolation — **pass** |
| SUPPORT export | **403** — **pass** |
| Clean process env | `env -u PLATFORM_ADMIN_ENABLED -u DB_DATABASE -u DB_URL` for Phase C feature-flag test |
| Feature flag default | `config('platform.<vm100-deploy-ssh-user>.enabled')` → **false** when env unset — **pass** |
| Phase C flag test | **1/1** passed |
| Platform Unit + Feature | **121** tests, **340** assertions — **pass** |
| Legacy + Platform inquiry tests | `InquiryApiTest` + `PlatformAdminInquiriesTest` — **23** tests, **92** assertions — **pass** |
| Admin frontend | Typecheck **pass**; Vitest **32/32** **pass**; production build **pass** |
| Browser role-matrix smoke | **Not completed** — isolated smoke credentials unavailable; login returned **422** |
| Role behavior coverage | PHPUnit + Vitest (automated); browser smoke gap documented |
| Shared DB migrate / bootstrap / deploy / Phase K | **Not performed** |
| Git commit/push (verification pass) | **Not performed** as part of verification boundary |

**Distinction:** Automated backend and frontend verification **passed**; multi-role browser smoke remains **incomplete** pending a valid isolated credential matrix.

**Phase K (scope only):** see §14 — **not started**.
