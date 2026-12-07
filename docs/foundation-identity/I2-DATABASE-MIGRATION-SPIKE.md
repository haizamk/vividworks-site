# I2 — database migration spike (staging)

**Date:** 7 December 2026 (MYT)  
**Scope:** Proposal only — **do not run migrations** in this phase  
**Baseline:** Live staging schema (read from container `5323a6e0d2e0`) + architecture [FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md](./FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md)

---

## 1. Context

| Environment | I2 tables | Migration files in git |
|-------------|-----------|-------------------------|
| `vividworks-site` `main` | **None** | **None** |
| Staging Central PG | **Present** (batch 4) | In **deployed image** only (`2026_12_01_100000`–`100300`) |
| Production Central PG | **Absent** (8 migrations) | N/A |

**Spike conclusion:** Adopt staging’s four migrations as the **default approved shape**, plus optional hardening migrations (§6) after owner review.

---

## 2. Migration order (staging batch 4)

| Order | File | Depends on |
|-------|------|------------|
| 1 | `2026_12_01_100000_create_tenants_table` | `users` (I1) |
| 2 | `2026_12_01_100100_create_tenant_memberships_table` | `tenants`, `users` |
| 3 | `2026_12_01_100200_create_subscriptions_table` | `tenants` |
| 4 | `2026_12_01_100300_create_projects_table` | `tenants`, `users` |

All use `Schema::hasTable` guard — safe on re-run.

---

## 3. Proposed tables (as deployed on staging)

### A. `tenants`

| Column | Type | Constraints / notes |
|--------|------|---------------------|
| `id` | `uuid` | PK |
| `slug` | `string` | **UNIQUE** — used in `project_id` prefix (`vw_{slug8}_…`) |
| `name` | `string` | Display |
| `status` | `string` | Default `active` |
| `created_at`, `updated_at` | `timestamptz` | |

**Indexes:** PK, unique on `slug`.

**Suggested addition (optional):** `index on status` if filtering inactive tenants later.

### B. `tenant_memberships`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK |
| `tenant_id` | `uuid` | FK → `tenants`, **cascadeOnDelete** |
| `user_id` | `uuid` | FK → `users`, **cascadeOnDelete** |
| `role` | `string` | I2: `owner` |
| `joined_at` | `timestamptz` | |
| `created_at`, `updated_at` | `timestamptz` | |

**Unique:** `(tenant_id, user_id)`.

**D-TENANT-RES:** Authorization resolves tenant via membership query (`PersonalTenantResolver`), not client headers.

### C. `subscriptions` (entitlement — D-PHASE-SUB)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK |
| `tenant_id` | `uuid` | FK → `tenants`, cascade |
| `plan_code` | `string` | I2 default: `free` |
| `status` | `string` | I2 default: `active` |
| `starts_at` | `timestamptz` | Nullable on staging; set to `now()` in app |
| `ends_at` | `timestamptz` | Nullable (no billing I2) |
| timestamps | `timestamptz` | |

**No payment / gateway columns** in I2.

**Suggested addition (optional):** partial unique index one `active` row per `tenant_id` for `plan_code = free` (architecture §5.3).

### D. `projects` (D-PROJECT-COL)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK (internal surrogate) |
| `tenant_id` | `uuid` | FK → `tenants` |
| `project_id` | `text` | **UNIQUE** — **F1 integration string** (≤64, `vw_{slug8}_{ulid}`) |
| `public_id` | `uuid` | **UNIQUE** — customer-facing URLs only |
| `display_name` | `string` | |
| `created_by_user_id` | `uuid` | FK → `users`, nullable, nullOnDelete |
| timestamps | `timestamptz` | |

**Maps to decisions:**

- `project_id` → F1 `generations.project_id`, n8n webhook `project_id`
- `public_id` → marketing/SaaS URLs (not in F1 payload today)

---

## 4. Relationship to F1 tables

```mermaid
erDiagram
  users ||--o{ tenant_memberships : has
  tenants ||--o{ tenant_memberships : has
  tenants ||--o{ subscriptions : has
  tenants ||--o{ projects : has
  users ||--o{ projects : creates
  projects }o..o{ generations : "logical project_id text match"
```

**No DB FK** `generations` → `projects` (preserve **50** legacy rows on staging).

---

## 5. Legacy data strategy

| Data | Count (staging) | Strategy |
|------|-----------------|----------|
| `generations` | 50 | **Do not modify** (D-LEGACY-47) |
| `projects` | 3 | App-created after I2 deploy |
| Orphan `project_id` in F1 | Expected | I3 may require `projects` row before new invokes; old rows remain valid text keys |

**No backfill migration** in I2 minimum unless owner explicitly approves mapping legacy ids.

---

## 6. Optional hardening (post-approval, new migration files)

| Change | Rationale |
|--------|-----------|
| Partial unique index on `subscriptions (tenant_id)` WHERE `status = 'active'` | Prevent duplicate active entitlements |
| Check constraint `role IN ('owner')` for I2 MVP | Data quality |
| Application rule: one personal tenant per user | Today: **idempotent onboarding** only; optional unique index on `(user_id)` WHERE personal tenant — needs definition of “personal” |
| `verified` middleware on `POST /onboarding` | Align strict D-EMAIL-V interpretation |

---

## 7. Production vs staging

| | Staging (today) | Production (documented) |
|---|-----------------|-------------------------|
| Migrations | 12 | 8 |
| I2 batch | Applied | **Must not apply** until gate |

---

## 8. Spike approval question for Owner

1. Accept staging four-file migration set as canonical for `vividworks-site` merge?  
2. Approve optional hardening in §6 as separate migration(s)?  
3. Confirm **no** legacy F1 backfill in I2?

**Next step after approval:** Port PHP migrations from staging image into repo → review → **then** run migrate on staging only if replay needed from fresh clone (today already applied).