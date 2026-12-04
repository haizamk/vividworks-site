# Central PostgreSQL — Phase 4 execution log

**Started (UTC):** 3 December 2026  
**Baseline docs:** `main` @ `9c979852492ad63dcb0550843f8c2d57a03ebc41`  
**Branch:** `cursor/central-postgresql-phase-4b-b7ab` (continues `cursor/central-postgresql-phase-4a-adcc`)  
**Mode:** 4A–4C live on hub + staging spoke. Empty `vividworks_staging_db`. No dump/restore. No production spoke. No Laravel env changes.

---

## Phase status

| Phase | Status | Notes |
|-------|--------|--------|
| **4A** Infrastructure readiness | **Complete** for the hub and staging host | Live hub SSH 4 Dec 2026, 13:07 Asia/Kuala_Lumpur. Proxmox SSH still **NOT VERIFIED** |
| **4B** WireGuard | **Hub + staging spoke live** | `10.77.0.1` / `10.77.0.2`. Production spoke **not** added |
| **4C** Central PG databases/roles | **Complete** | `vividworks_staging_db` + roles; PG on `127.0.0.1` and `10.77.0.1`; `hostssl` from staging spoke only |
| 4D Off-host backup | **Not started** | OVH credentials **NOT VERIFIED** |
| 4E Staging migration | **Not started** | Restore via local superuser on hub or migration role when ops peer exists |
| 4F Isolated staging app | **Not started** | Staging SSH is verified; do not retarget `api-staging.vividworks.my` |
| 4G Staging acceptance | **Not started** | — |
| 4H Production preparation | **Not started** | — |
| Production cutover | **Not authorized** | Mandatory owner gate |

---

## Phase 4A — Evidence (verified this run)

### Central PostgreSQL hub (`vps-7e8bbcdf`)

Port probe on 3 Dec 2026 (before the hub key existed): TCP `:22` open, public TCP `:5432` connection refused, SSH `Permission denied (publickey)`.

Live SSH on **4 Dec 2026, 13:07 Asia/Kuala_Lumpur** (`CURSOR_CENTRAL_PG_SSH_*`, sudo without a password). Public IPv4 stays in the secret store, not in git.

| Check | Result |
|-------|--------|
| OS | 26.04.1 LTS |
| Time zone | Asia/Kuala_Lumpur, NTP synchronized |
| CPU / RAM / swap | 4 vCPU, 7.6 GiB RAM (544 MiB used), 2 GiB swap unused |
| Disk `/` | 72G, 4.6G used, 67G free (7%), ext4 |
| Cluster | `18/main` port **5432** **online**, data `/var/lib/postgresql/18/main` |
| Version | PostgreSQL **18.6** |
| `listen_addresses` | `localhost` |
| `port` / `ssl` | `5432` / `on` |
| Listeners | `:22` on `0.0.0.0` and `[::]`; **5432 on `127.0.0.1` only** |
| UFW | **inactive** (left unchanged) |
| nftables | empty |
| `net.ipv4.ip_forward` | `0` (left unchanged) |
| WireGuard before 4B | not installed |

This matches the owner baseline. No PostgreSQL setting was changed.

### Supabase (read-only via authorized API)

| Project | Ref | PG | Status | `public.migrations` rows | Extensions (installed) |
|---------|-----|----|--------|--------------------------|-------------------------|
| `vividworks-staging` | `tnvjesekmmnvbfevlwmd` | 17.11 | ACTIVE_HEALTHY | **12** | `plpgsql`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault` |
| `vividworks-production` | `ihjmwiytiqajejnnvroi` | 17.12 | ACTIVE_HEALTHY | **5** | (not re-listed this run) |

**Staging row counts (`pg_stat_user_tables`, snapshot 3 Dec 2026):**

| Table | `n_live_tup` |
|-------|----------------|
| `generations` | 49 |
| `users` | 16 |
| `tenants` | 2 |
| `projects` | 3 |
| `personal_access_tokens` | 16 |
| (others) | See Supabase query log in the 4A agent run |

### Application health

Checked again after WireGuard came up (**4 Dec 2026, ~13:12 Asia/Kuala_Lumpur**):

| URL | HTTP | Body |
|-----|------|------|
| `https://api-staging.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `https://api.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |

Both APIs still use their existing Postgres backends. `storage` was not switched to Central PG.

### Production Laravel host (SSH `CURSOR_VM100_*`, 3 Dec 2026)

| Check | Result |
|-------|--------|
| Hostname | `vividworks-vm100` |
| WireGuard | **Not installed** |
| Listeners | `:22`, `:80`, `:443` — **no** `:5432` on host |
| Planned WG IP | `10.77.0.3` — **not configured in 4B** |
| Public egress IP | Verified on the host; kept out of git |

### Staging / Coolify host

| Attribute | Value |
|-----------|--------|
| Public IPv4 | `51.79.159.241` |
| OVH hostname | `vps-eaf0f2c8` |
| OS | 24.04.5 LTS |
| SSH | `VIVIDPREVIEW_SSH_KEY`, sudo without a password |
| UFW | **active**, default deny incoming, allow outgoing. Rules for 22/80/443/8000/6001/6002. **No 51820 rule added** |
| `net.ipv4.ip_forward` | `1` (already set for Docker; left unchanged) |
| Staging API container | `vividworks-platform-staging-api` still running after the package install |
| Coolify | `coolify`, `coolify-db`, `coolify-redis`, `coolify-proxy` still running |
| Running image git SHA | **NOT VERIFIED** |

Staging Laravel and Coolify share this VPS. It is the single staging spoke `10.77.0.2`.

### Proxmox (`CURSOR_PVE_SSH_*`)

| Check | Result |
|-------|--------|
| SSH | **Failed** on 3 Dec 2026 (`libcrypto` key load). **NOT VERIFIED**. Not required for 4B |

---

## Phase 4B — WireGuard hub and staging spoke

Implemented **4 Dec 2026, 13:08–13:12 Asia/Kuala_Lumpur**. Spec: `CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md` §5–6 and §14 items 1–4, staging only.

| Peer | Host | Overlay | UDP |
|------|------|---------|-----|
| Hub | `vps-7e8bbcdf` | `10.77.0.1/32` on `wg0` | listen **51820** |
| Staging spoke | `vps-eaf0f2c8` | `10.77.0.2/32` on `wg0` | ephemeral source port, keepalive **25** |
| Production | `vividworks-vm100` | `10.77.0.3` | **not installed** |
| Ops/bastion | — | `10.77.0.254` | **not installed** |

| Item | Value |
|------|--------|
| Hub public key | `wgX3RzjbB5AHPg43D2jGQqQGGpYdhbW1mVu6AkSE/k0=` |
| Staging public key | `PCGL+xlYcJyGqtipJhz6tyS21r/ag7DfZi3O1pZH7Tw=` |
| Hub `AllowedIPs` | `10.77.0.2/32` only. No `Endpoint` (spoke initiates) |
| Spoke `AllowedIPs` | `10.77.0.1/32` only |
| Packages | Hub `wireguard` 1.0.20250521. Staging `wireguard` 1.0.20210914 |
| Unit | `wg-quick@wg0` **enabled** and **active** on both |
| Private keys | `/etc/wireguard/hub.key` and `/etc/wireguard/spoke.key`, mode `600`, uid 0. Also inside `wg0.conf` mode `600`. **Not in git** |
| Hub firewall | UFW left **inactive**. Handshake proves UDP 51820 is reachable from the staging VPS. Enabling UFW was skipped so SSH `:22` could not be locked by a default deny |
| Hub forwarding | `net.ipv4.ip_forward` remains **0**. No spoke-to-spoke path |
| PostgreSQL | Still `127.0.0.1:5432` only. Public TCP 5432 from this agent: **connection refused** (errno 111), rechecked after the tunnel was up |
| SSH | Hub `:22` still open |

**Handshake and ping** (after `wg-quick` installed the hub route):

| Direction | Result |
|-----------|--------|
| Staging → `10.77.0.1` | 5/5, rtt min/avg/max **0.882 / 1.183 / 1.710 ms** |
| Hub → `10.77.0.2` | 3/3, rtt min/avg/max **1.094 / 1.186 / 1.355 ms** |
| Hub route | `10.77.0.2 dev wg0 src 10.77.0.1` |
| Hub peers | **1** (staging only) |

`wg set` adds a peer and does **not** install the `AllowedIPs` route. The first hub ping left via `ens3` until `systemctl restart wg-quick@wg0`. The hub peer has no `Endpoint`, so the spoke must send the first packet after a hub restart before the hub can answer.

During 4B, `psql` over the tunnel was not run (PostgreSQL was localhost-only until 4C).

### Rollback (tunnel only)

On the host that should leave the overlay:

```bash
sudo systemctl disable --now wg-quick@wg0
```

That stops `wg0` and removes it from boot. Key files stay on disk until an owner deletes them. Do not commit them. PostgreSQL, UFW, Docker, and the Laravel env were not part of this change, so they need no rollback.

---

## Phase 4C — Staging database and PostgreSQL on WireGuard

Implemented **4 Dec 2026, ~16:45 Asia/Kuala_Lumpur** per WireGuard spec §8–10 and runbook §0 gates (DB + roles before restore).

### Objects created

| Object | Detail |
|--------|--------|
| Database | `vividworks_staging_db` **OWNER** `vividworks_migration` (empty) |
| Role `vividworks_migration` | `LOGIN`, no superuser. Used for restore/DDL windows. **No** remote `pg_hba` line yet (ops peer `10.77.0.254` not built). Restore for 4E uses **local** `sudo -u postgres` on hub |
| Role `vividworks_staging_app` | `LOGIN`, `GRANT CONNECT` + `USAGE ON SCHEMA public` on staging DB |
| Schema `public` | **OWNER** `vividworks_migration` |
| Extensions | `plpgsql` only (runbook §7.1; `pgcrypto` deferred) |

**Credentials (not in git):**

- `vividworks_staging_app` password: Cloud Agent secret `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` (same value applied on hub).
- `vividworks_migration` password: generated at apply time. Stored on the hub only in a mode-600 ops file under `.vividworks-central-pg/` (not in git). Mirror into Cloud Agent as `VIVIDWORKS_MIGRATION_POSTGRES_PASSWORD` when you want agent-driven restore without SSH.

### PostgreSQL configuration (hub)

| Setting | Value |
|---------|--------|
| `listen_addresses` | `localhost,10.77.0.1` |
| `ssl` | `on` (OS-packaged snakeoil TLS cert/key, unchanged paths) |
| Listeners after restart | `127.0.0.1:5432`, **`10.77.0.1:5432` only** — not on public NIC |
| `pg_hba` (added) | `hostssl vividworks_staging_db vividworks_staging_app 10.77.0.2/32 scram-sha-256` |
| `pg_hba` (added) | `host all all 0.0.0.0/0 reject` (catch-all) |
| Remote `postgres` LOGIN | Still **not** allowed over the network |

Public TCP `5432` from the Cloud Agent after 4C: **connection refused** (errno 111). Staging API health: **200** unchanged.

### Connectivity verification

| Test | Result |
|------|--------|
| Hub local `psql` `sslmode=require` as `vividworks_staging_app` | `current_user` + `current_database` OK |
| Staging spoke `nc -zv 10.77.0.1 5432` | succeeded |
| Staging spoke `psql` `sslmode=require` | `vividworks_staging_app`, `vividworks_staging_db`, **`inet_server_addr()` = `10.77.0.1`** |
| Staging VPS | `postgresql-client` installed for the test only |

**Not done in 4C:** table-level grants (runbook §9, post-restore), `pgcrypto`, production DB/roles, ops peer `pg_hba` for migration over WG.

### Rollback (database layer)

```bash
# On hub — destroys empty staging DB only; does not touch WireGuard or Supabase
sudo -u postgres psql -c "DROP DATABASE IF EXISTS vividworks_staging_db WITH (FORCE);"
sudo -u postgres psql -c "DROP ROLE IF EXISTS vividworks_staging_app;"
sudo -u postgres psql -c "DROP ROLE IF EXISTS vividworks_migration;"
# Revert listen_addresses to localhost and remove Phase 4C pg_hba lines, then:
sudo systemctl restart postgresql@18-main
```

---

## Blockers

### B1 — Central PostgreSQL hub SSH

**Resolved** 4 Dec 2026. `CURSOR_CENTRAL_PG_SSH_HOST`, `CURSOR_CENTRAL_PG_SSH_USER`, and `CURSOR_CENTRAL_PG_SSH_KEY` authenticate. `sudo -n` works.

### B2 — Off-host backup credentials (mandatory for 4D)

**Still open.** OVH Object Storage bucket, region, and API keys are **NOT VERIFIED**.

---

## What changed on the servers

- Installed `wireguard` on the hub and on the staging VPS.
- Brought up persistent `wg0` as in the table above (4B).
- Created staging database and roles; set `listen_addresses` and `pg_hba` for TLS from the staging spoke (4C).
- Did **not** change UFW, `ip_forward`, Docker, Coolify, Supabase, or Laravel environment variables.
- Did **not** add the production peer or run `pg_dump` / `pg_restore`.

---

## Next steps

1. Phase 4D after **B2**: off-host backup and a restore test.
2. Phase 4E: Supabase staging `pg_dump` + `pg_restore` into `vividworks_staging_db` (local superuser on hub), then runbook §8–9 grants/ownership.
3. Phase 4F–4G: isolated Coolify test service pointed at `10.77.0.1` — **not** `api-staging.vividworks.my`.
4. Production spoke `10.77.0.3` only after staging dry-run acceptance.

---

## Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-03 | Initial Phase 4A; staging host verified; blockers B1, B2 |
| 0.2 | 2026-12-04 13:12 Asia/Kuala_Lumpur | Live hub baseline. Phase 4B hub + staging spoke. B1 closed. Production spoke not added |
| 0.3 | 2026-12-04 16:45 Asia/Kuala_Lumpur | Phase 4C: `vividworks_staging_db`, roles, listen on WG, `psql` verified from staging spoke |
