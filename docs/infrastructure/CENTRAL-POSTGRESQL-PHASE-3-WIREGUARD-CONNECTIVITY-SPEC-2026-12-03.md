# Central PostgreSQL — WireGuard Connectivity Implementation Specification

**Version:** 1.1  
**Date (UTC):** 3 December 2026  
**Phase:** 3 / 3.1 — specification only  
**Owner-approved architecture (this phase):** WireGuard **hub-and-spoke** VPN; off-host backups; migration scope **ALL (F1 + I1 + I2)** for eventual production target  
**Status:** **No infrastructure changes executed** in this document’s preparation  

**References:** [Baseline](./CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md), [Discovery](./CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md), [Phase 2](./CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md)

### Document control

| Version | Date (UTC) | Summary |
|---------|------------|---------|
| 1.0 | 2026-12-03 | Initial Phase 3 specification |
| 1.1 | 2026-12-03 | Phase 3.1: restore/ownership model; hub-and-spoke clarity; `AllowedIPs`; TLS staging vs production; `vividworks_migration` in `pg_hba` |

---

## 1. Scope

| In scope | Out of scope (unless separately approved) |
|----------|------------------------------------------|
| WireGuard between Central PG and Laravel hosts | Public `5432` exposure to Internet |
| Private PostgreSQL access for `vividworks_staging_db` / `vividworks_production_db` | Coolify internal DB, n8n internal DB, Firebase accounting |
| Future `listen_addresses` / UFW / `pg_hba` plan | Marketing VPS (`51.79.159.241`) — file inquiries, not DB client today |

---

## 2. Verified facts vs assumptions

| Item | Label |
|------|--------|
| Central PG `vps-7e8bbcdf`, `139.99.107.238`, PG 18.6, `127.0.0.1:5432` | **VERIFIED** (baseline audit) |
| Staging API on Monalisa/Coolify VPS (`api-staging.vividworks.my`) | **VERIFIED** (ops docs) |
| Production API on Proxmox guest (`api.vividworks.my`) | **VERIFIED** (ops docs) |
| Marketing prod `51.79.159.241` — separate from Laravel DB hosts | **VERIFIED** (MKT-04) |
| n8n `n8n.vividai.my` — no direct Postgres to Supabase | **VERIFIED** (Phase 1) |
| Monalisa / production API host **public egress IPs** for WireGuard endpoint | **NOT VERIFIED** (need Cloudflare grey-cloud or host `curl`) |
| Operator-managed laptop / bastion as WG peer | **ASSUMED** (recommended) |

---

## 3. Proposed WireGuard topology

**Hub-and-spoke** on a dedicated **`10.77.0.0/24`** overlay:

- **Hub:** Central PostgreSQL (`10.77.0.1`) — only peer that terminates PostgreSQL.
- **Spokes:** staging Laravel, production Laravel, and ops/bastion — each peer connects **only to the hub** (UDP WireGuard).
- **No requirement** for spoke-to-spoke WireGuard routes (staging ↔ production ↔ ops).

The hub is a single point of failure for DB connectivity; mitigation is documented rollback to Supabase (§13).

```mermaid
flowchart TB
  subgraph overlay["VividWorks DB VPN 10.77.0.0/24 — hub-and-spoke"]
    HUB["Central PG hub\nvps-7e8bbcdf\n10.77.0.1"]
    STG["Staging Laravel spoke\nMonalisa/Coolify\n10.77.0.2"]
    PRD["Production Laravel spoke\nprod API host\n10.77.0.3"]
    OPS["Ops/bastion spoke\n10.77.0.254"]
  end
  HUB <-->|UDP WG| STG
  HUB <-->|UDP WG| PRD
  HUB <-->|UDP WG| OPS
  STG -.->|TCP 5432 via hub only| HUB
  PRD -.->|TCP 5432 via hub only| HUB
  OPS -.->|TCP 5432 via hub only| HUB
```

**Design notes:**

- **UDP port** for WireGuard: default `51820` on each peer (configurable per host; document in peer inventory).
- **Spoke `AllowedIPs`:** route **only** `10.77.0.1/32` (hub WG address) through the tunnel — **not** `10.77.0.0/24`, **not** `0.0.0.0/0` (avoids implicit spoke-to-spoke routing via hub NAT).
- **Hub `AllowedIPs`:** one `/32` per spoke (`10.77.0.2`, `10.77.0.3`, `10.77.0.254`).
- **Central PG** terminates DB connections on `wg0` at `10.77.0.1`; PostgreSQL listens on loopback + WG (see §8).

---

## 4. Peer inventory (proposed)

| Peer ID | Role | Host identity | Public endpoint | WG IP | DB client? |
|---------|------|---------------|-----------------|-------|------------|
| `central-pg` | PostgreSQL 18.6 | OVH `vps-7e8bbcdf` | `139.99.107.238:51820` | `10.77.0.1/32` | **Server** |
| `staging-laravel` | Laravel staging (Coolify) | Monalisa VPS | `STAGING_PUBLIC_IP:51820` **NOT VERIFIED** | `10.77.0.2/32` | **Yes** → staging DB |
| `production-laravel` | Laravel prod | Proxmox production API guest | `PROD_PUBLIC_IP:51820` **NOT VERIFIED** | `10.77.0.3/32` | **Yes** → production DB |
| `ops-bastion` | Migrations, `pg_dump`, restore | Operator workstation or jump host | Dynamic or static | `10.77.0.254/32` | **Yes** (break-glass tasks) |

**Excluded from initial overlay (re-evaluate if requirements change):**

| Host | Reason |
|------|--------|
| Marketing VPS `51.79.159.241` | No Supabase/`DATABASE_URL` in prod closure |
| n8n VPS | HTTP to Laravel only |
| Coolify **internal** Postgres | Owner exclude |

---

## 5. Private IP allocation

| Network | CIDR | Use |
|---------|------|-----|
| `vividworks-db-vpn` | `10.77.0.0/24` | WireGuard hub-and-spoke overlay |

Reserved:

- `.1` — Central PG  
- `.2` — Staging Laravel  
- `.3` — Production Laravel  
- `.4`–`.99` — Future peers (PgBouncer sidecar, read replica, monitoring)  
- `.254` — Ops/bastion  

---

## 6. Tunnel routing and AllowedIPs

Each spoke has **one** WireGuard `[Peer]` block: public `Endpoint` = hub (`139.99.107.238:51820`), `AllowedIPs = 10.77.0.1/32`.  
The hub has **one `[Peer]` block per spoke** with that spoke’s WG IP as `AllowedIPs` (examples below).

| Peer | AllowedIPs on **hub** (`central-pg`) config | AllowedIPs on **spoke** config | Spoke-to-spoke WG? |
|------|--------------------------------------------|--------------------------------|--------------------|
| `staging-laravel` (`10.77.0.2`) | `10.77.0.2/32` | `10.77.0.1/32` | **No** |
| `production-laravel` (`10.77.0.3`) | `10.77.0.3/32` | `10.77.0.1/32` | **No** |
| `ops-bastion` (`10.77.0.254`) | `10.77.0.254/32` | `10.77.0.1/32` | **No** |

**Bootstrap note:** optionally add hub public IP `/32` to spoke `AllowedIPs` only during initial key exchange — remove after `wg0` is stable (**owner hardening choice**).

**Persistent keepalive:** `25` seconds on spokes behind NAT (staging/production VPS **likely** NAT — **ASSUMED**).

---

## 7. DNS / private endpoint strategy

| Approach | Recommendation |
|----------|----------------|
| **Primary** | Laravel `DB_HOST=10.77.0.1` (WG IP of Central PG) — no DNS dependency |
| **Optional** | Internal DNS name `central-pg.vividworks.internal` → `10.77.0.1` on each peer via `/etc/hosts` or private DNS — **owner decision** |
| **Do not** | Publish DB hostname on public DNS |

**Connection string pattern (placeholders only):**

```text
postgresql://vividworks_staging_app:<PASSWORD>@10.77.0.1:5432/vividworks_staging_db?sslmode=require
```

Laravel `.env`:

```text
DB_HOST=10.77.0.1
DB_PORT=5432
DB_DATABASE=vividworks_staging_db
DB_USERNAME=vividworks_staging_app
DB_SSLMODE=require
```

(Or equivalent `DB_URL` / `DATABASE_URL` — **never commit real passwords**.)

---

## 8. PostgreSQL access over private interface (future implementation plan)

**Current (VERIFIED):** `listen_addresses = 'localhost'` (baseline).  
**Target (not applied):**

### 8.1 `postgresql.conf` (Central PG — future)

```ini
listen_addresses = 'localhost,10.77.0.1'
port = 5432
ssl = on
```

**Do not** bind `0.0.0.0` or `139.99.107.238` unless explicitly abandoned in favour of WG-only access.

### 8.2 `pg_hba.conf` (future — illustrative)

```text
# Local socket (peer auth)
local   all             postgres                                peer
hostssl vividworks_staging_db    vividworks_staging_app    10.77.0.2/32    scram-sha-256
hostssl vividworks_staging_db    vividworks_migration      10.77.0.254/32  scram-sha-256
hostssl vividworks_production_db vividworks_production_app 10.77.0.3/32    scram-sha-256
hostssl vividworks_production_db vividworks_migration      10.77.0.254/32  scram-sha-256
# vividworks_migration: staging DB only from ops; no cross-DB login unless owner extends pg_hba
# Remote LOGIN as postgres superuser: disabled (prefer local socket + peer on hub)
# Reject all other remote
host    all             all             0.0.0.0/0               reject
```

### 8.3 UFW (future — illustrative)

| Rule | Action |
|------|--------|
| `51820/udp` | Allow from staging/prod public IPs (or anywhere if keys-only WG — **owner hardening choice**) |
| `5432/tcp` | **Deny** on public interface `eth0` |
| `5432/tcp` on `wg0` | Allow from `10.77.0.0/24` only |

**Public port 5432 remains closed** per baseline until owner approves a different model.

---

## 9. TLS requirements (tunnel vs transport vs identity)

Three layers must **not** be conflated:

| Layer | What it protects | Staging dry-run | Production cutover target |
|-------|------------------|-----------------|---------------------------|
| **WireGuard** | UDP tunnel between peers (ChaCha20-Poly1305) | Required | Required |
| **PostgreSQL TLS** | TCP payload encryption (`hostssl` + client TLS) | Required | Required |
| **PostgreSQL identity** | Server cert trust + hostname/SAN match (`verify-full`) | **Not required** for first connectivity test | **Required** before production cutover |

**WireGuard active does not satisfy PostgreSQL certificate identity verification.**

### 9.1 Initial staging / connectivity test

- Client: `sslmode=require` (or Laravel `DB_SSLMODE=require`).
- **Effect:** encrypts the PostgreSQL session; **does not** validate server certificate or hostname.
- **Limitation:** vulnerable to MITM on the WG interface if a rogue server were reachable at `10.77.0.1` with a different cert — acceptable only for a **controlled** dry-run window.

### 9.2 Production readiness

Before production cutover:

| Item | Requirement |
|------|-------------|
| CA | Trusted internal CA or public CA (**OWNER DECISION REQUIRED** for PKI model) |
| Server cert | Issued for PostgreSQL on Central PG; `ssl = on` |
| Subject / SAN | Matches name clients use for verification |
| Laravel | `sslmode=verify-full` plus libpq CA trust file parameter (see PostgreSQL JDBC/libpq TLS docs) <!-- pragma: allowlist secret --> |
| Private IP clients | Prefer **`central-pg.vividworks.internal` → `10.77.0.1`** (§7) with SAN including that DNS name — raw IP in `verify-full` fails hostname check unless cert carries IP SAN (**OWNER DECISION REQUIRED**) |
| Cutover gate | **Do not** proceed to production until identity verification is implemented and tested |

Generate server cert and CA material during implementation phase (not in Phase 3 / 3.1).

Supabase pooler TLS: N/A after cutover.

---

## 10. Database and role architecture (planned — not created)

### 10.1 Runtime vs migration roles

| Database | Runtime role (Laravel / PHP-FPM) | Migration role (restore / DDL windows) |
|----------|----------------------------------|----------------------------------------|
| `vividworks_staging_db` | `vividworks_staging_app` | `vividworks_migration` (staging DB only) |
| `vividworks_production_db` | `vividworks_production_app` | `vividworks_migration` (production DB only when owner opens window) |

**Runtime role — `vividworks_staging_app` / `vividworks_production_app`:**

- Laravel application CRUD and migrations **at runtime** only via normal app permissions (not superuser).
- **Must not** be the default `pg_restore` operator or hold broad `CREATE` on database outside approved grants.
- **Must not** be used by PHP-FPM with privileges intended for break-glass restore.

**Migration role — `vividworks_migration`:**

- Used for `pg_restore`, ownership correction, and explicit GRANT scripts during approved windows.
- **LOGIN** allowed from ops spoke (`10.77.0.254`) only in illustrative `pg_hba` (§8.2); **not** from staging/production app subnets unless owner changes policy.
- **No default access** to `vividworks_production_db` until production migration window — separate credentials and `pg_hba` lines per database.
- **Not** configured in Coolify / PHP-FPM env.

**Local superuser:**

- `postgres` OS service account — local socket / break-glass on hub; **no** remote `postgres` LOGIN over WG.

### 10.2 Ownership model (database, schema, objects)

| Concept | Intended owner (proposal) | Notes |
|---------|-------------------------|--------|
| **Database** | `vividworks_migration` | `CREATE DATABASE ... OWNER vividworks_migration` — **OWNER DECISION REQUIRED** if DBA prefers `postgres` until handoff |
| **Schema `public`** | `vividworks_migration` | After restore, may remain migration-owned with grants to app role |
| **Tables / sequences / indexes** | `vividworks_staging_app` (runtime) | Achieved via `pg_restore --role` **and/or** post-restore `ALTER ... OWNER` / `REASSIGN OWNED` — see §10.3 |
| **Restore connection user** | `vividworks_migration` over WG **or** local `postgres` on hub | Whichever implementation chooses; must not be runtime app role |
| **`pg_restore --role=`** | Target role for restored objects (must **pre-exist**) | Does **not** create the role; with `--no-owner`, sets ownership of created objects to this role |

**`pg_restore --no-owner`:** dump omits ACL/owner; restored objects get owner = `--role` argument (or connecting user if omitted). It does **not** automatically grant app privileges — Step 9 GRANT script still required.

### 10.3 Illustrative restore procedure (staging — future execution)

1. **Pre-create roles and database** (as local superuser on hub):  
   - `CREATE ROLE vividworks_migration LOGIN ...`;  
   - `CREATE ROLE vividworks_staging_app LOGIN ...`;  
   - `CREATE DATABASE vividworks_staging_db OWNER vividworks_migration;`  
   - `GRANT CONNECT ON DATABASE vividworks_staging_db TO vividworks_staging_app;`  
   (Exact privilege set: **OWNER DECISION REQUIRED** for whether migration keeps `CREATEDB` / `CREATEROLE`.)

2. **Connect for restore:**  
   - `PGUSER=vividworks_migration`, `PGHOST=10.77.0.1`, `PGDATABASE=vividworks_staging_db`, `sslmode=require` from ops spoke **— or —**  
   - Local: `sudo -u postgres psql` on hub (no remote superuser).

3. **Run restore** (objects owned by migration role first):

```bash
pg_restore -d vividworks_staging_db --no-owner --role=vividworks_migration \
  --exit-on-error /path/to/staging.dump
```

4. **Reassign runtime ownership** (as role with sufficient rights — typically `vividworks_migration` or local superuser):

```sql
REASSIGN OWNED BY vividworks_migration TO vividworks_staging_app;
ALTER SCHEMA public OWNER TO vividworks_staging_app;  -- if policy requires app-owned schema
```

(**OWNER DECISION REQUIRED:** keep schema owned by `vividworks_migration` and grant `USAGE` only.)

5. **Apply explicit GRANT script** for `vividworks_staging_app` (replaces Supabase `grant_laravel_staging_public_ddl_i1` — reviewed per runbook §9).

6. **Verify ownership:**

```sql
SELECT c.relname, c.relkind, pg_get_userbyid(c.relowner) AS owner
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r','S','v','i')
ORDER BY 1;
```

7. **Restrict migration role after window:**  
   - Revoke `CREATE` on database / schema if granted temporarily;  
   - Optionally `ALTER ROLE vividworks_migration NOLOGIN` between windows — **OWNER DECISION REQUIRED**.

Production restore mirrors the same pattern with `vividworks_production_app` and `vividworks_production_db` during an approved production window only.

**Separation rules:**

- **Never** share passwords between staging and production roles (app or migration).
- **Never** grant `vividworks_staging_app` on `vividworks_production_db`.
- **Never** use runtime app role as general-purpose restore operator.

**Connection pooling:**

- Phase 1: direct PHP → Postgres (low volume).
- Optional later: **PgBouncer** on Central PG `127.0.0.1:6432` or on each app host — **ASSUMED** defer until load requires.

---

## 11. Connectivity test commands (after implementation)

Run from **staging Laravel peer** (placeholders):

```bash
# WireGuard
sudo wg show
ping -c 3 10.77.0.1

# TCP reachability
nc -zv 10.77.0.1 5432

# TLS Postgres (no password in shell history — use .pgpass)
psql "host=10.77.0.1 port=5432 dbname=vividworks_staging_db user=vividworks_staging_app sslmode=require" -c 'SELECT current_user, inet_server_addr();'
```

From **Central PG**:

```bash
sudo ss -lntp | grep 5432
sudo -u postgres psql -c "SHOW listen_addresses;"
```

Laravel ( **only** on the **dedicated Central-PG test service** — see runbook §11–12; **not** `api-staging.vividworks.my` unless that hostname has been deliberately repointed):

```bash
php artisan db:show
curl -sS "https://<STAGING_CENTRALPG_TEST_HOST>/api/health"  # NOT VERIFIED — owner assigns hostname
```

---

## 12. Monitoring and troubleshooting

| Symptom | Check |
|---------|--------|
| `Connection timed out` | `wg show`; peer handshake; UFW; `listen_addresses` |
| `SSL required` | `pg_hba` uses `hostssl`; client `sslmode` |
| `password authentication failed` | Role mapping; scram secret rotation |
| Staging works, prod fails | Separate DB credentials; `10.77.0.3` in `pg_hba` |
| Intermittent drops | NAT keepalive; Docker outbound path on Coolify |

**Logging:** enable `log_connections`, `log_disconnections` temporarily during cutover window (future).

---

## 13. Recovery if a WireGuard peer is unavailable

| Scenario | Mitigation |
|----------|------------|
| Central PG hub down | Apps fail DB; rollback Laravel env to Supabase if parallel window active |
| Staging peer down | Staging API only; production unaffected |
| Production peer down | Production API down; no automatic failover in this design |
| Lost WG keys | Pre-distribute peer configs offline; rotate keys via `wg set` + config redeploy |
| Ops peer down | Runtime apps unaffected; pause break-glass tasks |

**Supabase parallel window** (owner decision): keep Supabase projects active with unchanged credentials until Central PG proven — enables env var rollback.

---

## 14. WireGuard implementation checklist (future execution)

1. Generate keypairs per peer; store in secret manager (not git).  
2. Install `wireguard` on Central PG, Monalisa, production API host, ops bastion.  
3. Bring up `wg0` on Central PG first; verify `10.77.0.1`.  
4. Add staging peer; verify ping + `psql` (after DB/roles exist).  
5. Add production peer (lower priority than staging dry-run).  
6. Apply PostgreSQL `listen_addresses`, `pg_hba`, TLS cert.  
7. Lock public `5432`; document in ops runbook.  

---

## 15. Migration scope alignment (F1 + I1 + I2)

Owner approved **ALL** for eventual production DB content. Connectivity is **identical** for F1/I1/I2 — only schema/data differ per environment. Production **I1/I2 activation** still requires Identity Gate and platform merge (see runbook + §16).

**Dependencies:**

```text
F1 (generations, async lifecycle)
  → I1 (users, tokens) depends on F1 project_id usage patterns
  → I2 (tenants, projects) depends on I1 users
```

**Schema SoT (VERIFIED repos):**

| Env | Canonical migrations (target) | Today |
|-----|------------------------------|--------|
| Staging deploy | `stitch-vividworks` `vividworks/development-stitch` (12 files) | **VERIFIED** GitHub + staging DB 12 rows |
| Production target | `vividworks-platform` `main` **after I2 PR** | **8 files** in repo; **5 rows** in prod DB |
| Marketing docs | `vividworks-site` | 8 files; lags I2 |

**I2 promotion:** merge four `2026_12_01_*` migrations from stitch → platform `main` via **approved PR** (not in Phase 3).

---

## 16. Identity Gate (I1 production activation — not wireguard)

Before **production** I1 routes are enabled (separate from DB migration dump):

| Gate | Source |
|------|--------|
| I0 decisions signed | I0 decision record |
| Staging I1 proof (register, verify, mail) | A4.64 pattern on target DB |
| Production Resend/mail | A4.61+ when unblocked |
| Explicit owner cutover approval | Production readiness audit |

Migrating **I1 schema/data** to Central PG can precede gate; **enabling** prod I1 API cannot.

---

## 17. Off-host backup architecture (owner: off-host storage)

**Primary recommendation:** **OVHcloud Object Storage** (S3-compatible API) in same region as Central PG when possible — **PROPOSAL** (endpoint/credentials **NOT VERIFIED**).

**Optional secondary:** **KS-3 dedicated server** with `restic` SFTP/repo — **PROPOSAL** (path/credentials **NOT VERIFIED**).

| Backup type | Schedule (proposal) | Contents |
|-------------|---------------------|----------|
| Supabase pre-migration | Once per cutover attempt | `pg_dump -Fc -n public` |
| Central PG post-restore | Daily | Per-database dump |
| Config | Weekly | WG configs (no private keys in bucket — **or** encrypted) |

| Topic | Proposal | Owner approval needed |
|-------|----------|------------------------|
| Encryption | `restic` or `gpg` on `pg_dump`; SSE on object storage | Yes |
| Retention | 30d staging dumps, 90d production | Yes |
| RPO/RTO | RPO 24h (daily), RTO 4h manual restore — **targets only** | Yes |
| Deletion protection | Object storage versioning + immutability lock | Yes |

**No backups created in Phase 3.**

---

## 18. Outstanding owner decisions

1. RLS posture on Central PG (`public` tables).  
2. I1 Identity Gate acceptance for **production API** enablement.  
3. I2 promotion PR to `vividworks-platform`.  
4. OVH object storage vs KS-3 secondary (or both).  
5. Backup encryption/retention values.  
6. Supabase parallel window duration.  
7. Production cutover acceptance checklist.  
8. Confirm **staging/production public IPs** for WG `Endpoint=` and optional UFW allowlist.  
9. Whether ops bastion is mandatory peer for all DDL.

---

## 19. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Wrong peer IP | Document in Cloudflare + host inventory before WG config |
| WG misconfig exposes DB | UFW deny public 5432; listen only on WG |
| Single hub failure | Document rollback to Supabase |
| Credential reuse | Enforce separate roles/passwords |

---

## 20. Statement of execution boundary

**Phase 3 / 3.1 documentation did not:** SSH to alter servers, install WireGuard, change PostgreSQL, open firewall, create databases/roles, dump/restore data, or modify application configuration.

**Next phase (after approval):** Phase 4 — **Infrastructure implementation** (WireGuard + Central PG DB/roles + staging dry-run per runbook); still **no production cutover** until explicit production gate and PostgreSQL **verify-full** TLS.