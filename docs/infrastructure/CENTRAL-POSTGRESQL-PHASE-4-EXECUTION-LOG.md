# Central PostgreSQL — Phase 4 execution log

**Started (UTC):** 3 December 2026  
**Baseline docs:** `main` @ `9c979852492ad63dcb0550843f8c2d57a03ebc41`  
**Branch:** `cursor/central-postgresql-phase-4b-b7ab` (continues `cursor/central-postgresql-phase-4a-adcc`)  
**Mode:** 4A–4N live. **Production** and **staging** APIs on Central PG (4L + 4N, 4 Dec 2026). Supabase rollback `.env` backups on vm100 and Coolify. **4M complete** — owner sign-off 7 Dec 2026; **Central PG only** for ops ([post-4M](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md)).

---

## Phase status

| Phase | Status | Notes |
|-------|--------|--------|
| **4A** Infrastructure readiness | **Complete** for the hub and staging host | Live hub SSH 4 Dec 2026, 13:07 Asia/Kuala_Lumpur. Proxmox SSH verified (B3 / guest exec) |
| **4B** WireGuard | **Hub + both spokes live** | `10.77.0.1` hub; staging `10.77.0.2`; production `10.77.0.3` (vm100, 4 Dec 2026 ~22:47 Asia/Kuala_Lumpur) |
| **4C** Central PG databases/roles | **Complete** | `vividworks_staging_db` + roles; PG on `127.0.0.1` and `10.77.0.1`; `hostssl` from staging spoke only |
| **4D** Off-host backup | **Complete** (interim) | Supabase staging dump + gpg + Google Drive (legacy); restore drill on hub |
| **B2** OVH off-host | **Complete** (primary) | `OVH_S3_BUCKET` on hub (sgp); hub `backup.env` live; `restic init` + manual/timer backups **5 Dec 2026** (~20:52–21:00 MYT); ≥5 snapshots |
| **4E** Staging migration | **Complete** | Dump loaded into `vividworks_staging_db`. App role reads 12 / 49 / 16 over WireGuard. `api-staging` unchanged |
| **4F** Isolated staging app | **Complete** | Container `vividworks-centralpg-test` on the Coolify network. Public host is sslip.io. `api-staging` unchanged |
| **4G** Staging acceptance | **Complete** | CRUD smoke on test host only. Row deltas +1 user, +1 generation (documented). `api-staging` untouched |
| **4H** Production preparation | **Complete** (prep only) | Prod backup + restore drill, hub + vm100 spoke; spoke `psql` smoke **verified** |
| **4I** Production database load | **Complete** | Supabase prod dump → `vividworks_production_db`; 5 migrations / 9 tables / app ownership |
| **4J** Isolated production test app | **Complete** | Loopback `php artisan serve` on vm100 (`127.0.0.1:19081`); `config:clear` before serve; production `.env` unchanged |
| **4K** Production acceptance (F1) | **Complete** | Health + `design-generations` on test listener only; **+1** generation on Central PG; no I1 routes (F1-only schema) |
| **4L** Production cutover | **Complete** | `/var/www/vividworks-api/.env` → Central PG; backup `.env.supabase-backup-20261204T151032Z`; rollback script in repo |
| **4M** Parallel window | **Complete (minimum)** | Days 0–7 logged; owner sign-off 7 Dec 2026 |
| **Supabase (cloud)** | **Disengaged** | Projek kekal; APIs on Central PG; rollback `.env` on hosts |
| **Next milestone** | **A6** | [I1 production gate](../foundation-identity/I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md) |
| **4N** Staging cutover | **Complete** | `api-staging.vividworks.my` → Central PG via Coolify `cuasxybecmgbxocno5unto0x` |
| Production cutover | **Done (API DB)** | `api.vividworks.my` on Central PG via php-fpm. Supabase credentials kept in backup file for rollback |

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
| SSH | `VIVIDPREVIEW_SSH_USER` + `VIVIDPREVIEW_SSH_KEY` (`VIVIDPREVIEW_SSH_USER`), sudo without a password — not `coolify@` |
| UFW | **active**, default deny incoming, allow outgoing. Rules for 22/80/443/8000/6001/6002. **No 51820 rule added** |
| `net.ipv4.ip_forward` | `1` (already set for Docker; left unchanged) |
| Staging API container | `vividworks-platform-staging-api` still running after the package install |
| Coolify | `coolify`, `coolify-db`, `coolify-redis`, `coolify-proxy` still running |
| Running image git SHA | **NOT VERIFIED** |

Staging Laravel and Coolify share this VPS. It is the single staging spoke `10.77.0.2`.

### Proxmox (`CURSOR_PVE_SSH_*`)

| Check | Result |
|-------|--------|
| SSH | **OK** 4 Dec 2026, ~22:43 Asia/Kuala_Lumpur — `sudo -n`, VMID **100** `vividworks-production`, QEMU guest agent for `qm guest exec` |

---

## Phase 4B — WireGuard hub and staging spoke

Implemented **4 Dec 2026, 13:08–13:12 Asia/Kuala_Lumpur**. Spec: `CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md` §5–6 and §14 items 1–4, staging only.

| Peer | Host | Overlay | UDP |
|------|------|---------|-----|
| Hub | `vps-7e8bbcdf` | `10.77.0.1/32` on `wg0` | listen **51820** |
| Staging spoke | `vps-eaf0f2c8` | `10.77.0.2/32` on `wg0` | ephemeral source port, keepalive **25** |
| Production | `vividworks-vm100` | `10.77.0.3/32` on `wg0` | online (`wg-quick@wg0` enabled) |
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

## Phase 4D — Off-host backup and restore drill

Implemented **4 Dec 2026, ~16:53–17:05 Asia/Kuala_Lumpur**. Runbook §2 pattern; off-host destination follows A4.45 (Google Drive) because **OVH Object Storage secrets are not in Cloud Agent** (B2 partial).

### Supabase staging logical backup

| Field | Value |
|-------|--------|
| Source | `vividworks-staging` ref `tnvjesekmmnvbfevlwmd` |
| Path | Session pooler `aws-1-ap-northeast-1.pooler.supabase.com:5432`, user `postgres.tnvjesekmmnvbfevlwmd` |
| Command | `pg_dump -Fc -n public --no-owner --no-acl` (client **17.12**) |
| Migrations at dump | **12** |
| Dump size | **84,907** bytes |
| Dump SHA-256 | `078b5f05017a9e9d8b5622b9d91c0cda92b9a7fa419449031a0ed660fb0e5df6` |
| Encryption | **gpg** symmetric AES256 → **54,282** bytes |
| GPG SHA-256 | `6f10240e7d2e615d2279951c10b4960fb7c3fb7148cdcac3b6a24be7c7ad80ab` |

**Off-host copies (Google Drive):**

- Folder: [Central-PostgreSQL-Phase4D](https://drive.google.com/drive/folders/1S1wnR_WfqNydFt8piZ-hrttWoHElwRWb) under VividWorks Drive.
- Encrypted dump file id `1tR17OX4-Gt_2FwAsCi3J1nu_JM6Nl9vT`
- Manifest id `1GRYw6_bllDVQ21ePtJZXLMywN17pTCYR`

**On hub** (`/var/backups/vividworks-central-pg/pre-migration/`, mode 700): matching `.dump`, `.dump.gpg`, and `manifest.txt`. GPG passphrase in ops file `backup-gpg.passphrase.env` (not in git).

### Restore verification (Central PG 18.6)

| Step | Result |
|------|--------|
| Decrypt gpg on hub | OK |
| `pg_restore` into temp DB `vividworks_restore_verify_4d` | OK (`CREATE SCHEMA public` duplicate ignored; data loaded) |
| `public.migrations` count | **12** |
| `public.generations` count | **49** |
| Public table count | **16** |
| Temp DB dropped after verify | OK |
| `vividworks_staging_db` | **Unchanged** (still empty) |

### Central PG local backup baseline

| Item | Value |
|------|--------|
| First daily-style dump | `/var/backups/vividworks-central-pg/daily/vividworks_staging_db_20261204T085246Z.dump` (empty DB shell) |
| Scheduler script | `/usr/local/sbin/vividworks-central-pg-backup.sh` (local `pg_dump`; optional `aws s3 cp` when `OVH_S3_*` env vars exist on hub) |

**Not done:** automated timer/cron, OVH bucket upload, production Supabase dump.

---

## Phase 4E — Load staging database

Implemented **4 Dec 2026, 21:24 Asia/Kuala_Lumpur**. Source is the Phase 4D plain dump on the hub (SHA-256 `078b5f05017a9e9d8b5622b9d91c0cda92b9a7fa419449031a0ed660fb0e5df6`, unchanged). `pg_restore` 18.6 into `vividworks_staging_db` as local `postgres` with `--no-owner --role=vividworks_migration --exit-on-error`.

**Excluded from the restore list (runbook §6–7):**

| TOC entry | Reason |
|-----------|--------|
| `SCHEMA public` | Schema already exists and stays owned by `vividworks_migration` |
| `FUNCTION public.rls_auto_enable()` | Supabase helper. Runbook §7.3 says do not recreate. Confirmed absent after restore |

`CREATE EXTENSION` stayed at `plpgsql` only. No `vault` schema.

### Row counts (match the 4D drill and the 4A snapshot)

| Check | Result |
|-------|--------|
| `public` tables | **16** |
| `public.migrations` | **12** |
| `public.generations` | **49** |
| `public.users` | **16** |
| `public.tenants` | **2** |
| `public.projects` | **3** |
| `public.personal_access_tokens` | **16** |

Migration ids, in order: `2026_10_25_000000_create_inquiries_table`, `2026_11_16_130000_create_generations_table`, `2026_11_16_130100_create_generation_attempts_table`, `2026_11_20_060000_create_generation_contexts_table`, `2026_11_22_110000_f1_mock_async_lifecycle`, `2026_11_27_130000_create_users_table`, `2026_11_27_130100_create_password_reset_tokens_table`, `2026_11_27_130200_create_personal_access_tokens_table`, `2026_12_01_100000_create_tenants_table`, `2026_12_01_100100_create_tenant_memberships_table`, `2026_12_01_100200_create_subscriptions_table`, `2026_12_01_100300_create_projects_table`.

### Ownership and grants (runbook §8–9, spec §10.2–10.3)

| Object | Owner after 4E |
|--------|----------------|
| Database `vividworks_staging_db` | `vividworks_migration` |
| Schema `public` | `vividworks_migration` |
| 16 tables, 2 sequences, 33 indexes | `vividworks_staging_app` |

`vividworks_staging_app` has `USAGE` on `public`, `SELECT/INSERT/UPDATE/DELETE` on all current tables, and `USAGE/SELECT/UPDATE` on all current sequences. Default privileges from `vividworks_migration` grant the same DML to the app role for later objects. **No** `CREATE` on the schema. `rolbypassrls` stays **false**.

### RLS (restored as dumped; not redesigned)

Nine F1 tables have row security **on** and **zero** policies (`callback_inbox`, `generation_attempts`, `generation_audit_events`, `generation_contexts`, `generation_outbox`, `generation_reopens`, `generations`, `inquiries`, `migrations`). `FORCE ROW LEVEL SECURITY` is off. The seven I1/I2 tables have row security off. The app role sees the rows above because it **owns** those tables. This is narrower than Supabase `laravel_staging`, which has `rolbypassrls=true` (A4.62). A later owner decision can still disable RLS or turn on bypass before cutover.

### Connectivity check

From the staging spoke, `psql` as `vividworks_staging_app` with `sslmode=require`:

| Field | Value |
|-------|--------|
| `current_user` | `vividworks_staging_app` |
| `current_database()` | `vividworks_staging_db` |
| `inet_server_addr()` | `10.77.0.1` |
| migrations / generations / users | **12 / 49 / 16** |

Public TCP `5432` from this agent after 4E: **connection refused** (errno 111). Listeners remain `127.0.0.1:5432` and `10.77.0.1:5432` only.

| URL | HTTP | Body |
|-----|------|------|
| `https://api-staging.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `https://api.vividworks.my/api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |

`storage` is still the existing backend. Laravel env was not changed.

**Not done in 4E:** Coolify test service (4F), production spoke, `CREATE` for future `artisan migrate`, OVH upload, RLS redesign.

---

## Phase 4F — Isolated staging app

Implemented **4 Dec 2026, 22:16 Asia/Kuala_Lumpur**. A second container on the staging VPS uses the same image as Coolify app `vividworks-laravel-staging-api` (source commit `884cd2bf0fdd2517d3e5aa13bd9fca29c95e1ab5`, 12 migration files). It is not a Coolify-managed application (`coolify.managed=false`), so a later Coolify redeploy of `api-staging` does not replace it.

| Item | Value |
|------|--------|
| Container | `vividworks-centralpg-test` |
| Network | `coolify` (Traefik `coolify-proxy`) |
| Hostname | `https://api-staging-centralpg-test.51.79.159.241.sslip.io` |
| `APP_URL` | that hostname |
| `DB_HOST` | `10.77.0.1` |
| `DB_DATABASE` | `vividworks_staging_db` |
| `DB_USERNAME` | `vividworks_staging_app` |
| `DB_SSLMODE` | `require` |
| `DB_URL` | **absent** (a copied Supabase URL would override `DB_HOST`) |
| Env file | `~/vividworks-centralpg-test/runtime.env` mode `600` |

No Cloudflare token is present in this agent or in Coolify's DNS provider tables, so `vividworks.my` DNS was not changed. `sslip.io` resolves straight to the staging VPS and matches the preview-host pattern Coolify already uses. Let's Encrypt issued the test certificate through the existing Traefik resolver.

### Database identity inside the test container

`php` bootstrap on `vividworks-centralpg-test`:

| Field | Value |
|-------|--------|
| `current_database()` | `vividworks_staging_db` |
| `current_user` | `vividworks_staging_app` |
| `inet_server_addr()` | `10.77.0.1` |
| migrations / generations | **12 / 49** |

Public `GET /api/health` on the test host: **200** `{"ok":true,"service":"vividworks-my","storage":"postgres"}`.

### Existing staging left in place

| Check | Result |
|-------|--------|
| Coolify container `cuasxybecmgbxocno5unto0x-20261201T064452` | still **running**, started **2026-12-01T07:55:45Z** |
| Its `APP_URL` | `https://api-staging.vividworks.my` |
| Its `DB_URL` | still **Supabase** |
| `https://api-staging.vividworks.my/api/health` | **200** |
| `https://api.vividworks.my/api/health` | **200** |
| `vividworks-platform-staging-api` | still running; not modified |

Mail and callback secrets were copied so the image can boot. No register, mail, or n8n call was made against the test host.

### Rollback (test container only)

```bash
sudo docker rm -f vividworks-centralpg-test
rm -f ~/vividworks-centralpg-test/runtime.env
```

That removes the Traefik route. It does not change `api-staging`, Supabase, or Central PostgreSQL.

**Not done in 4F:** CRUD acceptance (4G), `vividworks.my` test hostname, production spoke.

---

## Phase 4G — Staging acceptance

Executed **4 Dec 2026, 22:18 Asia/Kuala_Lumpur** against `https://api-staging-centralpg-test.51.79.159.241.sslip.io` only. `https://api-staging.vividworks.my` was checked for health only (no writes).

### HTTP smoke (runbook §12–13)

| Test | Result |
|------|--------|
| `GET /api/health` | **200** |
| `POST /api/register` (invalid) | **422** |
| `POST /api/register` (valid, `i1-centralpg-4g-20261204T141856Z@test.vividworks.invalid`) | **201** |
| `POST /api/login` | **200** (`email_verified: false`) |
| `POST /api/logout` (Sanctum) | **200** |
| `POST /api/ai/design-generations` (unique `project_id` / `request_id`) | **200** `received: true`, new `generation_id` persisted |
| `GET /api/health` on `api-staging.vividworks.my` | **200** (Supabase backend unchanged) |

No I2 HTTP routes exist on this image. I2 data is verified read-only below.

### Database identity (test container)

Same as 4F: `vividworks_staging_db`, user `vividworks_staging_app`, server `10.77.0.1`.

### Row counts vs post-4E restore baseline

| Table / metric | Post-4E | After 4G | Delta |
|----------------|---------|----------|-------|
| `migrations` | 12 | 12 | 0 |
| `generations` | 49 | 50 | **+1** (F1 invoke test) |
| `users` | 16 | 17 | **+1** (I1 register test) |
| `tenants` | 2 | 2 | 0 |
| `projects` | 3 | 3 | 0 |
| `personal_access_tokens` | 16 | 16 | 0 (login token revoked on logout) |
| `max(migrations.id)` | 12 | 12 | 0 |
| `distinct project_id` in `generations` | 49 | 50 | **+1** |

Pre-migration Supabase snapshot (4D) matches the post-4E counts above. The 4G deltas are expected isolated test writes.

### Runbook acceptance criteria (§17)

| # | Criterion | Result |
|---|-----------|--------|
| A1 | WireGuard stable ≥24h | **Open** — tunnel live (handshake **2026-12-04 22:17 Asia/Kuala_Lumpur**). Hub spoke first brought up ~09h earlier same day |
| A2 | Restore completes | **Met** (4E) |
| A3 | 12 migrations + full table set | **Met** |
| A4 | Row counts match pre-migration baseline | **Met** before 4G writes; **Met with documented +2 rows** after intentional smoke |
| A5 | App role read/write | **Met** (4E read + 4G write) |
| A6 | F1 on test service | **Met** (`design-generations` persisted rows) |
| A7 | I1 register/login | **Met** |
| A8 | I2 data visible | **Met** (`tenants=2`, `projects=3` via app DB). No tenant HTTP routes on image |
| A9 | Off-host backup restorable | **Met** (4D drill) |
| A10 | Rollback drill once | **Deferred** — procedure in §16; test container kept for owner review |
| A11 | `current_database()` / `inet_server_addr()` | **Met** (4F / 4G) |

### n8n (runbook §14)

Not run. W2 callback to the test host was not configured.

**Not done in 4G:** production spoke, cutover, rollback destruction drill, `vividworks.my` alias for the test host.

---

## Phase 4H — Production preparation (no cutover)

Implemented **4 Dec 2026, 22:24–22:26 Asia/Kuala_Lumpur**. Scope is **infrastructure and backup only**. `https://api.vividworks.my` stayed on Supabase (`GET /api/health` **200** before and after).

### Production Laravel host (`vividworks-vm100`)

| Check | Result |
|-------|--------|
| App path | `/var/www/vividworks-api` |
| `APP_ENV` | `production` |
| DB | Supabase pooler (`DB_HOST=aws-1-ap-northeast-1.pooler.supabase.com`, user `postgres.ihjmwiytiqajejnnvroi`) |
| Migration files on disk | **5** (F1 only) |
| `wg` / `wg-quick@wg0` | **Installed** via Proxmox `qm guest exec 100` (4 Dec 2026). `enabled` + `active` |
| `sudo` | Still **password required** for SSH user — spoke brought up via guest agent, not owner `install-wireguard.sh` |

### Central PG — production database shell

| Object | Status |
|--------|--------|
| `vividworks_production_db` | **Created**, empty (`public` tables **0**) |
| `vividworks_production_app` | **Created** — password in hub `~/.vividworks-central-pg/production-app.password.env` (not in git). Mirror into Cloud Agent as `VIVIDWORKS_PRODUCTION_POSTGRES_PASSWORD` when ready |
| `pg_hba` | `hostssl vividworks_production_db vividworks_production_app 10.77.0.3/32 scram-sha-256` — must sit **above** the catch-all `host all all 0.0.0.0/0 reject` (fixed on hub 4 Dec 2026, ~22:47 Asia/Kuala_Lumpur) |

No data loaded into `vividworks_production_db` in 4H (cutover gate).

### WireGuard — production spoke

| Item | Value |
|------|--------|
| Hub peers | **2** (staging `10.77.0.2` + production `10.77.0.3`) |
| Production spoke public key | `Nqj9m0Y2Ca5/lnwwCnORmnyFKUU7byzCe2w5KT3WljQ=` |
| vm100 `wg0` | Installed from `~/vividworks-centralpg-phase4h-pending/` ( **`DNS` line removed** — `resolvconf` absent, caused `wg-quick` exit 127) |
| Hub route | `10.77.0.3 dev wg0` present after `wg-quick@wg0` restart (needed manual add once when route was missing and TCP to `:5432` timed out) |

**Spoke verification (4 Dec 2026, ~22:47 Asia/Kuala_Lumpur):**

| Check | Result |
|-------|--------|
| Hub ↔ vm100 WG handshake | **OK** (latest handshake observed both sides) |
| ICMP `ping 10.77.0.1` | **Not a pass/fail signal** (often 100% loss; `install-wireguard.sh` previously used `set -e` on ping and exited before `wireguard_install_ok` even when the tunnel worked) |
| `psql` `sslmode=require` as `vividworks_production_app` | **OK** — `inet_server_addr()` **`10.77.0.1`**, `public` tables **0** |

### Supabase production logical backup

| Field | Value |
|-------|--------|
| Source | `vividworks-production` ref `ihjmwiytiqajejnnvroi` |
| Dump method | `pg_dump` on **vm100** reading `/var/www/vividworks-api/.env` (password not logged) |
| Hub path | `/var/backups/vividworks-central-pg/pre-migration-production/vividworks-production_pre-centralpg_20261204T142529Z.dump` |
| Dump size / SHA-256 | **23,876** bytes / `62e322bcb70fd3ed04a4c78e3d0b2551d377edce8e0ba867912c1c6cee66e0f7` |
| GPG size / SHA-256 | **4,792** bytes / `db983a543be0ff1421fae4e88d3c303f2efef2024c16a7b2a9a367717d54991a` |
| Manifest | `manifest_20261204T142529Z.txt` alongside dump on hub |

**Supabase live counts (read-only, 4H):** migrations **5**, generations **0**, inquiries **0**.

### Restore verification (Central PG 18.6, temp DB)

| Check | Result |
|-------|--------|
| `public.migrations` | **5** |
| `public.generations` | **0** |
| Public tables | **9** |
| Target `vividworks_production_db` | **Unchanged** (still empty) |

### Explicit non-actions (4H)

- Did **not** change `/var/www/vividworks-api/.env` or repoint `api.vividworks.my`.
- Did **not** load the production dump into `vividworks_production_db`.
- Did **not** enable I1/I2 on production (schema not in Supabase prod today).
- Did **not** upload to OVH S3 (B2 partial — hub + interim path only).

---

## Blockers

### B1 — Central PostgreSQL hub SSH

**Resolved** 4 Dec 2026.

### B2 — OVH Object Storage (Restic + Rclone)

**Partial (5 Dec 2026).** Google Drive = **4D archive only**. Off-host: **OVH** via **Restic** + **Rclone** — `CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md`.

| Item | Status |
|------|--------|
| Hub stack | restic 0.18.1 + rclone; `vividworks-ovh-restic-backup.timer` enabled (03:20 UTC) |
| Legacy | `vividworks-central-pg-backup.timer` disabled until OVH path verified |
| Blocker | No OVH endpoint/bucket/S3 keys/`RESTIC_PASSWORD` in agent |
| Unblock | `push-ovh-backup-env-to-hub.sh` + backup service + restore drill |

**Owner:** OVH pre-flight checklist in architecture doc; six Cursor secrets.

### B3 — Production VM100 sudo / WireGuard spoke

**Resolved** 4 Dec 2026, ~22:47 Asia/Kuala_Lumpur.

| Path | Outcome |
|------|---------|
| Owner `sudo bash ~/vividworks-centralpg-phase4h-pending/install-wireguard.sh` | Still valid if guest-agent path is unavailable |
| Proxmox `CURSOR_PVE_SSH_*` + `qm guest exec 100` | Used this run: `wireguard` package, `wg0.conf` (no `DNS=`), `systemctl enable --now wg-quick@wg0` |
| Hub fixes during verification | `ip route add 10.77.0.3/32 dev wg0` when route missing; reorder `pg_hba` production line above catch-all `reject` |

`wg-quick@wg0` is **enabled** on vm100. Production `psql` smoke to `vividworks_production_db` **passed**.

---

## Phase 4I — Load production database

Implemented **4 Dec 2026, 23:00–23:01 Asia/Kuala_Lumpur**. Source: hub pre-migration dump `vividworks-production_pre-centralpg_20261204T142529Z.dump` (SHA-256 from 4H unchanged). `pg_restore` 18.6 into `vividworks_production_db` as local `postgres` with `--no-owner --role=vividworks_migration --exit-on-error`, TOC list excluding `rls_auto_enable()` (same pattern as 4E).

### Row counts (match 4H restore drill)

| Check | Result |
|-------|--------|
| `public` tables | **9** |
| `public.migrations` | **5** |
| `public.generations` | **0** (pre-smoke) |

### Ownership and grants

`REASSIGN OWNED BY vividworks_migration TO vividworks_production_app` plus DML grants and default privileges on `public` (mirrors 4E). Nine F1 tables owned by `vividworks_production_app`.

### Connectivity

From vm100 spoke, `psql` as `vividworks_production_app`: **5** migrations / **0** generations before acceptance writes.

**Not done:** load into `api.vividworks.my` runtime, I1/I2 tables, OVH upload.

---

## Phase 4J — Isolated production test app (vm100)

Implemented **4 Dec 2026, 23:01–23:02 Asia/Kuala_Lumpur**. vm100 has **no Docker**; canonical production remains **nginx + php-fpm** → Supabase.

| Item | Value |
|------|--------|
| Listener | `http://127.0.0.1:19081` on vm100 only (not on public DNS) |
| Code path | Same tree `/var/www/vividworks-api` as production |
| DB override | `DB_HOST=10.77.0.1`, `DB_DATABASE=vividworks_production_db`, `DB_USERNAME=vividworks_production_app`, `DB_SSLMODE=require`, `DB_URL` cleared |
| Bootstrap | `php artisan config:clear` before `php artisan serve` (required: `bootstrap/cache/config.php` was caching Supabase) |
| Launcher | `~/vividworks-centralpg-prod-test/serve.sh` mode `700` (contains DB password — not in git) |

**Not done:** public hostname, nginx vhost, owner `sudo` site deploy.

### Rollback (test listener only)

```bash
pkill -f 'artisan serve --host=127.0.0.1 --port=19081'
rm -rf ~/vividworks-centralpg-prod-test
```

Does not change `api.vividworks.my` or Central PostgreSQL data.

---

## Phase 4K — Production acceptance (F1 scope)

Executed **4 Dec 2026, 23:02 Asia/Kuala_Lumpur** against `http://127.0.0.1:19081` on vm100 only. `https://api.vividworks.my/api/health` checked read-only.

| Test | Result |
|------|--------|
| `GET /api/health` (loopback test) | **200** |
| `POST /api/ai/design-generations` (unique `project_id` / `request_id`) | **200** `received: true`, generation persisted on **Central PG** |
| `GET https://api.vividworks.my/api/health` | **200** (Supabase backend unchanged) |

**Out of scope:** I1 `register` / `login` — production schema has **no** `users` table (5 migrations / F1 only). First mistaken smoke before `config:clear` did not write to Central PG; documented retry after cache clear.

### Row counts vs post-4I baseline

| Metric | Post-4I | After 4K | Delta |
|--------|---------|----------|-------|
| `migrations` | 5 | 5 | 0 |
| `generations` | 0 | 1 | **+1** (`req-20261204T150224Z`, status `invoking`) |

---

## Phase 4L — Production cutover (api.vividworks.my)

Executed **4 Dec 2026, 23:10 Asia/Kuala_Lumpur** with owner approval (Cloud Agent). **Scope:** Laravel production `.env` on vm100 only; nginx `server_name` unchanged.

### Pre-cutover parity (live Supabase vs Central PG)

| Source | migrations | generations |
|--------|------------|---------------|
| Supabase (production `.env`, read-only) | **5** | **1** |
| Central PG `vividworks_production_db` | **5** | **1** |

### Actions on vm100

| Step | Result |
|------|--------|
| Backup | `.env.supabase-backup-20261204T151032Z` beside app `.env` |
| Stop loopback test | `artisan serve` on `127.0.0.1:19081` stopped |
| `.env` DB target | `DB_HOST=10.77.0.1`, `DB_DATABASE=vividworks_production_db`, `DB_USERNAME=vividworks_production_app`, `DB_SSLMODE=require`; no `DB_URL` |
| Cache | `php artisan config:clear` + `cache:clear` |
| `php-fpm` reload | **Skipped** — deploy user has no `sudo -n`; health verified without reload |

### Post-cutover verification

| Check | Result |
|-------|--------|
| `php artisan db:show` | DB `vividworks_production_db`, host `10.77.0.1`, user `vividworks_production_app`, server PG **18.6** |
| `php artisan tinker` `inet_server_addr()` | **`10.77.0.1/32`** |
| `GET https://api.vividworks.my/api/health` | **200** `storage: postgres` |

### Rollback

Repo script: `docs/infrastructure/scripts/vm100-rollback-centralpg-to-supabase.sh` (restore latest or `BACKUP=...` backup, `config:clear`, optional `php8.4-fpm` reload with sudo).

**Not done:** Supabase project decommission, I1/I2 on production, `php artisan config:cache` rebuild, OVH S3 backups.

---

## Phase 4N — Staging cutover (api-staging.vividworks.my)

Executed **4 Dec 2026, 23:29 Asia/Kuala_Lumpur** (owner request after 4L).

### Target

| Item | Value |
|------|--------|
| Coolify app | `vividworks-laravel-staging-api` (`cuasxybecmgbxocno5unto0x`) |
| Public URL | `https://api-staging.vividworks.my` |
| Env file | `/data/coolify/applications/cuasxybecmgbxocno5unto0x/.env` |
| Container (post-cutover) | `cuasxybecmgbxocno5unto0x-20261201T075611` |

### Actions

| Step | Result |
|------|--------|
| Backup | `.env.supabase-backup-*` alongside Coolify `.env` |
| DB config | Removed `DB_URL`; set `DB_HOST=10.77.0.1`, `DB_DATABASE=vividworks_staging_db`, `DB_USERNAME=vividworks_staging_app`, `DB_SSLMODE=require` |
| Redeploy | `sudo docker compose … up -d --force-recreate` |
| Orphan | Stopped prior container `cuasxybecmgbxocno5unto0x-20261201T064452` (still had Supabase env) |
| Cache | `php artisan config:clear` in new container |

### Verification

| Check | Result |
|-------|--------|
| `db:show` | `vividworks_staging_db` @ **10.77.0.1**, PG **18.6** |
| `inet_server_addr()` | **10.77.0.1/32** |
| migrations / generations | **12 / 50** (matches Central PG post-4G) |
| `GET https://api-staging.vividworks.my/api/health` | **200** |
| `GET https://api.vividworks.my/api/health` | **200** (production unchanged) |

### Rollback

`docs/infrastructure/scripts/coolify-staging-rollback-centralpg-to-supabase.sh` on staging VPS.

**Follow-up (same evening):** Coolify DB env synced; test container removed — see below.

---

## Phase 4N follow-up — Coolify UI env sync + test teardown

Executed **4 Dec 2026, ~23:45 Asia/Kuala_Lumpur** (owner request).

### Coolify UI / database (`applications.id = 4`)

On-disk `.env` already matched Central PG after 4N; **`coolify-db.environment_variables`** still held encrypted **`DB_URL`** (prod + preview rows). A UI redeploy could have rewritten `.env` back to Supabase.

| Step | Result |
|------|--------|
| Remove `DB_URL` | Deleted rows for app `4` (non-preview + preview) |
| Upsert Central PG keys | `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE` — both `is_preview` **f** and **t** |
| Method | `docker exec coolify php artisan tinker` using `EnvironmentVariable` model (Laravel `encrypted` cast) |

**No** Coolify redeploy was triggered; live container and on-disk `.env` unchanged.

### Test stack removal (staging VPS)

| Step | Result |
|------|--------|
| `docker rm -f vividworks-centralpg-test` | Container removed (was healthy) |
| `~/vividworks-centralpg-test/` | Already absent on deploy user home |

### Verification

| Check | Result |
|-------|--------|
| Coolify DB keys | No `DB_URL`; fourteen `DB_*` rows (7 keys × preview/non-preview) |
| `GET https://api-staging.vividworks.my/api/health` | **200** |

### Coolify list view **Degraded** (owner screenshot)

API was already **200** on `/api/health`; Coolify still showed **`vividworks-laravel-staging-api` → Degraded** because:

| Cause | Fix |
|-------|-----|
| Stale DB status `degraded:unhealthy` after 4N recreate + stopped orphan `…064452` | Removed exited container `cuasxybecmgbxocno5unto0x-20261201T064452` |
| Coolify `health_check_path` was `/` (404 on Laravel API) | Set `/api/health`, enabled health check on app id **4** |
| UI badge lag | Set application status `running:healthy` in `coolify-db` (refresh Coolify page) |

Live container `…075611` Docker health: **`curl http://127.0.0.1/fpm-ping`** → healthy throughout.

### Coolify configuration page **500** (`The payload is invalid`)

Opening **vividworks-laravel-staging-api** configuration threw **500** because `environment_variables.id=31` (`FRONTEND_URL`) was stored as **plaintext** in Postgres, not Laravel-encrypted JSON — Coolify could not decrypt when rendering Livewire env UI.

| Fix | Result |
|-----|--------|
| Re-encrypt from on-disk `.env` via `encrypt()` + `DB::table` update (id 31) | Value prefix `eyJpdiI6…` |
| Add missing preview row for `FRONTEND_URL` | Inserted `is_preview=t` |
| Decrypt scan app id **4** | **34/34** variables OK |
| `view:clear` + `cache:clear` | Coolify container |

**Not caused by Central PG env sync** — pre-existing corrupt row; surfaced when opening configuration after cutover.

### Coolify **Redeploy** (owner request)

Executed **5 Dec 2026, ~00:05 Asia/Kuala_Lumpur** via `queue_application_deployment()` (deployment `4froqxeh746q8vw3am0bqnwe`).

| Check | Result |
|-------|--------|
| Deployment status | **finished** (~75s) |
| New container | `cuasxybecmgbxocno5unto0x-20261204T160511` (healthy) |
| On-disk `.env` | Central PG; **no `DB_URL`** |
| `db:show` / tinker | **12** migrations, **50** generations; `inet_server_addr()` **10.77.0.1/32** |
| `GET …/api/health` | **200** |
| Coolify app status | **running:healthy** (after sentinel refresh) |

Pre-deploy `config_hash` ≠ `deploymentConfigurationHash()` (“Changes pending”); post-deploy aligned.

---

## What changed on the servers

- Installed `wireguard` on the hub and on the staging VPS (4B).
- Created staging database and roles; PostgreSQL listens on WireGuard (4C).
- Stored pre-migration Supabase dump (plain + gpg) on hub; verified `pg_restore` on PG 18 (4D).
- Installed hub backup script for daily `vividworks_staging_db` dumps.
- Loaded that dump into `vividworks_staging_db` and granted the app role DML (4E).
- Started `vividworks-centralpg-test` on the staging VPS, pointed only at Central PG (4F).
- Created `vividworks_production_db`, production backup on hub, hub + vm100 WG production spoke (4H); spoke `psql` verified (B3 closed).
- Loaded production Supabase dump into `vividworks_production_db` and granted app role DML (4I).
- Started loopback Central-PG test listener on vm100 (`127.0.0.1:19081`) with `config:clear` (4J–4K).
- Did **not** change UFW, `ip_forward`, or Coolify staging application records.
- **4L:** repointed production Laravel `.env` on vm100 to Central PG (`api.vividworks.my` traffic).
- **4N:** repointed Coolify staging API (`api-staging.vividworks.my`) to Central PG; synced Coolify `environment_variables` (removed `DB_URL`); removed `vividworks-centralpg-test`.

---

## Next steps

1. **Parallel window (active):** monitor production per `CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md`; append `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md` daily.
2. **ChatGPT handoff:** `docs/operations/CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md` (database → backup timeline + pending §6).
3. **Merge PR #19** to `main` when Khairul approves (execution log + backup scripts).
4. **B2 follow-up:** Restic restore drill; optional upload legacy `pre-migration*` dumps to OVH.
5. **Owner:** `sudo systemctl reload php8.4-fpm` on vm100 after future `.env` edits (optional hygiene post-4L).
6. **Staging parallel window (optional):** keep Supabase staging project for rollback like production 4M.
7. I1/I2 on production remains gated (Identity Gate + `artisan migrate` on vm100 when approved).
8. After stable window: Supabase decommission planning (Phase 2 §7).

---

## Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-03 | Initial Phase 4A; staging host verified; blockers B1, B2 |
| 0.2 | 2026-12-04 13:12 Asia/Kuala_Lumpur | Live hub baseline. Phase 4B hub + staging spoke. B1 closed. Production spoke not added |
| 0.3 | 2026-12-04 16:45 Asia/Kuala_Lumpur | Phase 4C: `vividworks_staging_db`, roles, listen on WG, `psql` verified from staging spoke |
| 0.4 | 2026-12-04 17:05 Asia/Kuala_Lumpur | Phase 4D: Supabase dump, gpg, Google Drive, hub restore drill (12 migrations / 49 generations) |
| 0.5 | 2026-12-04 21:24 Asia/Kuala_Lumpur | Phase 4E: load dump into `vividworks_staging_db`, app ownership and DML grants, spoke `psql` 12/49/16 |
| 0.6 | 2026-12-04 22:16 Asia/Kuala_Lumpur | Phase 4F: isolated container on Central PG; `api-staging` still Supabase |
| 0.7 | 2026-12-04 22:18 Asia/Kuala_Lumpur | Phase 4G: acceptance smoke on test host; +1 user, +1 generation |
| 0.8 | 2026-12-04 22:26 Asia/Kuala_Lumpur | Phase 4H: production DB shell, backup + restore drill, hub WG peer; vm100 spoke pending sudo |
| 0.9 | 2026-12-04 22:48 Asia/Kuala_Lumpur | B3 closed: vm100 production WG spoke online; hub `pg_hba` order + route; production `psql` smoke OK |
| 1.0 | 2026-12-04 23:02 Asia/Kuala_Lumpur | 4I–4K: production dump on Central PG; vm100 loopback test app; F1 acceptance +1 generation |
| 1.1 | 2026-12-04 23:10 Asia/Kuala_Lumpur | 4L: production cutover — `api.vividworks.my` Laravel `.env` → Central PG; Supabase `.env` backup retained |
| 1.2 | 2026-12-04 23:11 Asia/Kuala_Lumpur | 4M: parallel-window monitoring plan + baseline snapshot; Supabase decommission not started |
| 1.3 | 2026-12-04 23:29 Asia/Kuala_Lumpur | 4N: staging cutover — `api-staging.vividworks.my` → Central PG (Coolify) |
| 1.4 | 2026-12-04 23:45 Asia/Kuala_Lumpur | 4N follow-up: Coolify DB env sync (no `DB_URL`); removed `vividworks-centralpg-test` |
| 1.5 | 2026-12-04 23:50 Asia/Kuala_Lumpur | Coolify staging app: fix Degraded badge (orphan container, `/api/health`, `running:healthy`) |
| 1.6 | 2026-12-04 23:57 Asia/Kuala_Lumpur | Fix Coolify config 500: re-encrypt corrupt `FRONTEND_URL` env row |
| 1.7 | 2026-12-05 00:05 Asia/Kuala_Lumpur | Coolify redeploy staging API; `.env` + health verified on Central PG |
| 1.8 | 2026-12-05 12:32 Asia/Kuala_Lumpur | B2: hub daily backup script (prod+staging), gpg, systemd timer; OVH upload awaits credentials |
| 1.9 | 2026-12-05 12:38 Asia/Kuala_Lumpur | B2: Restic+Rclone OVH architecture; hub install; blocked on OVH panel secrets |
| 2.0 | 2026-12-05 21:10 Asia/Kuala_Lumpur | B2 **complete:** OVH backup.env, hub `backup.env`, restic backups + timer; ChatGPT handoff DB→backup |
| 2.1 | 2026-12-05 21:25 Asia/Kuala_Lumpur | Restore drill: strict pg_restore/verify; 4M day 3; hub drill script differs from repo until redeploy |
