#!/usr/bin/env bash
# Primary backup: PostgreSQL + hub config → Restic repo on OVH Object Storage (S3).
set -euo pipefail

: "${VW_PG_BACKUP_DIR:?VW_PG_BACKUP_DIR is required}"
: "${VW_PG_CONFIG_DIR:?VW_PG_CONFIG_DIR is required}"

BACKUP_ENV="${VW_PG_CONFIG_DIR}/backup.env"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

log() { echo "[ovh-restic-backup] $*"; }

if [[ ! -f "$BACKUP_ENV" ]]; then
  log "missing $BACKUP_ENV — OVH/Restic not configured; exiting"
  exit 2
fi
# shellcheck disable=SC1090
set -a
source "$BACKUP_ENV"
set +a

: "${RESTIC_REPOSITORY:?RESTIC_REPOSITORY required in backup.env}"
: "${RESTIC_PASSWORD:?RESTIC_PASSWORD required in backup.env}"
: "${OVH_S3_ACCESS_KEY:?OVH_S3_ACCESS_KEY required in backup.env}"
: "${OVH_S3_SECRET_KEY:?OVH_S3_SECRET_KEY required in backup.env}"

export RESTIC_REPOSITORY RESTIC_PASSWORD
export AWS_ACCESS_KEY_ID="$OVH_S3_ACCESS_KEY"
export AWS_SECRET_ACCESS_KEY="$OVH_S3_SECRET_KEY"
export AWS_DEFAULT_REGION="${OVH_S3_REGION:-gra}"

KEEP_DAILY="${RESTIC_KEEP_DAILY:-14}"
KEEP_WEEKLY="${RESTIC_KEEP_WEEKLY:-8}"
KEEP_MONTHLY="${RESTIC_KEEP_MONTHLY:-12}"
KEEP_YEARLY="${RESTIC_KEEP_YEARLY:-2}"

if ! command -v restic >/dev/null 2>&1; then
  log "restic not installed"
  exit 1
fi

ensure_repo() {
  if ! restic snapshots >/dev/null 2>&1; then
    log "restic init (first use)"
    restic init
  fi
}

mapfile -t DATABASES < <(sudo -u postgres psql -At -c \
  "SELECT datname FROM pg_database WHERE datname LIKE '%_staging_db' OR datname LIKE '%_production_db' ORDER BY 1")
if ((${#DATABASES[@]} == 0)); then
  log "no databases matched *_staging_db / *_production_db"
  exit 1
fi

log "start STAMP=$STAMP host=$(hostname -f)"
ensure_repo

for db in "${DATABASES[@]}"; do
  log "restic stdin pg_dump $db"
  sudo -u postgres pg_dump -Fc --no-owner --no-acl "$db" | \
    restic backup --stdin --stdin-filename "postgres/${db}_${STAMP}.dump" \
      --tag "postgres,daily,${STAMP}" --host "$(hostname -s)"
done

CONFIG_PATHS=()
[[ -d /etc/wireguard ]] && CONFIG_PATHS+=(/etc/wireguard)
[[ -d "$VW_PG_CONFIG_DIR" ]] && CONFIG_PATHS+=("$VW_PG_CONFIG_DIR")
for legacy in /var/backups/central-postgresql/pre-migration /var/backups/central-postgresql/pre-migration-production; do
  [[ -d "$legacy" ]] && CONFIG_PATHS+=("$legacy")
done

if ((${#CONFIG_PATHS[@]} > 0)); then
  log "restic backup config paths (${#CONFIG_PATHS[@]})"
  restic backup "${CONFIG_PATHS[@]}" \
    --tag "config,daily,${STAMP}" --host "$(hostname -s)" \
    --exclude 'backup.env' --exclude 'rclone.conf' --exclude '*.passphrase.env'
fi

log "restic forget --prune"
restic forget \
  --keep-daily "$KEEP_DAILY" \
  --keep-weekly "$KEEP_WEEKLY" \
  --keep-monthly "$KEEP_MONTHLY" \
  --keep-yearly "$KEEP_YEARLY" \
  --prune

if command -v rclone >/dev/null 2>&1 && [[ -f "${VW_PG_CONFIG_DIR}/rclone.conf" ]]; then
  log "rclone ls (complementary, read-only)"
  rclone --config "${VW_PG_CONFIG_DIR}/rclone.conf" ls "ovh-backup:" 2>/dev/null | tail -5 || log "rclone ls skipped (check config)"
fi

restic snapshots --last | head -20
log "done"