# Central PostgreSQL — Staging Migration Dry-Run Runbook

**Version:** 1.1  
**Date (UTC):** 3 December 2026  
**Environment:** Staging (`vividworks-staging` Supabase → Central PG `vividworks_staging_db`)  
**Scope:** Full **F1 + I1 + I2** schema/data path (staging already has 12 Laravel migrations applied)  
**Mode:** **Procedure only** — **not executed** in Phase 3 / 3.1  

**Prerequisites (future):** [WireGuard spec](./CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md) (v1.1) implemented; owner approval for dry-run window.

**Statement:** No `pg_dump`, restore, SSH changes, or env var updates were performed to produce or revise this runbook.

### Document control

| Version | Date (UTC) | Summary |
|---------|------------|---------|
| 1.0 | 2026-12-03 | Initial 17-step runbook |
| 1.1 | 2026-12-03 | Phase 3.1: `vividworks_migration` restore path; test Coolify service isolation; extensions matrix; TLS staging vs prod; hub-and-spoke cross-refs |

---

## 0. Approvals and gates

| Gate | Required for dry-run? | Required for prod later? |
|------|---------------------|---------------------------|
| Phase 3 doc review | Yes | Yes |
| WireGuard staging peer online | Yes | Yes (prod peer separate) |
| Central PG `vividworks_staging_db` + roles `vividworks_staging_app` + `vividworks_migration` | Yes | N/A (prod roles separate) |
| Dedicated Coolify **test** service (not `api-staging`) | Yes | N/A |
| I2 in platform `main` | No (staging uses stitch) | **Yes** before prod SoT |
| I1 Identity Gate | No for **staging** DB test | **Yes** before prod I1 **API** |

---

## 1. Pre-migration verification

**1.1** Confirm Supabase project `vividworks-staging` / ref `tnvjesekmmnvbfevlwmd` — **VERIFIED** (Phase 1).  
**1.2** Record Laravel deploy revision: Coolify image from `haizamk/stitch-vividworks` @ `vividworks/development-stitch` — **NOT VERIFIED** (check Coolify UI).  
**1.3** `php artisan migrate:status` on staging container (read-only) — expect **12** migrations.  
**1.4** WireGuard: `ping 10.77.0.1` from staging peer — must succeed before DB cutover test.  
**1.5** Freeze: no `artisan migrate` on Supabase during dump window (communicate to team).

---

## 2. Supabase staging backup (off-host destination)

**Owner decision:** off-host storage (OVH Object Storage **proposed**).

```bash
# Run from ops bastion with Supabase credentials — placeholders only
export PGHOST="<pooler-or-direct-host>"
export PGPORT=5432
export PGUSER="<staging_dump_role>"
export PGDATABASE=postgres
export DUMP_PATH="vividworks-staging_pre_centralpg_$(date -u +%Y%m%dT%H%M%SZ).dump"

pg_dump -Fc -n public --no-owner --no-acl -f "$DUMP_PATH"
```

**2.1** Encrypt: `gpg --symmetric` or upload via `restic` — **owner choice**.  
**2.2** Upload to off-host bucket with versioning enabled.  
**2.3** Record SHA256 of dump file in ops log (not in public repo).  
**2.4** Do **not** include schemas: `auth`, `storage`, `realtime`, `graphql_public`, `vault`, `supabase_migrations`.

---

## 3. Schema and migration metadata capture

```sql
-- On Supabase staging (read-only)
SELECT id, migration, batch FROM public.migrations ORDER BY batch, id;
SELECT version, name FROM supabase_migrations.schema_migrations ORDER BY version;
```

Save outputs to `metadata/pre-migration-migrations.txt`.  
**VERIFIED baseline (3 Dec 2026):** 12 Laravel rows; Supabase-native rows include `grant_laravel_staging_public_ddl_i1` — **do not blind-restore** (Step 9).

---

## 4. Row-count and integrity baseline

```sql
SELECT 'generations' AS t, COUNT(*) FROM public.generations
UNION ALL SELECT 'users', COUNT(*) FROM public.users
UNION ALL SELECT 'tenants', COUNT(*) FROM public.tenants
UNION ALL SELECT 'projects', COUNT(*) FROM public.projects
UNION ALL SELECT 'personal_access_tokens', COUNT(*) FROM public.personal_access_tokens;
```

Extend to all `public` tables. Store as `metadata/pre-migration-counts.csv`.  
**VERIFIED sample (Phase 1):** non-zero F1 + I1/I2 staging data.

---

## 5. PostgreSQL 17 logical dump (source)

Same command as §2 if not reusing file:

```bash
pg_dump -Fc -n public --no-owner --no-acl -f "$DUMP_PATH"
```

**Connectivity note:** A4.45 documented IPv6-only direct host issues; prefer **session pooler** hostname documented in ops secrets — **NOT VERIFIED** in this run.

---

## 6. PostgreSQL 18 restore (target Central PG)

**Precondition:** Empty `vividworks_staging_db` and roles created per [WireGuard spec §10](./CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md); extensions per §7 (required subset only before restore).

### 6.1 Role and ownership model (summary)

| Item | Role / account |
|------|----------------|
| Database owner (proposed) | `vividworks_migration` |
| Schema `public` owner (proposed) | `vividworks_migration` until handoff — **OWNER DECISION REQUIRED** |
| Runtime object owner (target) | `vividworks_staging_app` |
| **Restore connection user** | `vividworks_migration` over WG from ops spoke **or** local `postgres` on hub |
| **`pg_restore --role=`** | `vividworks_migration` first pass — **not** `vividworks_staging_app` |
| PHP-FPM / Laravel | **`vividworks_staging_app` only** — never migration role |

`--role=` must name an **existing** role; it does not create the role. `--no-owner` does not grant app privileges.

### 6.2 Illustrative restore (from ops bastion over WireGuard)

Use a password file or env from secret store — **do not** put passwords in shell history:

```bash
# ~/.pgpass or PGPASSFILE: 10.77.0.1:5432:vividworks_staging_db:vividworks_migration:<secret>
export PGHOST=10.77.0.1 PGPORT=5432 PGDATABASE=vividworks_staging_db
export PGUSER=vividworks_migration PGSSLMODE=require

pg_restore -d "$PGDATABASE" --no-owner --role=vividworks_migration \
  --exit-on-error "$DUMP_PATH"
```

**Alternative:** SSH to Central PG hub and run `pg_restore` as local `sudo -u postgres` (no remote superuser LOGIN).

### 6.3 Post-restore ownership and privileges

```sql
-- As vividworks_migration or local postgres superuser
REASSIGN OWNED BY vividworks_migration TO vividworks_staging_app;
-- Optional, per owner policy:
-- ALTER SCHEMA public OWNER TO vividworks_staging_app;
```

Then run explicit GRANT script (§9). Verify:

```sql
SELECT c.relname, pg_get_userbyid(c.relowner) AS owner
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r';
```

### 6.4 Restrict migration role after window

Revoke temporary `CREATE` privileges; optionally `ALTER ROLE vividworks_migration NOLOGIN` between windows — **OWNER DECISION REQUIRED**.

---

## 7. Extension compatibility checks

Extensions are classified by evidence from Phase 2 and repo migrations (`vividworks-site` / platform: **no** `gen_random_uuid()` or `uuid_generate_*` in Laravel migration SQL — **VERIFIED**). Supabase staging has extra extensions installed that the app does not require.

### 7.1 Required for initial restore

| Extension | Evidence | Action before restore |
|-----------|----------|------------------------|
| `plpgsql` | Default on new database | No action (present by default) |

**None of** `pgcrypto`, `uuid-ossp`, or `pg_stat_statements` are **mandatory** for initial `pg_restore` unless a restored object references them (unlikely for current `public` dump).

### 7.2 Optional (post-restore or later)

| Extension | Evidence | Action |
|-----------|----------|--------|
| `pgcrypto` | Installed on Supabase; **not** required by current migration SQL | `CREATE EXTENSION IF NOT EXISTS pgcrypto` only if restore errors reference crypto functions or owner approves parity |
| `uuid-ossp` | Installed on Supabase; **not** referenced in migrations | **Skip** unless dependency found |

### 7.3 Excluded (do not restore Supabase platform behaviour)

| Object | Action |
|--------|--------|
| `supabase_vault` | **Do not install** |
| `vault` schema | Confirm absent after restore |
| `rls_auto_enable()` | **Do not recreate** |

### 7.4 `pg_stat_statements` (observability — not a restore prerequisite)

- `CREATE EXTENSION` **alone is insufficient** if `shared_preload_libraries` does not include `pg_stat_statements`.
- Requires `postgresql.conf` change and **PostgreSQL restart** on Central PG — separate approved change; **not** blocking initial restore.
- Treat as **optional** post-cutover observability (see Phase 2 plan).

### 7.5 Verification query (after restore)

```sql
SELECT extname FROM pg_extension ORDER BY 1;
```

Confirm no `supabase_vault`.

---

## 8. Schema and ownership validation

```sql
SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1;
SELECT COUNT(*) FROM public.migrations;
SELECT indexname, tablename FROM pg_indexes WHERE schemaname='public';
```

Compare table list to Phase 1 inventory (F1 + I1 + I2 tables).  
Expect **12** migration rows matching §3.

---

## 9. Explicit grants and role mapping

**9.1** Review replacement for `grant_laravel_staging_public_ddl_i1`:

- Document required `GRANT CONNECT ON DATABASE`, `USAGE ON SCHEMA public`, table CRUD for `vividworks_staging_app`.
- Match or **tighten** Supabase `laravel_staging` behaviour (A4.62: `rolbypassrls=true` today — **owner RLS decision**).

**9.2** Apply grant script as `postgres` local superuser (future).  
**9.3** **Never** grant production role on staging DB.

---

## 10. RLS verification and approved posture

```sql
SELECT c.relname, c.relrowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r' ORDER BY 1;

SELECT COUNT(*) FROM pg_policy WHERE polrelid IN (
  SELECT oid FROM pg_class WHERE relnamespace = 'public'::regnamespace
);
```

| Posture option | When |
|----------------|------|
| Disable RLS on all `public` tables | Laravel-only, WG-isolated (**common**) |
| Keep RLS + policies | If PostgREST/anon ever needed — unlikely |
| Keep RLS enabled, zero policies | **Avoid** — confusing and blocks non-bypass roles |

Record owner-approved choice before cutover.

---

## 11. Staging test service isolation (Coolify)

**Mandatory design** for dry-run:

| Service | Database backend | Public API | Change in Phase 4? |
|---------|------------------|------------|-------------------|
| **Existing staging** (`api-staging.vividworks.my`) | Supabase | Unchanged | **No** |
| **New test service** (name **NOT VERIFIED** — e.g. `laravel-staging-centralpg-test`) | Central PG `vividworks_staging_db` | Dedicated hostname or internal-only URL **NOT VERIFIED** | **Yes** (future approved window) |

**Never assume** `https://api-staging.vividworks.my` points at Central PG during dry-run. That hostname must remain on Supabase until owner declares cutover.

### 11.1 Future test service environment (placeholders)

Apply **only** on the **test** Coolify service:

| Variable | Target value |
|----------|--------------|
| `DB_HOST` | `10.77.0.1` |
| `DB_PORT` | `5432` |
| `DB_DATABASE` | `vividworks_staging_db` |
| `DB_USERNAME` | `vividworks_staging_app` |
| `DB_PASSWORD` | from secret store (not in git) |
| `DB_SSLMODE` | `require` (staging test — see WireGuard spec §9.1) |

Document Supabase `DB_*` / `DB_URL` for **existing** staging in a rollback runbook entry (secret manager version id — **NOT VERIFIED** Coolify identifier).

### 11.2 Hostname / routing (**NOT VERIFIED**)

| Item | Status |
|------|--------|
| Test service Coolify UUID / name | **NOT VERIFIED** |
| Test hostname (e.g. `api-staging-centralpg-test.vividworks.my` or internal ingress) | **NOT VERIFIED** — **OWNER DECISION REQUIRED** |
| Whether n8n callbacks can target test hostname | **NOT VERIFIED** |

---

## 12. Application connectivity test

Run against the **test service endpoint only** — **not** `api-staging.vividworks.my` unless owner has explicitly repointed DNS (which is **discouraged** during dry-run).

```bash
# Placeholder — use verified test hostname from §11.2
curl -sS "https://<STAGING_CENTRALPG_TEST_HOST>/api/health"
```

### 12.1 Verify database identity inside test container

Use Laravel config (reads env from Coolify secrets) — **no passwords on command line**:

```bash
php artisan db:show
php artisan tinker --execute="
  \$r = \\DB::selectOne('select current_database() as db, current_user as usr, inet_server_addr()::text as srv');
  echo \$r->db.PHP_EOL.\$r->usr.PHP_EOL.\$r->srv;
"
```

**Expected (Central PG via WireGuard):**

| Field | Expected |
|-------|----------|
| `current_database()` | `vividworks_staging_db` |
| `current_user` | `vividworks_staging_app` |
| `inet_server_addr()` | `10.77.0.1` (hub WG address PostgreSQL listens on) |

**Failure indicators:** database name still Supabase-related; server addr not `10.77.0.1` → stop tests — likely hitting wrong service or env.

### 12.2 TLS note (staging test vs production)

- Dry-run: `sslmode=require` — encryption only (WireGuard spec §9.1).
- Production cutover: requires `verify-full` + trusted CA — **not** satisfied by WireGuard alone.

---

## 13. CRUD and application smoke tests

| Area | Test | F1 | I1 | I2 |
|------|------|----|----|-----|
| Health | `GET /api/health` on **test host** (§11.2) | ✓ | ✓ | ✓ |
| F1 | Design generation + callback chain (policy allowing) | ✓ | — | — |
| I1 | `POST /api/register` (test inbox) | — | ✓ | — |
| I1 | Login + token | — | ✓ | — |
| I2 | Tenant/project APIs if exposed on staging | — | — | ✓ **if routes deployed** |

**n8n (Step 14):** optional W2 callback to **test host** only — not `api-staging` unless explicitly configured.

---

## 14. n8n workflow compatibility

| Workflow | DB impact | Test |
|----------|-----------|------|
| W1 Design Agent | None direct | HTTP smoke if F1 invoked |
| W2 Async | Callback → Laravel → DB | Run once against **test API host** on Central PG only if callback URL repointed — **NOT VERIFIED** |
| Supabase nodes | **None** (Phase 1) | N/A |

n8n **internal DB** unchanged — out of scope.

---

## 15. Data integrity comparison

Re-run §4 queries on Central PG; diff against `pre-migration-counts.csv`.  
Spot-check hashes:

```sql
SELECT MAX(id) FROM public.migrations;
SELECT COUNT(DISTINCT project_id) FROM public.generations;
```

Acceptance: **exact match** on counts for all business tables.

---

## 16. Rollback procedure

| Step | Action |
|------|--------|
| 1 | **Destroy or disable** Central-PG test Coolify service only — **do not** change existing `api-staging` Supabase config |
| 2 | Confirm `https://api-staging.vividworks.my/api/health` still hits Supabase-backed staging |
| 3 | Row counts on Supabase unchanged if test service was isolated (no dual-write) |
| 4 | Retain Central PG `vividworks_staging_db` for forensics or drop after owner approval |
| 5 | Document incident in A4.x-style ops note |

Supabase project remains **source of truth** until owner declares cutover complete.

---

## 17. Acceptance criteria (staging dry-run)

| # | Criterion |
|---|-----------|
| A1 | WireGuard stable ≥24h including handshake |
| A2 | Restore completes without error |
| A3 | 12 migrations + full table set present |
| A4 | Row counts match pre-migration baseline |
| A5 | `vividworks_staging_app` can read/write required tables |
| A6 | F1 tests pass on **test service** connected to Central PG |
| A11 | `current_database()` / `inet_server_addr()` match §12.1 on test container |
| A7 | I1 staging register/login pass **if** staging API already enabled |
| A8 | I2 data visible if stitch branch routes use tenant/project models |
| A9 | Off-host backup of Supabase + Central PG post-restore verified restorable |
| A10 | Rollback drill completed once |

---

## Appendix A — Migration parity matrix (verified 3 Dec 2026)

| Phase | Migration | stitch `development-stitch` | platform `main` | vividworks-site `main` | Staging Supabase | Prod Supabase |
|-------|-----------|---------------------------|-----------------|------------------------|------------------|---------------|
| F1 | `2026_10_25_000000_create_inquiries_table` | Yes | Yes | Yes | Applied | Applied |
| F1 | `2026_11_16_130000_create_generations_table` | Yes | Yes | Yes | Applied | Applied |
| F1 | `2026_11_16_130100_create_generation_attempts_table` | Yes | Yes | Yes | Applied | Applied |
| F1 | `2026_11_20_060000_create_generation_contexts_table` | Yes | Yes | Yes | Applied | Applied |
| F1 | `2026_11_22_110000_f1_mock_async_lifecycle` | Yes | Yes | Yes | Applied | Applied |
| I1 | `2026_11_27_130000_create_users_table` | Yes | Yes | Yes | Applied | **Not applied** |
| I1 | `2026_11_27_130100_create_password_reset_tokens_table` | Yes | Yes | Yes | Applied | **Not applied** |
| I1 | `2026_11_27_130200_create_personal_access_tokens_table` | Yes | Yes | Yes | Applied | **Not applied** |
| I2 | `2026_12_01_100000_create_tenants_table` | Yes | **No** | **No** | Applied | **Not applied** |
| I2 | `2026_12_01_100100_create_tenant_memberships_table` | Yes | **No** | **No** | Applied | **Not applied** |
| I2 | `2026_12_01_100200_create_subscriptions_table` | Yes | **No** | **No** | Applied | **Not applied** |
| I2 | `2026_12_01_100300_create_projects_table` | Yes | **No** | **No** | Applied | **Not applied** |

**Canonical source:**

| Environment | SoT |
|-------------|-----|
| **Staging deploy / dry-run** | `haizamk/stitch-vividworks` @ `vividworks/development-stitch` (**VERIFIED** 12 files) |
| **Production target (after merge)** | `haizamk/vividworks-platform` `main` + I2 PR (**PENDING**) |
| **Documentation / marketing** | `khairul-haizam/vividworks-site` — sync I2 via merge from platform/stitch (**PENDING**) |

---

## Appendix B — Production migration order (ALL scope — future, not this runbook)

1. Merge I2 migrations → `vividworks-platform` `main`.  
2. WireGuard production peer.  
3. Restore production Supabase `public` to `vividworks_production_db` (F1 only today; I1/I2 schema via `artisan migrate` **or** second restore after staging proven).  
4. Identity Gate satisfied → enable prod I1 routes.  
5. I2 data migration / backfill per product plan.  
6. Owner cutover acceptance → switch `DB_*`; monitor; keep Supabase rollback window.

**Do not deploy I1/I2 to production during staging dry-run.**

---

## Appendix C — Exclusions (unchanged)

Coolify internal DB; n8n internal DB; Firebase accounting; marketing file inquiries; VividAI DB until discovered.

---

## Appendix D — Outstanding / NOT VERIFIED

| Item | Evidence needed |
|------|-----------------|
| Staging/production VPS public IPs | Cloudflare DNS content / `curl ifconfig.me` from host |
| Coolify running git SHA | Coolify deployment UI |
| OVH bucket name/region | Owner provisioning |
| Exact Supabase pooler URL for dumps | Staging secret store |
| Staging Laravel env variable names | Coolify read-only |
| Central-PG test Coolify service name / UUID | Coolify UI |
| Test API hostname | Owner DNS / Coolify domains |

---

## Appendix E — Statement of execution boundary (Phase 3.1)

Phase 3.1 revised this runbook only. No infrastructure, database, network, Coolify, or application configuration was changed.

---

## Risks

| Risk | Mitigation |
|------|------------|
| Dump missing grants | Step 9 explicit SQL |
| RLS blocks app role | Owner posture in Step 10 |
| Stitch/platform drift | Appendix A before prod |
| Dry-run hits Supabase staging | Use isolated test service; never repoint `api-staging` during dry-run |
| Wrong restore owner | Use `vividworks_migration` + §6.3 handoff to `vividworks_staging_app` |

**Next phase:** Phase 4 — execute WireGuard + staging dry-run Steps 1–17 under change window; **no production cutover**.