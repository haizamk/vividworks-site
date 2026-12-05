#!/usr/bin/env bash
# Run on Central PG hub with sudo. Copies backup script, optional OVH env, systemd timer.
set -euo pipefail

REPO_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_SRC="${REPO_SCRIPT_DIR}/vividworks-central-pg-backup.sh"

install -d -m 755 /usr/local/sbin
install -d -m 755 /var/backups/central-postgresql
install -m 755 "$SCRIPT_SRC" /usr/local/sbin/vividworks-central-pg-backup.sh

install -d -m 700 /etc/central-pg-backup
# GPG passphrase: /etc/central-pg-backup/backup-gpg.passphrase.env (chmod 600, not in git)

if ! command -v aws >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq awscli gpg
fi

if [[ ! -f /etc/central-pg-backup/ovh-s3.env.example ]]; then
  cat > /etc/central-pg-backup/ovh-s3.env.example <<'EOF'
# OVHcloud Object Storage (S3-compatible). Copy to ovh-s3.env (chmod 600).
# Console: Public Cloud → Object Storage → S3 users → generate keys.
# Endpoint examples (region-specific): https://s3.gra.io.cloud.ovh.net
OVH_S3_ENDPOINT=https://s3.gra.io.cloud.ovh.net
OVH_S3_REGION=gra
OVH_S3_BUCKET=your-bucket-name
OVH_S3_ACCESS_KEY=
OVH_S3_SECRET_KEY=
EOF
  chmod 600 /etc/central-pg-backup/ovh-s3.env.example
fi

cat > /etc/systemd/system/vividworks-central-pg-backup.service <<'EOF'
[Unit]
Description=VividWorks Central PostgreSQL backup (local + OVH S3)
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=oneshot
Environment=VW_PG_BACKUP_DIR=/var/backups/central-postgresql
Environment=VW_PG_CONFIG_DIR=/etc/central-pg-backup
Environment=OVH_ENV=/etc/central-pg-backup/ovh-s3.env
ExecStart=/usr/local/sbin/vividworks-central-pg-backup.sh
Nice=10
IOSchedulingClass=best-effort
EOF

cat > /etc/systemd/system/vividworks-central-pg-backup.timer <<'EOF'
[Unit]
Description=Daily VividWorks Central PG backup (03:15 UTC)

[Timer]
OnCalendar=*-*-* 03:15:00 UTC
Persistent=true
RandomizedDelaySec=300

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now vividworks-central-pg-backup.timer
echo "installed timer: $(systemctl is-active vividworks-central-pg-backup.timer)"