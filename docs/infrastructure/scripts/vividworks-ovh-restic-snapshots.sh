#!/usr/bin/env bash
set -euo pipefail
VW_PG_CONFIG_DIR="${VW_PG_CONFIG_DIR:-/etc/central-pg-backup}"
BACKUP_ENV="${VW_PG_CONFIG_DIR}/backup.env"
[[ -f "$BACKUP_ENV" ]] || { echo "missing $BACKUP_ENV"; exit 2; }
# shellcheck disable=SC1090
set -a && source "$BACKUP_ENV" && set +a
export RESTIC_REPOSITORY RESTIC_PASSWORD
export AWS_ACCESS_KEY_ID="$OVH_S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$OVH_S3_SECRET_KEY"
export AWS_DEFAULT_REGION="${OVH_S3_REGION:-gra}"
restic snapshots "$@"