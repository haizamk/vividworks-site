#!/usr/bin/env bash
# Daily logical backups for Central PostgreSQL (hub). Local retention + optional OVH Object Storage (S3).
# Install: docs/infrastructure/scripts/install-vividworks-central-pg-backup-hub.sh
set -euo pipefail

: "${VW_PG_BACKUP_DIR:?VW_PG_BACKUP_DIR is required}"
: "${VW_PG_CONFIG_DIR:?VW_PG_CONFIG_DIR is required}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OVH_ENV="${OVH_ENV:-$VW_PG_CONFIG_DIR/ovh-s3.env}"
GPG_PASSPHRASE_FILE="${GPG_PASSPHRASE_FILE:-$VW_PG_CONFIG_DIR/backup-gpg.passphrase.env}"

# Retention (local plain + gpg files under daily/)
RETENTION_STAGING_DAYS="${RETENTION_STAGING_DAYS:-14}"
RETENTION_PRODUCTION_DAYS="${RETENTION_PRODUCTION_DAYS:-30}"

log() { echo "[central-pg-backup] $*"; }

mapfile -t DATABASES < <(sudo -u postgres psql -At -c \
  "SELECT datname FROM pg_database WHERE datname LIKE '%_staging_db' OR datname LIKE '%_production_db' ORDER BY 1")
if ((${#DATABASES[@]} == 0)); then
  log "no databases matched *_staging_db / *_production_db"
  exit 1
fi

install -d -m 755 "$VW_PG_BACKUP_DIR"
install -d -m 700 -o postgres -g postgres "$VW_PG_BACKUP_DIR/daily"

backup_one() {
  local db=$1
  local dump="$VW_PG_BACKUP_DIR/daily/${db}_${STAMP}.dump"
  log "pg_dump $db -> $dump"
  sudo -u postgres pg_dump -Fc --no-owner --no-acl -f "$dump" "$db"
  chmod 600 "$dump"
  sha256sum "$dump" > "${dump}.sha256"

  if [[ -f "$GPG_PASSPHRASE_FILE" ]]; then
    # shellcheck disable=SC1090
    source "$GPG_PASSPHRASE_FILE"
    if [[ -n "${VIVIDWORKS_BACKUP_GPG_PASSPHRASE:-}" ]]; then
      log "gpg encrypt ${db}"
      gpg --batch --yes --symmetric --cipher-algo AES256 \
        --passphrase "$VIVIDWORKS_BACKUP_GPG_PASSPHRASE" \
        -o "${dump}.gpg" "$dump"
      chmod 600 "${dump}.gpg"
      sha256sum "${dump}.gpg" > "${dump}.gpg.sha256"
    else
      log "skip gpg: empty VIVIDWORKS_BACKUP_GPG_PASSPHRASE in $GPG_PASSPHRASE_FILE"
    fi
  else
    log "skip gpg: missing $GPG_PASSPHRASE_FILE"
  fi

  upload_ovh "$db" "$dump"
  if [[ -f "${dump}.gpg" ]]; then
    upload_ovh "$db" "${dump}.gpg"
  fi
}

upload_ovh() {
  local db=$1
  local file=$2
  local base
  base="$(basename "$file")"

  if [[ ! -f "$OVH_ENV" ]]; then
    return 0
  fi
  # shellcheck disable=SC1090
  set -a
  # shellcheck source=/dev/null
  source "$OVH_ENV"
  set +a

  if [[ -z "${OVH_S3_ENDPOINT:-}" || -z "${OVH_S3_BUCKET:-}" || -z "${OVH_S3_ACCESS_KEY:-}" || -z "${OVH_S3_SECRET_KEY:-}" ]]; then
    log "skip OVH upload: incomplete $OVH_ENV"
    return 0
  fi
  if ! command -v aws >/dev/null 2>&1; then
    log "skip OVH upload: aws CLI not installed"
    return 0
  fi

  local prefix="central-pg/${db}"
  log "s3 upload s3://${OVH_S3_BUCKET}/${prefix}/${base}"
  AWS_ACCESS_KEY_ID="$OVH_S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$OVH_S3_SECRET_KEY" \
    AWS_DEFAULT_REGION="${OVH_S3_REGION:-gra}" \
    aws --endpoint-url "$OVH_S3_ENDPOINT" s3 cp "$file" \
    "s3://${OVH_S3_BUCKET}/${prefix}/${base}"
}

prune_local() {
  local db=$1
  local days=$2
  find "$VW_PG_BACKUP_DIR/daily" -maxdepth 1 -type f -name "${db}_*.dump" -mtime "+$days" -delete 2>/dev/null || true
  find "$VW_PG_BACKUP_DIR/daily" -maxdepth 1 -type f -name "${db}_*.dump.*" -mtime "+$days" -delete 2>/dev/null || true
}

log "start STAMP=$STAMP"
for db in "${DATABASES[@]}"; do
  backup_one "$db"
done
for db in "${DATABASES[@]}"; do
  if [[ "$db" == *_staging_db ]]; then
    prune_local "$db" "$RETENTION_STAGING_DAYS"
  elif [[ "$db" == *_production_db ]]; then
    prune_local "$db" "$RETENTION_PRODUCTION_DAYS"
  fi
done
log "done"