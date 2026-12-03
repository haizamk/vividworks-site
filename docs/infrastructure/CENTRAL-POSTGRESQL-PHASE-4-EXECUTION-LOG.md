# Central PostgreSQL — Phase 4 execution log

**Started (UTC):** 3 December 2026  
**Baseline docs:** `main` @ `9c979852492ad63dcb0550843f8c2d57a03ebc41`  
**Branch:** `cursor/central-postgresql-phase-4a-adcc`  
**Mode:** Live execution with read-only inspection first (Phase 4A in progress)

---

## Phase status

| Phase | Status | Notes |
|-------|--------|--------|
| **4A** Infrastructure readiness | **In progress** — **blocked** on Central PG hub SSH | Staging host **VERIFIED**; see §Blockers |
| 4B WireGuard | **Not started** | Requires hub SSH |
| 4C Central PG databases/roles | **Not started** | Requires hub SSH |
| 4D Off-host backup | **Not started** | OVH credentials **NOT VERIFIED** |
| 4E Staging migration | **Not started** | After 4B–4C |
| 4F Isolated staging app | **Not started** | Coolify staging SSH **NOT VERIFIED** |
| 4G Staging acceptance | **Not started** | — |
| 4H Production preparation | **Not started** | — |
| Production cutover | **Not authorized** | Mandatory owner gate |

---

## Phase 4A — Evidence (verified this run)

### Central PostgreSQL hub (`vps-7e8bbcdf` / `139.99.107.238`)

| Check | Result | When |
|-------|--------|------|
| TCP `:22` | **Open** (handshake reachable from Cloud Agent) | 2026-12-03 |
| TCP `:5432` (public) | **Connection refused** | 2026-12-03 |
| SSH authentication | **Permission denied** (publickey) — **no agent key** | 2026-12-03 |
| Live `pg_lsclusters` / disk / `postgresql.conf` | **NOT VERIFIED** (no SSH) | — |

Baseline audit (owner) remains authoritative until live re-check: PG **18.6**, `listen_addresses` localhost only, ~68 GB free on OS disk (per baseline audit).

### Supabase (read-only via authorized API)

| Project | Ref | PG | Status | `public.migrations` rows | Extensions (installed) |
|---------|-----|----|--------|--------------------------|-------------------------|
| `vividworks-staging` | `tnvjesekmmnvbfevlwmd` | 17.11 | ACTIVE_HEALTHY | **12** | `plpgsql`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault` |
| `vividworks-production` | `ihjmwiytiqajejnnvroi` | 17.12 | ACTIVE_HEALTHY | **5** | (not re-listed this run) |

**Staging row counts (`pg_stat_user_tables`, snapshot):**

| Table | `n_live_tup` |
|-------|----------------|
| `generations` | 49 |
| `users` | 16 |
| `tenants` | 2 |
| `projects` | 3 |
| `personal_access_tokens` | 16 |
| (others) | See Supabase query log in agent run |

### Application health (unchanged backends)

| URL | HTTP | Body (truncated) |
|-----|------|------------------|
| `https://api-staging.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `https://api.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |

DNS: both API hostnames resolve via **Cloudflare** (IPv6 records observed from agent); origin egress IPs **NOT VERIFIED** without grey-cloud or host `curl`.

### Production Laravel host (SSH `CURSOR_VM100_*`)

| Check | Result |
|-------|--------|
| Hostname | `vividworks-vm100` |
| WireGuard | **Not installed** (`wg` absent) |
| Listeners | `:22`, `:80`, `:443` — **no** `:5432` on host |
| Planned WG IP | `10.77.0.3` (per approved spec) |
| Public egress IP | **Verified via SSH** (`curl -4 ifconfig.me`) — record in ops/Cloudflare **grey cloud** for WG `Endpoint=` (**not** duplicated in git) |

### Staging / Coolify host (verified 2026-12-03)

| Attribute | Value |
|-----------|--------|
| Documented label | Monalisa / Coolify VPS (ops docs) |
| Public IPv4 | `51.79.159.241` (**VERIFIED** SSH) |
| OVH hostname | `vps-eaf0f2c8` |
| SSH | `ubuntu@51.79.159.241` via `VIVIDPREVIEW_SSH_KEY` (**VERIFIED**) |
| Staging API container | `vividworks-platform-staging-api` (**VERIFIED** `docker ps`) |
| WireGuard | **Not installed** |
| Coolify | Running (`coolify`, proxy, DB containers present) |
| Running image git SHA | **NOT VERIFIED** (inspect Coolify UI or container labels next) |

**Note:** Docs previously treated marketing host `51.79.159.241` separately; this run shows **staging Laravel and Coolify co-reside** on the same VPS — do not assume a second staging IP without further audit.

### Proxmox (`CURSOR_PVE_SSH_*`)

| Check | Result |
|-------|--------|
| SSH | **Failed** (`libcrypto` key load error — **NOT VERIFIED**) |

---

## Blockers (execution stopped until resolved)

### B1 — Central PostgreSQL hub SSH (mandatory for 4B–4C)

**Problem:** Agent can reach `139.99.107.238:22` but has **no authorized SSH private key** for the Central PG VPS.

**Impact:** Cannot verify live cluster state, install WireGuard hub, create databases/roles, configure `listen_addresses` / UFW / TLS, or run `pg_restore` on hub.

**Required from owner:**

1. Provision Cloud Agent access to `vps-7e8bbcdf` (e.g. deploy key user with `sudo` for `postgres`/`wg` tasks **or** equivalent `CURSOR_CENTRAL_PG_SSH_*` secrets), **or**
2. Perform hub steps via operator console while agent continues orchestration/docs.

**Rollback:** N/A (no changes made).

### B2 — Off-host backup credentials (mandatory for 4D)

**Problem:** OVH Object Storage bucket/region/API keys **NOT VERIFIED** in environment.

**Impact:** Cannot claim encrypted off-host backups or run restore drill.

**Required from owner:** OVH (or approved alternative) credentials via secret store — not in git.

---

## Safe work completed (no production impact)

- Read-only Supabase SQL (counts, extensions, migrations).
- Read-only production VM100 inspection (no config changes).
- External health checks for staging and production APIs.
- TCP probe: public `5432` on Central PG remains closed from Internet.

**No** WireGuard, PostgreSQL, Coolify, Supabase, or Laravel env changes were performed.

---

## Next autonomous steps (when B1 resolved)

1. Live baseline on hub: `pg_lsclusters`, disk, `ss -lntp`, UFW status, `listen_addresses`.
2. Phase 4B: WireGuard hub + staging spoke first (production spoke after staging validated).
3. Phase 4C: Create `vividworks_staging_db` + roles per Phase 3.1 spec.
4. Phase 4D: Configure backup with verified restore test.
5. Phase 4E–4G per runbook v1.1.

---

## Document control

| Version | Date (UTC) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-03 | Initial Phase 4A; staging host verified; blockers B1, B2 |
