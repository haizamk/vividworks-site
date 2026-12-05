#!/usr/bin/env bash
# Non-destructive restore drill: latest postgres stdin snapshot → temp DB → counts → cleanup.
set -euo pipefail
VW_PG_CONFIG_DIR="${VW_PG_CONFIG_DIR:-/etc/central-pg-backup}"
BACKUP_ENV="${VW_PG_CONFIG_DIR}/backup.env"
# shellcheck disable=SC1090
set -a && source "$BACKUP_ENV" && set +a
export RESTIC_REPOSITORY RESTIC_PASSWORD
export AWS_ACCESS_KEY_ID="$OVH_S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$OVH_S3_SECRET_KEY"
export AWS_DEFAULT_REGION="${OVH_S3_REGION:-gra}"

DRILL_DB="centralpg_restore_drill_$(date -u +%Y%m%dT%H%M%SZ)"
WORKDIR="$(mktemp -d)"
LOCAL_DUMP=""
cleanup() {
  rm -rf "$WORKDIR"
  [[ -n "$LOCAL_DUMP" && -f "$LOCAL_DUMP" ]] && rm -f "$LOCAL_DUMP"
  sudo -u postgres dropdb --if-exists "$DRILL_DB" 2>/dev/null || true
}
trap cleanup EXIT

log() { echo "[restore-drill] $*"; }
fail() { log "FAIL: $*"; exit 1; }

if [[ -n "${1:-}" ]]; then
  SNAP="$1"
else
  SNAP="$(restic snapshots --tag postgres --latest 1 | awk '/^[0-9a-f]{8} / {id=$1} END {print id}')"
  [[ -n "$SNAP" ]] || fail "no postgres snapshot found"
fi
restic snapshots --tag postgres --latest 1

log "restore snapshot=$SNAP to $WORKDIR"
restic restore "$SNAP" --include '/postgres/*' --target "$WORKDIR"

DUMP="$(find "$WORKDIR" -name '*.dump' -type f | head -1)"
[[ -n "$DUMP" ]] || fail "no .dump in restore tree"
LOCAL_DUMP="$(mktemp --tmpdir drill-restore-XXXX.dump)"
chown postgres:postgres "$LOCAL_DUMP"
install -o postgres -g postgres -m 600 "$DUMP" "$LOCAL_DUMP"

log "create drill DB $DRILL_DB"
sudo -u postgres createdb "$DRILL_DB"

log "pg_restore into $DRILL_DB"
if ! sudo -u postgres pg_restore -d "$DRILL_DB" --no-owner --no-acl --exit-on-error "$LOCAL_DUMP"; then
  fail "pg_restore exited with error"
fi

MIG_COUNT="$(sudo -u postgres psql -d "$DRILL_DB" -tAc "SELECT count(*) FROM migrations;" || true)"
GEN_COUNT="$(sudo -u postgres psql -d "$DRILL_DB" -tAc "SELECT count(*) FROM generations;" || true)"
[[ "$MIG_COUNT" =~ ^[0-9]+$ ]] || fail "migrations count missing or invalid (got: ${MIG_COUNT:-<empty>})"
[[ "$GEN_COUNT" =~ ^[0-9]+$ ]] || fail "generations count missing or invalid (got: ${GEN_COUNT:-<empty>})"
log "verified migrations=$MIG_COUNT generations=$GEN_COUNT"
if [[ "$MIG_COUNT" -lt 1 ]]; then
  fail "migrations table empty or missing (count=$MIG_COUNT)"
fi
if [[ "$GEN_COUNT" -lt 0 ]]; then
  fail "invalid generations count=$GEN_COUNT"
fi

log "drop drill DB"
sudo -u postgres dropdb "$DRILL_DB"
trap - EXIT
cleanup
log "drill OK migrations=$MIG_COUNT generations=$GEN_COUNT"