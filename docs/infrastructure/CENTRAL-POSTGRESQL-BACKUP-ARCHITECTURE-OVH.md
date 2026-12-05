# Backup architecture — OVH Object Storage (official)

All **future** off-host backups for VividWorks infrastructure target **OVHcloud S3-compatible Object Storage** only. Google Drive (Phase 4D) is **legacy archive**, not part of ongoing backups.

**Reference:** [OVH — Object Storage with rclone](https://docs.ovhcloud.com/en/guides/storage-and-backup/object-storage/s3-rclone)

## Design principles

| # | Rule |
|---|------|
| 1 | **Restic** = primary engine (PostgreSQL dumps, selected config trees). Client-side encryption via `RESTIC_PASSWORD`. |
| 2 | **Rclone** = complementary S3 tool (`ls`, `copy`, manual recovery). **No** `rclone sync` with delete on backup buckets. |
| 3 | Endpoint, region, bucket from **OVH Control Panel** (do not guess). |
| 4 | **Private** bucket; separate S3 users/credentials per environment when needed. |
| 5 | **Retention** via `restic forget` + `prune` (snapshot policy, not destructive sync). |
| 6 | **Recovery testing** before declaring “production ready” (upload → list → restore drill). |

## Pre-flight checklist (owner — OVH Control Panel)

Before first `restic init`:

- [ ] Object Storage **tier** chosen (Standard / etc.) and **region** confirmed (e.g. GRA, SBG).
- [ ] **Endpoint** URL copied from panel (VividWorks: `https://s3.sgp.io.cloud.ovh.net/` — **Singapore SGP**).
- [ ] **Bucket** created (VividWorks: **`vividworks`**, private; versioning **enabled** in panel).
- [ ] **S3 user** access + secret key with write to that bucket only.
- [ ] **Cost** understood: storage GB-month, egress/retrieval, API operations.
- [ ] **Do not** assume credentials or bucket exist until verified in panel.

## Scope (phase 1 — Central PG hub)

| Data | Method |
|------|--------|
| PostgreSQL `*_staging_db`, `*_production_db` | `pg_dump -Fc` streamed into **restic** (`--stdin`) |
| Hub config (non-secret manifests) | `restic backup` paths: WireGuard dir, backup metadata dir |
| Pre-migration dump archives on disk | One-time / periodic restic path backup |
| vm100 / Coolify app backups | **Phase 2** — same OVH bucket prefix, separate restic repo or host tag |

Local spool (short TTL): `/var/backups/central-postgresql/restic-staging/` only if stdin backup fails.

## Credentials on hub (never in git)

File: `/etc/central-pg-backup/backup.env` (mode `600`), keys:

| Variable | Purpose |
|----------|---------|
| `OVH_S3_ENDPOINT` | S3 API URL from panel |
| `OVH_S3_REGION` | Region id (e.g. `gra`) |
| `OVH_S3_BUCKET` | Bucket name |
| `OVH_S3_ACCESS_KEY` / `OVH_S3_SECRET_KEY` | S3 user |
| `RESTIC_REPOSITORY` | e.g. `s3:https://s3.sgp.io.cloud.ovh.net/vividworks/restic/central-pg-hub` |
| `RESTIC_PASSWORD` | Restic repository encryption password |

Rclone: `/etc/central-pg-backup/rclone.conf` (mode `600`), remote name `ovh-backup` — generated from the same S3 vars.

Push from Cursor Agent after secrets are saved: `docs/infrastructure/scripts/push-ovh-backup-env-to-hub.sh`

**Cursor note:** Grok Build **app** secrets (publish) do not inject into the agent shell. Use **Cloud Agent environment secrets** with the same variable names so `push-ovh-backup-env-to-hub.sh` can run on the agent, or run that script locally with the exports set.

## Retention (default — adjust in `backup.env`)

| Policy | Default |
|--------|---------|
| `--keep-daily` | 14 |
| `--keep-weekly` | 8 |
| `--keep-monthly` | 12 |
| `--keep-yearly` | 2 |

Applied only via **`restic forget` + `prune`** on the restic repo (snapshot pruning, not bucket wipe).

## Operations

| Action | Command |
|--------|---------|
| Install / upgrade | `sudo bash install-vividworks-ovh-restic-backup-hub.sh` |
| Daily timer | `vividworks-ovh-restic-backup.timer` (03:20 UTC) |
| Manual backup | `sudo systemctl start vividworks-ovh-restic-backup.service` |
| List snapshots | `sudo -E bash vividworks-ovh-restic-snapshots.sh` |
| Restore drill | `sudo bash vividworks-ovh-restic-restore-drill.sh` |
| Rclone list (complementary) | `rclone --config /etc/central-pg-backup/rclone.conf ls ovh-backup:` |

## Declaring “ready”

1. `restic init` or `restic snapshots` succeeds against OVH.  
2. Manual backup run: **two** postgres snapshots visible.  
3. `rclone ls` shows objects under bucket prefix.  
4. Restore drill: `pg_restore` into a throwaway DB, count check, drop DB.  
5. Document run in `CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md`.

Until steps 1–4 pass, status remains **B2 partial** (local/spool only).

## What we do not do

- Google Drive for new backups  
- `rclone sync` / `aws s3 sync` with delete against backup buckets  
- Store `RESTIC_PASSWORD` or S3 secrets in git  
- Skip restore testing before sign-off  