#!/usr/bin/env bash
# Install Restic + Rclone backup stack on Central PG hub (sudo).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq restic rclone postgresql-client

install -d -m 755 /usr/local/sbin
install -d -m 755 /var/backups/central-postgresql
install -d -m 700 /etc/central-pg-backup

for f in vividworks-ovh-restic-backup.sh vividworks-ovh-restic-snapshots.sh vividworks-ovh-restic-restore-drill.sh; do
  install -m 755 "${SCRIPT_DIR}/${f}" "/usr/local/sbin/${f}"
done

if [[ ! -f /etc/central-pg-backup/backup.env.example ]]; then
  cat > /etc/central-pg-backup/backup.env.example <<'EOF'
# Copy to backup.env (chmod 600). Values from OVH Control Panel only.
OVH_S3_ENDPOINT=https://s3.sgp.io.cloud.ovh.net
OVH_S3_REGION=sgp
OVH_S3_BUCKET=vividworks
OVH_S3_ACCESS_KEY=CHANGE_ME
OVH_S3_SECRET_KEY=CHANGE_ME
RESTIC_REPOSITORY=s3:https://s3.sgp.io.cloud.ovh.net/vividworks/restic/central-pg-hub
RESTIC_PASSWORD=CHANGE_ME
RESTIC_KEEP_DAILY=14
RESTIC_KEEP_WEEKLY=8
RESTIC_KEEP_MONTHLY=12
RESTIC_KEEP_YEARLY=2
EOF
  chmod 600 /etc/central-pg-backup/backup.env.example
fi

cat > /etc/systemd/system/vividworks-ovh-restic-backup.service <<'EOF'
[Unit]
Description=VividWorks OVH Restic backup (PostgreSQL + config)
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=oneshot
Environment=VW_PG_BACKUP_DIR=/var/backups/central-postgresql
Environment=VW_PG_CONFIG_DIR=/etc/central-pg-backup
ExecStart=/usr/local/sbin/vividworks-ovh-restic-backup.sh
Nice=10
IOSchedulingClass=best-effort
EOF

cat > /etc/systemd/system/vividworks-ovh-restic-backup.timer <<'EOF'
[Unit]
Description=Daily OVH Restic backup (03:20 UTC)

[Timer]
OnCalendar=*-*-* 03:20:00 UTC
Persistent=true
RandomizedDelaySec=300

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable vividworks-ovh-restic-backup.timer
systemctl disable vividworks-central-pg-backup.timer 2>/dev/null || true

echo "restic=$(restic version | head -1)"
echo "rclone=$(rclone version | head -1)"
echo "timer=$(systemctl is-enabled vividworks-ovh-restic-backup.timer 2>/dev/null || echo disabled)"
echo "NOTE: create /etc/central-pg-backup/backup.env before first run"