# Central PostgreSQL — WireGuard Connectivity Implementation Specification

**Version:** 1.0  
**Date (UTC):** 3 December 2026  
**Phase:** 3 — specification only  
**Owner-approved architecture (this phase):** WireGuard mesh VPN; off-host backups; migration scope **ALL (F1 + I1 + I2)** for eventual production target  
**Status:** **No infrastructure changes executed** in this document’s preparation  

**References:** [Baseline](./CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md), [Discovery](./CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md), [Phase 2](./CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md)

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

Hub-and-spoke on a **dedicated /24** (all peers listed; no single point of failure beyond Central PG for DB).

```mermaid
flowchart TB
  subgraph mesh["VividWorks DB mesh 10.77.0.0/24"]
    HUB["Central PG hub\nvps-7e8bbcdf\n10.77.0.1"]
    STG["Staging Laravel peer\nMonalisa/Coolify\n10.77.0.2"]
    PRD["Production Laravel peer\nprod API host\n10.77.0.3"]
    OPS["Ops/bastion peer\n10.77.0.254"]
  end
  HUB <-->|UDP WG| STG
  HUB <-->|UDP WG| PRD
  HUB <-->|UDP WG| OPS
  STG -.->|TCP 5432 over WG| HUB
  PRD -.->|TCP 5432 over WG| HUB
```

**Design notes:**

- **UDP port** for WireGuard: default `51820` on each peer (configurable per host; document in peer inventory).
- **No full-tunnel default** for app servers: `AllowedIPs` on app peers should include **only** `10.77.0.0/24` (and optionally Central PG public IP `/32` for initial bootstrap), not `0.0.0.0/0`.
- **Central PG** terminates DB connections on `wg0` address `10.77.0.1`; PostgreSQL listens on loopback + WG (see §8).

---

## 4. Peer inventory (proposed)

| Peer ID | Role | Host identity | Public endpoint | WG IP | DB client? |
|---------|------|---------------|-----------------|-------|------------|
| `central-pg` | PostgreSQL 18.6 | OVH `vps-7e8bbcdf` | `139.99.107.238:51820` | `10.77.0.1/32` | **Server** |
| `staging-laravel` | Laravel staging (Coolify) | Monalisa VPS | `STAGING_PUBLIC_IP:51820` **NOT VERIFIED** | `10.77.0.2/32` | **Yes** → staging DB |
| `production-laravel` | Laravel prod | Proxmox production API guest | `PROD_PUBLIC_IP:51820` **NOT VERIFIED** | `10.77.0.3/32` | **Yes** → production DB |
| `ops-bastion` | Migrations, `pg_dump`, restore | Operator workstation or jump host | Dynamic or static | `10.77.0.254/32` | **Yes** (break-glass tasks) |

**Excluded from initial mesh (re-evaluate if requirements change):**

| Host | Reason |
|------|--------|
| Marketing VPS `51.79.159.241` | No Supabase/`DATABASE_URL` in prod closure |
| n8n VPS | HTTP to Laravel only |
| Coolify **internal** Postgres | Owner exclude |

---

## 5. Private IP allocation

| Network | CIDR | Use |
|---------|------|-----|
| `vividworks-db-mesh` | `10.77.0.0/24` | WireGuard overlay |

Reserved:

- `.1` — Central PG  
- `.2` — Staging Laravel  
- `.3` — Production Laravel  
- `.4`–`.99` — Future peers (PgBouncer sidecar, read replica, monitoring)  
- `.254` — Ops/bastion  

---

## 6. Tunnel routing and AllowedIPs

| Peer | AllowedIPs (on Central PG config) | AllowedIPs (on app peer config) |
|------|-----------------------------------|----------------------------------|
| `staging-laravel` | `10.77.0.2/32` | `10.77.0.1/32` |
| `production-laravel` | `10.77.0.3/32` | `10.77.0.1/32` |
| `ops-bastion` | `10.77.0.254/32` | `10.77.0.0/24` |

**Persistent keepalive:** `25` seconds on peers behind NAT (staging/production VPS **likely** NAT — **ASSUMED**).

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
hostssl vividworks_production_db vividworks_production_app 10.77.0.3/32    scram-sha-256
hostssl all             postgres                                10.77.0.254/32  scram-sha-256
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

## 9. TLS requirements

| Layer | Requirement |
|-------|-------------|
| WireGuard | ChaCha20-Poly1305 (built-in) |
| PostgreSQL | **TLS required** for `hostssl` entries (`sslmode=require` or `verify-full`) |
| Server cert | Self-signed or internal CA on Central PG for first cutover; upgrade to CA-signed or `verify-full` with pinned CA in Laravel **recommended** |
| Supabase pooler | N/A after cutover |

Generate server cert on Central PG during implementation phase (not in Phase 3).

---

## 10. Database and role architecture (planned — not created)

| Database | Application role | Purpose |
|----------|------------------|---------|
| `vividworks_staging_db` | `vividworks_staging_app` | Staging Laravel runtime |
| `vividworks_production_db` | `vividworks_production_app` | Production Laravel runtime |

**Additional roles (recommended at implementation):**

| Role | Privileges |
|------|------------|
| `vividworks_migration` | `CREATE` on database during restore/migrate windows; not used by PHP-FPM |
| `postgres` OS service account | Local superuser; no remote superuser login |

**Separation rules:**

- **Never** share password between staging and production roles.
- **Never** grant `vividworks_staging_app` access to `vividworks_production_db`.
- Migration/grant SQL replaces Supabase `grant_laravel_staging_public_ddl_i1` with explicit, reviewed `GRANT` script per environment.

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

Laravel:

```bash
php artisan db:show
curl -sS https://api-staging.vividworks.my/api/health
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

**Phase 3 specification preparation did not:** SSH to alter servers, install WireGuard, change PostgreSQL, open firewall, create databases/roles, dump/restore data, or modify application configuration.

**Next phase (after approval):** Phase 4 — **Infrastructure implementation** (WireGuard + Central PG DB/roles + staging dry-run per runbook); still **no production cutover** until explicit production gate.