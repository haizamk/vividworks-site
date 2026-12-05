# OVH backup setup (pointer)

**Canonical doc:** [CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md](./CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md)

- **Restic** → primary backups to OVH Object Storage (encrypted).
- **Rclone** → complementary listing/copy only (no destructive sync).
- Legacy **`aws s3 cp`** script (`vividworks-central-pg-backup.sh`) is superseded by `vividworks-ovh-restic-backup.sh` once OVH credentials are on the hub.