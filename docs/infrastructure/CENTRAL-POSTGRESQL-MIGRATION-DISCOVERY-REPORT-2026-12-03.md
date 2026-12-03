# Central PostgreSQL Migration — Phase 1 Discovery Report

**Date (UTC):** 3 December 2026  
**Mode:** STRICT READ-ONLY (no server changes, no Supabase mutation, no secret disclosure)  
**Owner:** Khairul  
**Baseline reference:** [`CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md`](./CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md)  
**Prepared by:** Cursor Cloud Agent (Supabase MCP inventory, n8n MCP workflow scan, `vividworks-site` repo audit)

---

## 1. Executive summary

| Metric | Result | Confidence |
|--------|--------|------------|
| Supabase projects in linked organization | **2** | **VERIFIED** (Supabase `list_projects`) |
| Additional Supabase projects (ecosystem) | **0 observed** in that org | **VERIFIED** for org scope; other accounts **NOT ACCESSIBLE** |
| Applications with **confirmed** Supabase Postgres dependency | **2** (Laravel staging + Laravel production) | Staging **VERIFIED** (live schema); prod **PARTIALLY VERIFIED** (live schema + historical A4.39 docs) |
| Applications with **optional** Postgres (not necessarily Supabase) | Marketing Node API (`DATABASE_URL`) | Prod uses **file** (**VERIFIED** MKT-04); preview optional PG **INVESTIGATE** |
| n8n workflows using Supabase nodes | **0** of 4 workflows | **VERIFIED** |
| n8n ↔ Supabase data path | **None** (HTTP to Laravel / OpenRouter only) | **VERIFIED** |
| Supabase JS SDK / `SUPABASE_*` in `vividworks-site` | **Not present** | **VERIFIED** |
| VividAI standalone application DB (separate from n8n) | **Not discovered** in repos / Supabase org | **NOT ACCESSIBLE** / **ASSUMED** none beyond Laravel |
| Central PostgreSQL (`vps-7e8bbcdf`) | Ready, localhost-only, **no consumers** | Per baseline audit **VERIFIED** |

**Bottom line:** The migration inventory is **small and centred on two Supabase Postgres projects** (`vividworks-staging`, `vividworks-production`) consumed by **Laravel over standard `pgsql`/`DATABASE_URL`**. Platform features (Auth, Storage, Realtime, Edge Functions) are **unused or empty**. n8n is an **orchestration layer**, not a Supabase client. The highest complexity is **schema drift** (staging I2 tenant tables applied in DB but absent from `vividworks-site` `main` migrations), **RLS posture**, **PostgreSQL 17 → 18**, and **future connectivity** to Central PG — not Supabase-specific services.

---

## 2. Complete Supabase project inventory

### 2.1 Projects (**VERIFIED** — Supabase API, 3 Dec 2026)

| Name | Project ref | Environment role | Region | PG engine (hosted) | Status | DB host pattern |
|------|-------------|------------------|--------|------------------|--------|-----------------|
| `vividworks-staging` | `tnvjesekmmnvbfevlwmd` | Staging | `ap-northeast-1` | **17.11.0.019** | ACTIVE_HEALTHY | `db.tnvjesekmmnvbfevlwmd.supabase.co` |
| `vividworks-production` | `ihjmwiytiqajejnnvroi` | Production | `ap-northeast-1` | **17.12.0.002** | ACTIVE_HEALTHY | `db.ihjmwiytiqajejnnvroi.supabase.co` |

**Database size (logical, SQL):**

| Project | Size | Confidence |
|---------|------|------------|
| `vividworks-staging` | **~12 MB** | **VERIFIED** |
| `vividworks-production` | **~11 MB** | **VERIFIED** |

**Central PostgreSQL destination (not a Supabase project):** PostgreSQL **18.6**, `127.0.0.1:5432` only — see baseline audit. **NOT APPLICABLE** to this inventory table except as migration target.

### 2.2 Projects not found

| Expected? | Finding |
|-----------|---------|
| Separate “VividAI” Supabase project | **NOT ACCESSIBLE** — no third project in org |
| Khairul Fresh Accounting on Supabase | **EXCLUDE** — owner rule: Firebase (**ALREADY ELSEWHERE**) |
| Coolify internal Postgres | **EXCLUDE** — not Supabase |

---

## 3. Application-to-database dependency matrix

| Application / workload | Host / URL (documented) | DB provider | Supabase project | Connection method | Env var names (values **not** listed) | Confidence |
|------------------------|-------------------------|-------------|------------------|-------------------|----------------------------------------|------------|
| **Laravel API staging** | `api-staging.vividworks.my` — Coolify / Monalisa VPS | Supabase Postgres | `vividworks-staging` | Laravel `pgsql` driver | `DB_CONNECTION`, `DB_URL`, `DATABASE_URL`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_SSLMODE` (+ credential vars in `.env`) | **VERIFIED** (docs A4.x + live staging schema) |
| **Laravel API production** | `api.vividworks.my` — production API host | Supabase Postgres | `vividworks-production` | Laravel `pgsql` | Same as staging | **PARTIALLY VERIFIED** (live prod schema + A4.39; no runtime `.env` read this run) |
| **Marketing prod** (Node + Vite) | `vividworks.my` — `51.79.159.241` | **File volume** | None | `data/inquiries.json` | `DATABASE_URL` optional (unset in prod closure) | **VERIFIED** (MKT-04) |
| **Marketing preview** | `preview.vividworks.my` | File default | None unless configured | `server/store.js` | `DATABASE_URL`, `DATABASE_SSL` | **PARTIALLY VERIFIED** (code paths; preview env **NOT ACCESSIBLE**) |
| **Laravel `inquiries` table** (optional) | Same DB as Laravel when migrated | Shares Laravel DB | Staging/prod respectively | Eloquent | Via Laravel DB env | **VERIFIED** table exists on both Supabase projects; marketing prod **does not** use it today |
| **n8n W1** “VividAI - Design Agent” | `n8n.vividai.my` | None (stateless orchestration) | — | Webhooks + HTTP | Workflow credentials: OpenRouter, header auth (not DB) | **VERIFIED** |
| **n8n W2** async (draft) | `n8n.vividai.my` | None | — | HTTP → `api-staging.vividworks.my` callback | `VIVIDAI_*` on **Laravel** side | **VERIFIED** workflow graph |
| **n8n “My workflow”** (legacy packages) | `n8n.vividai.my` | None | — | OpenRouter HTTP | — | **VERIFIED** |
| **n8n internal DB** | n8n VPS | **Unknown** | — | n8n platform | Instance `DB_*` on server **NOT ACCESSIBLE** | **INVESTIGATE** |
| **`haizamk/stitch-vividworks`** (Coolify deploy source) | Staging image build | Assumed same as staging API | `vividworks-staging` | Laravel | Same DB vars | **ASSUMED** (HOST-LOCATION doc); repo not cloned |
| **`haizamk/vividworks-platform`** (private) | Not mapped in docs | **Unknown** | — | — | — | **INVESTIGATE** (no code search hits; private) |
| **Supabase Dashboard / CLI ops** | Human / agent | Both projects | Both | SQL migrations, backups | Operator credentials | **VERIFIED** staging migration history |

**Shared database dependencies:**

- **Laravel F1 + I1 (+ I2 on staging only)** share **one Postgres database per environment** (not split per microservice).
- **Marketing prod does not share** Supabase today.
- **n8n does not share** Supabase; persistence is **delegated to Laravel**.

---

## 4. Production / staging separation

| Dimension | Staging (`tnvjesekmmnvbfevlwmd`) | Production (`ihjmwiytiqajejnnvroi`) |
|-----------|--------------------------------|-------------------------------------|
| Laravel host | Coolify staging VPS | production API host |
| Public API URL | `api-staging.vividworks.my` | `api.vividworks.my` |
| Schema: F1 core tables | Present + **data** (e.g. 49 `generations`) | Present; rows largely **empty** at last audits |
| Schema: I1 (`users`, tokens) | Present + data | **Absent** per A4.39; **still absent** in live inventory |
| Schema: I2 (`tenants`, `projects`, …) | Present + data | **Absent** |
| Laravel migrations recorded in DB | **12** rows in `public.migrations` | **5** rows (F1 only) |
| Supabase CLI migration table | 2 entries (`f1_mock_async_lifecycle`, `grant_laravel_staging_public_ddl_i1`) | **Empty** (`list_migrations`) |
| n8n W2 callback target | Staging Laravel URL in workflow | **NOT APPLICABLE** (W2 unpublished) |

**Confidence:** Table-level **VERIFIED** via Supabase `list_tables` + SQL; host mapping **PARTIALLY VERIFIED** via ops docs (no SSH this run).

---

## 5. Database technical inventory

### 5.1 Schemas and tables (public)

**Production — VERIFIED**

| Table | RLS enabled | Rows (approx) |
|-------|-------------|---------------|
| `migrations` | yes | 5 |
| `inquiries` | yes | 0 |
| `generations` | yes | 0 |
| `generation_attempts` | yes | 0 |
| `generation_contexts` | yes | 0 |
| `callback_inbox` | yes | 0 |
| `generation_outbox` | yes | 0 |
| `generation_audit_events` | yes | 0 |
| `generation_reopens` | yes | 0 |

**Staging — VERIFIED** (includes production set plus I1/I2)

| Table | RLS enabled | Rows (approx) |
|-------|-------------|---------------|
| All F1 tables above | yes | Non-zero on F1 tables (e.g. `generations` 49) |
| `users` | **no** | 16 |
| `password_reset_tokens` | **no** | 1 |
| `personal_access_tokens` | **no** | 16 |
| `tenants` | **no** | 2 |
| `tenant_memberships` | **no** | 2 |
| `subscriptions` | **no** | 2 |
| `projects` | **no** | 3 |

**Views (non-public app):** Supabase platform views in `extensions`, `vault` only — **VERIFIED**. No app-defined views in `public`.

**Custom functions (`public`):** `rls_auto_enable()` — **VERIFIED** (Supabase-oriented; exposed via PostgREST per advisor).

### 5.2 Extensions installed (both projects) — **VERIFIED**

Application-relevant **installed** extensions:

- `plpgsql`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`

Many extensions are **available but not installed** (PostGIS, `vector`, `pg_cron`, etc.) — **NOT APPLICABLE** to current app schema.

### 5.3 RLS and roles — **VERIFIED** (staging/production SQL + advisors)

| Finding | Detail |
|---------|--------|
| RLS policies on `public` tables | **0 policies** (`policy_count = 0`) |
| F1 tables | RLS **enabled** with **no policies** → blocks anon/authenticated **if** PostgREST used without service role |
| I1/I2 staging tables | RLS **disabled** → exposed to Supabase API roles **if** keys used |
| Laravel path | Uses **direct Postgres role** via `DB_*` / URL — **not** Supabase client SDK (**VERIFIED** repo) |
| Notable roles | `postgres` (**bypassrls**), platform roles (`authenticator`, `supabase_*`) — **VERIFIED** on production catalog |

**Migration note:** RLS enablement without policies is a **Supabase-platform concern**; on Central PG with Laravel-only access, decision is **owner policy** (see Foundation Identity docs).

### 5.4 Auth, Storage, Realtime, Edge — **VERIFIED** unused for app logic

| Feature | Staging | Production | App dependency |
|---------|---------|------------|----------------|
| **Supabase Auth** (`auth.users`) | 0 users | (not queried; assumed 0) | **NOT APPLICABLE** — Laravel `users` in `public` |
| **Storage buckets** | 0 buckets | — | **NOT APPLICABLE** |
| **Edge Functions** | 0 | 0 | **NOT APPLICABLE** |
| **Realtime** | No app subscription in repo | — | **NOT APPLICABLE** |
| **RPC / PostgREST** | `rls_auto_enable` callable per advisor | Same pattern | **INVESTIGATE** hardening; Laravel does not call |

### 5.5 Triggers / cron

User-defined triggers on `public` tables: **none returned** in trigger query — **VERIFIED**.  
`pg_cron` not installed — **VERIFIED**. No Supabase scheduled jobs identified — **NOT APPLICABLE**.

### 5.6 Repo migration files vs live DB — **PARTIALLY VERIFIED**

| Source | Migrations in repo (`vividworks-site` `main`) | On staging DB | On production DB |
|--------|-----------------------------------------------|---------------|------------------|
| `laravel/database/migrations/*.php` | 8 files (through I1 tokens) | 12 rows — includes **4× `2026_12_01_*` I2** tables | 5 rows — F1 only |
| I2 tenant migrations | **Missing from audited `vividworks-site` tree** | **Applied on staging** | Not applied |

**Implication:** Staging schema may be ahead of `vividworks-site` `main` / deployed from `stitch-vividworks` or manual migrate — **INVESTIGATE** before cutover.

---

## 6. Supabase feature dependency analysis

| Supabase capability | Used by VividWorks / VividAI today? | Migrates by PG dump alone? | Notes |
|---------------------|-------------------------------------|----------------------------|-------|
| Managed Postgres | **Yes** | **Yes** (schema + data) | Primary migration surface |
| Connection pooler (Supavisor) | **Likely** (documented for staging backups) | Replace with app-side pooling / PgBouncer plan | **INVESTIGATE** Central PG connectivity |
| PostgREST / anon key | **Not in application code** | N/A if Laravel-only | RLS/no-policy state still matters if keys exist |
| Supabase Auth | **No** (0 auth users) | N/A | Laravel Sanctum/session |
| Storage | **No buckets** | N/A | |
| Realtime | **No** | N/A | |
| Edge Functions | **None deployed** | N/A | |
| Vault / `rls_auto_enable` | Platform helper | Drop or replicate consciously | Minor |
| Dashboard backups / PITR | Operational | Replace with Central PG backup policy | **Owner approval** |
| IPv6-only direct DB host | Observed issue on staging backup path | Plan IPv4/VPN/tunnel | A4.45 note |

**Conclusion:** Migration is **predominantly standard PostgreSQL**, not a Supabase feature port — **VERIFIED**.

---

## 7. n8n internal database vs external Supabase

### 7.1 Workflows on `n8n.vividai.my` — **VERIFIED** (4 workflows)

| Workflow | Active | Supabase / Postgres nodes? | External persistence |
|----------|--------|----------------------------|----------------------|
| VividAI - Design Agent (W1) | yes | **No** — webhook, code, HTTP (OpenRouter, media) | None |
| VividAI - Design Agent (Async) (W2) | no | **No** — HTTP to staging Laravel callback | Laravel → Supabase **indirectly** |
| TEMP - Auth Probe | no | **No** | None |
| My workflow (legacy package demos) | yes | **No** — OpenRouter HTTP | None |

**Workflow search** for name/text `supabase`: **0 matches** — **VERIFIED**.

### 7.2 Credentials — **VERIFIED** (names only)

| Credential name | Type | Used in workflow graph? |
|-----------------|------|-------------------------|
| Postgres account | `postgres` | **No** workflow node references observed |
| OpenRouter / HTTP auth / GitHub / Netlify | various | W1 / legacy flows |

### 7.3 n8n internal database — **INVESTIGATE**

| Item | Status |
|------|--------|
| Engine (SQLite vs Postgres vs MySQL) | **NOT ACCESSIBLE** — requires n8n VPS env or compose read |
| “Postgres account” credential | May be **unused**, or used outside exported workflows, or for **n8n’s own DB** | **INVESTIGATE** |
| Migration to Central PG | Owner rule: **do not auto-migrate n8n internal DB** | **EXCLUDE** unless separately approved |

**Classification:** n8n **external** Supabase dependency = **none**; **indirect** via Laravel only when W2/callback paths run.

---

## 8. Hosting and connection mapping

```text
                    ┌─────────────────────────────────────┐
                    │  Supabase ap-northeast-1            │
                    │  vividworks-staging (tnvjesek…)       │
                    │  vividworks-production (ihjmwiy…)   │
                    └──────────────▲──────────────────────┘
                                   │ Postgres TLS (Laravel pgsql)
              ┌────────────────────┴────────────────────┐
              │                                         │
   ┌──────────┴──────────┐                 ┌───────────┴──────────┐
   │ Coolify staging VPS   │                 │ production API host production     │
   │ api-staging.*         │                 │ api.vividworks.my    │
   │ stitch-vividworks img │                 │ health-first Laravel │
   └───────────────────────┘                 └──────────────────────┘

   ┌───────────────────────┐                 ┌──────────────────────┐
   │ Marketing VPS         │                 │ n8n VPS              │
   │ vividworks.my         │                 │ n8n.vividai.my       │
   │ inquiries: file       │                 │ no Supabase nodes      │
   └───────────────────────┘                 └──────────┬───────────┘
                                                          │ HTTP
                                                          ▼
                                               (W2 → staging Laravel only)

   ┌───────────────────────┐
   │ Central PG (planned)    │
   │ vps-7e8bbcdf :5432    │
   │ localhost only today  │
   └───────────────────────┘
```

| Connection | Protocol | Verified? |
|------------|----------|-----------|
| Laravel → Supabase | PostgreSQL (`DB_URL` / `DATABASE_URL`) | **PARTIALLY VERIFIED** |
| Marketing → Postgres | Optional `DATABASE_URL` | Prod **off** |
| n8n → Laravel | HTTPS + header tokens (`VIVIDAI_CALLBACK_TOKEN` etc.) | **VERIFIED** in repo config names |
| Browser → Supabase | None in `vividworks-site` | **VERIFIED** no SDK |

---

## 9. Migration classification

| Workload | Class | Rationale |
|----------|-------|-----------|
| Supabase `vividworks-staging` | **MIGRATE** | Confirmed Laravel staging DB; owner-intended Central PG destination |
| Supabase `vividworks-production` | **MIGRATE** | Confirmed Laravel production DB |
| Laravel staging app | **MIGRATE** (with its DB) | Same cutover unit |
| Laravel production app | **MIGRATE** (with its DB) | Same cutover unit |
| Marketing prod inquiries | **EXCLUDE** (from Supabase) | File storage — **ALREADY ELSEWHERE** |
| Marketing optional Postgres | **INVESTIGATE** | Only if `DATABASE_URL` set on preview/future prod |
| n8n workflows | **EXCLUDE** | No Supabase dependency |
| n8n internal database | **INVESTIGATE** | Provider unknown; **not** auto-migrate |
| Coolify local Postgres | **EXCLUDE** | Owner rule |
| Khairul Fresh Accounting | **ALREADY ELSEWHERE** | Firebase |
| `vividworks-platform` private repo | **INVESTIGATE** | May duplicate Laravel; not audited |
| Supabase org (dashboard, pooler, keys) | **MIGRATE** off after DB cutover | Decommission phase, not Phase 1 |

---

## 10. Migration complexity and risks

| Risk | Severity | Confidence | Mitigation direction |
|------|----------|------------|----------------------|
| PG **17 → 18** (Supabase → Central) | Medium | **VERIFIED** versions | Plan `pg_dump`/`pg_restore` test; extension compatibility check |
| **Schema drift** (I2 on staging DB, not in `vividworks-site` `main`) | High | **VERIFIED** | Reconcile `stitch-vividworks` / platform repo before migrate |
| **RLS enabled, zero policies** on F1 tables | Medium (Supabase API exposure) | **VERIFIED** | Laravel-only on Central PG; deny PostgREST or drop RLS |
| **I1 tables RLS off** on staging | Medium | **VERIFIED** | Policy decision before any anon key use |
| **Connectivity** Central PG localhost-only | High (blocker) | **VERIFIED** | Separate approved network plan |
| **IPv6-only** direct DB hostname from some networks | Medium | **PARTIALLY VERIFIED** (A4.45) | Tunnel / pooler replacement |
| **Zero-downtime** cutover Laravel + F1 | Medium | **ASSUMED** | Blue/green `DATABASE_URL`, maintenance window |
| **Prod empty vs staging data** | Low for prod migrate | **VERIFIED** | Still require prod schema parity before I1 prod |
| n8n execution history on internal DB | Low | **INVESTIGATE** | Out of scope unless owner expands |

---

## 11. Recommended migration sequence (planning only — not execution)

1. **Owner / lead review** of this report + baseline constraints (no connectivity yet).
2. **Schema source-of-truth audit** — align `vividworks-site`, `stitch-vividworks`, `vividworks-platform`, and staging DB migration list.
3. **Connectivity Phase** (separate approval) — how production API host and Coolify reach `139.99.107.238` (tunnel, VPN, allowlist).
4. **Central PG provisioning** — roles, databases (`staging` / `production` or single with schemas — **owner decision**), backups, monitoring.
5. **Staging logical migration** — `pg_dump` from `vividworks-staging` → restore to Central PG → point staging Laravel → regression (I1, F1, n8n callback).
6. **Production schema migration** — F1 first (matches current prod), then I1 when approved (identity gate).
7. **Marketing** — only if decision to consolidate `inquiries` into Postgres; otherwise remain file-backed (**EXCLUDE**).
8. **Supabase decommission** — remove keys, cancel projects after rollback window.
9. **n8n internal DB** — only if separately scoped; **do not** bundle with app DB migrate.

---

## 12. Missing information and access blockers

| Gap | Impact | Needed access |
|-----|--------|----------------|
| Production Laravel `.env` / Coolify secrets | Confirm exact `DB_*` username, SSL, pooler URL | production API host or Coolify read-only |
| Preview marketing `DATABASE_URL` | Know if preview uses Supabase | Coolify / preview env |
| `haizamk/vividworks-platform` code | Tenant migrations, deploy truth | Repo clone |
| `stitch-vividworks` branch `vividworks/development-stitch` | Staging image DB config | Repo clone / image inspect |
| n8n instance `DB_TYPE` / compose | Internal DB provider | n8n VPS SSH read-only |
| “Postgres account” n8n credential target | Unused vs internal DB | n8n credential metadata (no secret values) |
| Separate VividAI repos outside GitHub `haizamk` | Broader ecosystem | Owner inventory |
| Supabase projects in **other** orgs/accounts | Hidden dependencies | Owner confirmation |
| Live production `migrate:status` | Prod parity | SSH artisan read-only |

---

## 13. Items requiring owner approval

1. **Network path** from app hosts to Central PostgreSQL (before any `listen_addresses` change — per baseline).
2. **One database vs two** on Central PG (staging vs production isolation).
3. **RLS strategy** after leaving Supabase (drop vs policies vs Laravel-only network).
4. **I2 tenant schema** — promote to production timeline vs migrate staging-only first.
5. **PostgreSQL 18** as sole target (accept dump upgrade from 17).
6. **Marketing `inquiries`** — remain file, join Laravel DB, or separate DB.
7. **Supabase project decommission** timing and backup retention.
8. **Whether to audit/migrate n8n internal Postgres** (default **no**).

---

## 14. Environment variable reference (names only)

### Marketing (Node API package in `vividworks-site`)

- `DATABASE_URL`, `DATABASE_SSL`, `ADMIN_TOKEN`, `PORT`, `API_PORT` <!-- pragma: allowlist secret -->

### Laravel (`laravel/.env.example`)

- Database: `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_SSLMODE`, `DB_URL`, `DATABASE_URL`, plus credential vars documented in `.env.example` (not repeated here)
- Integration tokens: see `laravel/.env.example` (`ADMIN_TOKEN`, `VIVIDAI_*`) <!-- pragma: allowlist secret -->
- Mail: `MAIL_*`, `RESEND_*` (transactional — **not** Supabase)

### Not observed in `vividworks-site`

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — **VERIFIED absent**

---

## 15. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-12-03 | Phase 1 read-only discovery complete |

**Next step (after owner review):** Phase 2 — **Connectivity & schema reconciliation plan** (still read-only until approved), including `stitch-vividworks` / production API host evidence and dry-run dump sizing from app hosts.

**STOP:** No migration, connectivity, or configuration changes performed in this phase.