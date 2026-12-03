# Central PostgreSQL Migration — Phase 2 Plan (Schema, Connectivity, Cutover)

**Date (UTC):** 3 December 2026  
**Mode:** STRICT READ-ONLY planning — no migration, export, network, or Central PG changes  
**Owner:** Khairul  
**Inputs:** [Phase 1 Discovery](./CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md), [Central PG Baseline](./CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md)

**STOP:** Execution waits on owner and technical lead approval after this document.

---

## 1. Schema source-of-truth decision

### 1.1 Repositories compared (**VERIFIED** GitHub API + local tree)

| Repository | Branch | Migration files | I2 (`2026_12_01_*`) | I2 Eloquent models | Role |
|------------|--------|-----------------|---------------------|--------------------|------|
| `haizamk/stitch-vividworks` | `vividworks/development-stitch` | **12** | **Yes** (4 files) | **Yes** (`Tenant`, `Project`, `Subscription`, `TenantMembership`, …) | **Staging deploy source** (Coolify; see HOST-LOCATION doc) |
| `haizamk/vividworks-platform` | `main` | **8** | **No** | **NOT ACCESSIBLE** in listing (migrations only inspected) | **Canonical platform** (“imported from stitch”) — lags stitch on I2 |
| `khairul-haizam/vividworks-site` | `main` (this audit clone) | **8** | **No** | **No** I2 models | Marketing + docs + Laravel mirror; **not** staging deploy SoT |

**Decision (planning recommendation — needs owner ratification):**

| Environment | Authoritative schema + code SoT | Confidence |
|-------------|-----------------------------------|------------|
| **Staging Laravel** (`api-staging.vividworks.my`) | `haizamk/stitch-vividworks` @ `vividworks/development-stitch` | **PARTIALLY VERIFIED** (deploy doc + GitHub; running image tag **not** read this run) |
| **Production Laravel** (`api.vividworks.my`) | **ASSUMED** `vividworks-platform` `main` or pinned release — **only F1 migrations** in DB today | **PARTIALLY VERIFIED** (A4.39 + prod `migrations` table) |
| **Long-term merge target** | Consolidate into `vividworks-platform` `main` (port I2 from stitch before prod I2) | **ASSUMED** (aligns with repo description) |

### 1.2 Where I2 tenant migrations originated (**VERIFIED**)

| Finding | Evidence |
|---------|----------|
| I2 migrations exist as Laravel PHP | `stitch-vividworks` … `2026_12_01_100000`–`100300_create_*` on `vividworks/development-stitch` |
| Applied on staging Supabase | `public.migrations` rows 9–12 match those four names (**VERIFIED** SQL) |
| Absent from production Supabase | Prod `public.migrations` stops at F1 (**VERIFIED**) |
| Absent from `vividworks-site` / `vividworks-platform` `main` | **VERIFIED** GitHub directory listings |

**Conclusion:** I2 originated in **stitch-vividworks**, was migrated on **staging only**; not yet promoted to platform `main` or production.

### 1.3 Staging I2 completeness (**VERIFIED** table presence; **PARTIALLY VERIFIED** app parity)

| Check | Result |
|-------|--------|
| Tables exist | `tenants`, `tenant_memberships`, `subscriptions`, `projects` — **VERIFIED** |
| Column shape vs migration | `tenants` matches stitch migration (uuid PK, slug, name, status, `timestamptz`) — **VERIFIED** sample |
| Models in deploy SoT | stitch branch includes all four I2 models — **VERIFIED** |
| Row counts (non-empty) | Small seed-like data (e.g. 2 tenants, 3 projects) — **VERIFIED** Phase 1 |
| API/routes using I2 | **NOT ACCESSIBLE** in `vividworks-site` `main`; likely in stitch only — **INVESTIGATE** before prod |

### 1.4 Production F1-only vs pending I1/I2 (**VERIFIED** policy + DB)

| Layer | State | Label |
|-------|--------|--------|
| Production DB | Five F1 Laravel migrations only; no `users` / I2 tables | **VERIFIED** (A4.39 + live SQL) |
| I0 / identity gate | Production I1 **intentionally not** deployed without explicit gate | **VERIFIED** (I0 decision record, I1 checklist) |
| I2 on production | **Not planned** until I1 + platform merge | **ASSUMED** (no prod migrations) |

### 1.5 Deployed code vs database schema

| Target | Assessment | Confidence |
|--------|------------|------------|
| Staging | DB has **12** migrations; Coolify build from **stitch** branch with **12** files + I2 models — **likely aligned** | **PARTIALLY VERIFIED** |
| Production | DB has **5** migrations; prod app expected F1-only boundary (A4.31–34 health) — **aligned for F1** | **PARTIALLY VERIFIED** |
| `vividworks-site` `main` | Code **without** I2; would **not** match staging DB if deployed as-is | **VERIFIED** |

### 1.6 Manual / Supabase-native SQL outside Laravel migrations (**VERIFIED**)

| Artifact | In `public.migrations`? | In `supabase_migrations.schema_migrations`? | Action for Central PG |
|----------|---------------------------|---------------------------------------------|------------------------|
| Laravel F1 + I1 + I2 | Yes (per row) | `f1_mock_async_lifecycle` duplicate name only | Migrate via `pg_dump -n public` |
| `grant_laravel_staging_public_ddl_i1` | **No** | **Yes** (**VERIFIED**) | **Do not recreate** on Central PG; replace with explicit `GRANT` on migrate role during provisioning (owner SQL review) |

**Note:** Staging role `laravel_staging` with `rolbypassrls = true` is documented in A4.62 — privileges are **ops-managed**, not wholly in Laravel migrations.

---

## 2. Staging / production migration parity matrix

| Migration file | stitch `development-stitch` | platform `main` | vividworks-site `main` | Staging Supabase | Prod Supabase |
|----------------|---------------------------|-----------------|------------------------|------------------|---------------|
| `2026_10_25_000000_create_inquiries_table` | Yes | Yes | Yes | Applied (batch 1) | Applied |
| `2026_11_16_130000_create_generations_table` | Yes | Yes | Yes | Applied | Applied |
| `2026_11_16_130100_create_generation_attempts_table` | Yes | Yes | Yes | Applied | Applied |
| `2026_11_20_060000_create_generation_contexts_table` | Yes | Yes | Yes | Applied | Applied |
| `2026_11_22_110000_f1_mock_async_lifecycle` | Yes | Yes | Yes | Applied | Applied |
| `2026_11_27_130000_create_users_table` | Yes | Yes | Yes | Applied (batch 3) | **Not applied** |
| `2026_11_27_130100_create_password_reset_tokens_table` | Yes | Yes | Yes | Applied | **Not applied** |
| `2026_11_27_130200_create_personal_access_tokens_table` | Yes | Yes | Yes | Applied | **Not applied** |
| `2026_12_01_100000_create_tenants_table` | Yes | **No** | **No** | Applied (batch 4) | **Not applied** |
| `2026_12_01_100100_create_tenant_memberships_table` | Yes | **No** | **No** | Applied | **Not applied** |
| `2026_12_01_100200_create_subscriptions_table` | Yes | **No** | **No** | Applied | **Not applied** |
| `2026_12_01_100300_create_projects_table` | Yes | **No** | **No** | Applied | **Not applied** |

**Git blob parity (F1+I1):** First eight migrations share identical Git blob SHAs between `stitch-vividworks` and `vividworks-platform` — **VERIFIED**. Local `vividworks-site` hashes differ slightly from GitHub blobs (line-ending or drift) — **PARTIALLY VERIFIED**; treat **platform/stitch** as canonical for those eight.

---

## 3. Extension compatibility report

Installed on both Supabase projects (**VERIFIED**): `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault` (plus core `plpgsql`).

| Extension | App / schema use | PG 18 support | Ubuntu PG 18 package | Migrate? | Notes |
|-----------|------------------|---------------|----------------------|----------|--------|
| **plpgsql** | Default | Yes | Core | **Yes** (implicit) | — |
| **pgcrypto** | Laravel `uuid()` columns may use app-generated UUIDs; no DB default requiring crypto in migrations grep | Yes | `postgresql-contrib-18` | **Optional** | Enable if restore or future defaults need `gen_random_uuid()` |
| **uuid-ossp** | Not referenced in migration SQL | Yes | contrib | **Optional / exclude** | Prefer `pgcrypto` `gen_random_uuid()` on PG 18 if defaults added later |
| **pg_stat_statements** | Observability only | Yes | contrib + `shared_preload_libraries` | **Recommended** | Match Central PG tuning docs; reload config only when approved |
| **supabase_vault** | Supabase platform; `vault` schema | **N/A** | **Not** in standard Ubuntu repos | **EXCLUDE** | Do not install on Central PG |
| **Supabase schemas** (`auth`, `storage`, `realtime`, `graphql_*`, `supabase_migrations`, …) | Platform, not Laravel | — | — | **EXCLUDE** from dump | **VERIFIED** present on staging; empty/unused for app |

**Supabase-specific objects in `public`:**

| Object | Migrate? | Notes |
|--------|----------|--------|
| `rls_auto_enable()` | **EXCLUDE** | PostgREST-oriented; **VERIFIED** callable via anon/authenticated on Supabase — not used by Laravel |
| RLS flags on F1 tables | **Plan explicitly** | Enabled, **zero policies** today; on Central PG either disable RLS on `public` for Laravel-only role or add policies — **owner decision** |

---

## 4. PostgreSQL 17 → 18 migration plan (logical — not executed)

### 4.1 Scope per environment

| Source | PG version | Size (approx) | Target |
|--------|------------|---------------|--------|
| `vividworks-staging` | 17.11 | ~12 MB | Central PG 18.6 |
| `vividworks-production` | 17.12 | ~11 MB | Central PG 18.6 |

**Expected duration:** Sub-minute dump/restore at current size (**ASSUMED**); validate on staging dry-run when execution approved.

### 4.2 Recommended tool chain (when approved)

1. **Pre-flight:** Record `public.migrations` max id/batch; staging row-count checksums for F1/I1/I2 tables (read-only).
2. **Dump (from Supabase, approved window):**  
   `pg_dump -Fc -n public --no-owner --no-acl` (or `--schema=public` with owner remap plan).  
   **Exclude** Supabase platform schemas — do not rely on full-cluster dump.
3. **Role mapping:** Create on Central PG (when approved): `vividworks_staging_app`, `vividworks_production_app` with least privilege; map from `laravel_staging` / prod role names — **INVESTIGATE** prod role name via read-only env.
4. **Restore:** `pg_restore` into empty database; use `--no-owner --role=` mapping; re-apply `GRANT`s replacing `grant_laravel_staging_public_ddl_i1`.
5. **Extensions:** `CREATE EXTENSION IF NOT EXISTS pgcrypto` (and optionally `uuid-ossp`, `pg_stat_statements` per §3) in target DB — **not** `supabase_vault`.
6. **Version jump:** Dump/restore **17 → 18** is supported for this workload; **`pg_upgrade` not required** for initial migration (**ASSUMED** standard PostgreSQL compatibility).

### 4.3 Encoding, collation, sequences

| Topic | Finding | Plan |
|-------|---------|------|
| Encoding | Typical Supabase UTF8 — **ASSUMED**; confirm in execution with `SHOW server_encoding` | Create Central PG DBs as `UTF8` |
| Collation | Provider default on Supabase — **NOT ACCESSIBLE** this run | Use Central PG defaults; compare after restore |
| UUID PKs | App assigns UUIDs in Laravel (no `uuid_generate_v4` in migrations) — **VERIFIED** repo | Sequence ownership low risk |
| Identity columns | Laravel `id` bigint on some tables; F1 uses uuid PKs — **VERIFIED** migrations | Standard restore |

### 4.4 RLS and privileges post-restore

- Recreate application role **without** `BYPASSRLS` unless owner explicitly requires current staging behaviour (A4.62 documented bypass).
- Strip or disable RLS on `public` if **Laravel-only** access model is chosen (Foundation Identity D-RLS).

### 4.5 Post-restore validation queries (read-only checklist)

```sql
-- migration parity
SELECT COUNT(*), MAX(batch) FROM public.migrations;
-- table presence (staging)
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
-- row-count spot checks (compare to pre-dump inventory)
SELECT COUNT(*) FROM public.generations;
SELECT COUNT(*) FROM public.users;  -- staging only
-- extension check
SELECT extname FROM pg_extension WHERE extname IN ('pgcrypto','pg_stat_statements');
-- application smoke (outside DB): GET /api/health, staging I1 register if in scope
```

### 4.6 Production cutover order (planning only)

1. Staging dry-run restore → staging Laravel points to Central PG (temporary URL) → regression F1 + I1 + n8n callback.  
2. Production **F1-only** restore (no I1/I2 data) → prod Laravel → health + design-generation smoke.  
3. I1 prod migrate **only** after identity gate — **not** bundled into initial Supabase exit unless owner approves.

---

## 5. Connectivity architecture comparison

**Current state (**VERIFIED** baseline):** Central PG `139.99.107.238` listens **`127.0.0.1:5432` only**. App hosts: Coolify/Monalisa (staging), separate production API host, n8n VPS (no direct DB).

| Option | Staging fit | Production fit | Security | Ops complexity | Verdict |
|--------|-------------|----------------|----------|----------------|---------|
| **Private mesh VPN** (WireGuard / Tailscale) between app VPS + Central PG | High | High | Strong; DB never public | Medium setup | **Recommended** primary path |
| **IP allowlist + `listen_addresses`** on Central PG | Medium | Medium | Good if IPs stable | Requires firewall + PG config change **after approval** | **Acceptable** if mesh not used |
| **SSH tunnel** (per-connection) | Poor | Poor | Encrypted but fragile | High; bad for Laravel pools | **Not recommended** for steady state |
| **SSL to PostgreSQL** (`verify-full` / `require`) | Required either way | Required | TLS in transit | Certs on Central PG | **Required** for remote links |
| **PgBouncer** on Central PG or app side | Useful for many PHP workers | Useful | Same network rules as PG | Extra service | **Recommended** after base connectivity (transaction pooling) |

**Staging recommendation:** Mesh or allowlist from **Monalisa/Coolify egress IP only** → Central PG; dedicated DB user; `sslmode=require`.

**Production recommendation:** **Separate** allowlist or mesh peer for **production API host only**; never share DB credentials with staging.

**Explicit:** This phase **does not** change `listen_addresses`, firewall, or authentication.

---

## 6. Database separation recommendation

**Proposed names:**

- `vividworks_staging_db`
- `vividworks_production_db`

| Aspect | Two databases on one Central PG instance | Single database + schemas |
|--------|-------------------------------------------|---------------------------|
| Blast radius | **Lower** — prod cannot `DROP` staging by mistake if roles scoped | Higher |
| Backup | Per-DB dump schedules; clear retention labels | Harder to split |
| Access control | Distinct roles per DB (`CONNECT` only on own DB) | Role naming discipline |
| Connection strings | Simple `DB_DATABASE` change per env | Possible but error-prone |
| Resource | 8 GB RAM Central PG — two small DBs (~12 MB each) trivial | Either fine |

**Recommendation:** **Use two separate databases** on Central PG — **VERIFIED** appropriate for current scale and ops model.

**Do not create** databases in this phase.

---

## 7. Backup and recovery plan (pre-execution design)

### 7.1 Pre-migration backups (mandatory before first restore test)

| Step | Staging | Production |
|------|---------|------------|
| Supabase logical backup | `pg_dump -Fc -n public` (pattern A4.62) | A4.21B-style `public` dump — **documented** for prod |
| Metadata snapshot | `public.migrations` + table row counts | Same |
| Storage location | Encrypted object storage or restricted path on operator workstation — **owner choice** | Same |
| Supabase dashboard backup | Optional PITR per Supabase plan | **INVESTIGATE** prod PITR tier |

### 7.2 Encryption & retention

| Item | Plan |
|------|------|
| Encryption at rest | gpg or S3-compatible SSE on dump files — **owner decision** |
| Retention | Minimum: keep pre-migration + pre-cutover + post-cutover 7–30 days — **owner decision** |
| Secrets | No passwords in git; dumps never committed |

### 7.3 Restore verification

1. Restore to **non-production** Central PG database name (e.g. `_verify_restore`) — **when execution approved**.  
2. Run §4.5 SQL checks.  
3. Staging app read-only smoke or isolated container — **after approval**.

### 7.4 Rollback to Supabase

| Trigger | Action |
|---------|--------|
| Failed cutover | Revert Laravel `DB_URL` to Supabase pooler URL; keep Supabase project alive until sign-off |
| Data corruption | Restore Supabase from pre-migration dump if needed |
| Evidence | Timestamped health checks + migration row counts logged in ops report (A4.x style) |

### 7.5 Central PG backup (before production cutover)

Configure **before** production migration execution:

- Scheduled `pg_dump` per database on Central PG host
- Off-host copy (rsync/restic to separate OVH storage or KS-3 — **owner decision**)
- Document restore drill (quarterly) — **ASSUMED** ops standard

**This phase:** no backups created.

---

## 8. VividAI / n8n unresolved dependencies

| Question | Status | Access needed |
|----------|--------|---------------|
| VividAI standalone app database | **NOT ACCESSIBLE** — no repo with Supabase SDK found | Owner list of VividAI services beyond n8n |
| Other Supabase org/account | **NOT ACCESSIBLE** — only 2 projects in linked org | Owner confirmation |
| n8n internal DB provider | **INVESTIGATE** — Postgres credential exists, unused in workflows | SSH read-only n8n VPS: `DB_TYPE`, compose/env |
| Direct Supabase access from n8n/VividAI | **VERIFIED none** in published workflow graphs (Phase 1) | Re-scan after new workflows |

**Scope:** n8n internal DB remains **EXCLUDE** from Central PG migration unless separately approved.

---

## 9. Risks and blockers

| ID | Risk / blocker | Severity | Status |
|----|----------------|----------|--------|
| R1 | Schema drift: stitch has I2; platform/site `main` do not | High | **VERIFIED** |
| R2 | Manual Supabase grant migration not in Laravel history | Medium | **VERIFIED** |
| R3 | No connectivity to Central PG yet | **Blocker** for execution | **VERIFIED** baseline |
| R4 | PG 17→18 via dump — test staging first | Medium | Plan only |
| R5 | RLS zero-policy + bypass role on staging | Medium | Documented A4.62 |
| R6 | Prod role name / pooler URL unknown this run | Medium | **NOT ACCESSIBLE** |
| R7 | Running Coolify image commit vs stitch HEAD | Medium | **NOT ACCESSIBLE** |
| R8 | Supabase decommission too early | High | Process risk |

---

## 10. Owner decisions required before execution

1. **Ratify schema SoT:** stitch branch for staging; platform `main` + merge policy for I2 before prod.  
2. **Approve connectivity model** (mesh vs allowlist) and who may change Central PG `listen_addresses`/firewall.  
3. **Approve two-database layout** and role names on Central PG.  
4. **RLS on Central PG:** disable on `public` vs policies vs retain bypass app role.  
5. **Production scope for first cutover:** F1-only vs include staging I1/I2 data paths.  
6. **Backup retention & encryption** store for dumps.  
7. **Parallel Supabase keep-alive** window after cutover.  
8. **Port I2 migrations** into `vividworks-platform` `main` (PR) before treating platform as sole SoT.  
9. **n8n / VividAI:** confirm no hidden Supabase projects; optional n8n DB audit scope.

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-12-03 | Phase 2 planning complete (read-only) |

**Next phase (after approval):** Phase 3 — **Connectivity implementation spec** + **staging dry-run runbook** (still gated; no production cutover).

**References:** `docs/operations/HOST-LOCATION-CHECK-vividworks.md`, `docs/foundation-identity/I0-DECISION-RECORD-2026-11-27.md`, `docs/foundation-identity/A4.62-I1-PREP-OPS-BACKUP-RLS-2026-11-27.md`, `docs/foundation-identity/A4.45-STAGING-LOGICAL-BACKUP-REPORT-2026-11-27.md`.