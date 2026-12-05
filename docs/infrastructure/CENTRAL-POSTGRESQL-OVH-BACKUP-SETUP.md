# Central PostgreSQL — OVH Object Storage backups (B2)

Replaces **Google Drive** as the **primary off-host** destination for Central PG dumps. Google copies from Phase 4D (Supabase pre-migration) remain valid archive only; new daily backups go to **OVH**.

## What runs where

| Component | Location |
|-----------|----------|
| `pg_dump` | Central PG hub (`vividworks_staging_db`, `vividworks_production_db`) |
| Local retention | `/var/backups/central-postgresql/daily/` (14d staging, 30d production; symlink from legacy hub path if needed) |
| Off-host | OVH Object Storage bucket via S3 API (`aws s3 cp --endpoint-url …`) |
| Schedule | systemd timer `vividworks-central-pg-backup.timer` — **03:15 UTC** daily (~11:15 Asia/Kuala_Lumpur) |
| GPG | Optional symmetric encrypt using `/etc/central-pg-backup/backup-gpg.passphrase.env` (`VIVIDWORKS_BACKUP_GPG_PASSPHRASE`) |

## OVH console (one-time)

1. OVHcloud **Public Cloud** → **Object Storage** → create a bucket (e.g. region **GRA**, name e.g. `vividworks-central-pg-backups`).
2. **Users & roles** → create **S3 user** with read/write on that bucket → note **Access key** and **Secret key**.
3. Note **S3 endpoint** for the region, e.g. `https://s3.gra.io.cloud.ovh.net` ([OVH docs](https://help.ovhcloud.com/csm/en-public-cloud-storage-s3-getting-started)).

## Hub credentials file (not in git)

On the hub (sudo):

```bash
sudo cp /etc/central-pg-backup/ovh-s3.env.example /etc/central-pg-backup/ovh-s3.env
sudo chmod 600 /etc/central-pg-backup/ovh-s3.env
# edit: OVH_S3_ENDPOINT, OVH_S3_REGION, OVH_S3_BUCKET, OVH_S3_ACCESS_KEY, OVH_S3_SECRET_KEY
```

Cursor Cloud Agent secrets (same names) are used only to **push** this file once; values are never committed.

**Push from agent** (after secrets are saved in Cursor):

```bash
# agent-side helper — see scripts/push-ovh-s3-env-to-hub.sh
```

## Install / upgrade script on hub

From repo on a machine with SSH to hub:

```bash
scp docs/infrastructure/scripts/vividworks-central-pg-backup.sh \
    docs/infrastructure/scripts/install-vividworks-central-pg-backup-hub.sh \
    user@central-pg-host:/tmp/
ssh user@central-pg-host 'sudo bash /tmp/install-vividworks-central-pg-backup-hub.sh'
```

## Manual run & verify

```bash
sudo systemctl start vividworks-central-pg-backup.service
sudo journalctl -u vividworks-central-pg-backup.service -n 50 --no-pager
ls -la /var/backups/vividworks-central-pg/daily/
```

List OVH copies:

```bash
source /etc/central-pg-backup/ovh-s3.env
aws --endpoint-url "$OVH_S3_ENDPOINT" s3 ls "s3://${OVH_S3_BUCKET}/central-pg/" --recursive | tail
```

## Restore drill (quarterly)

1. Download `.dump.gpg` from `s3://…/central-pg/vividworks_production_db/`.
2. `gpg -d -o restore.dump restore.dump.gpg`
3. `sudo -u postgres createdb vividworks_restore_test`
4. `sudo -u postgres pg_restore -d vividworks_restore_test --no-owner --no-acl restore.dump`
5. Compare `migrations` / `generations` counts; `dropdb vividworks_restore_test`.

## Parallel window (4M)

Production API rollback remains **Supabase `.env` backup on vm100**, not OVH. OVH holds **Central PG** dumps after cutover.