#!/usr/bin/env bash
# Run from Cursor Cloud Agent: 4M parallel-window checks (read-only).
# Requires: CURSOR_VM100_SSH_*, VIVIDPREVIEW_SSH_* (see COOLIFY-VPS-SSH-ACCESS doc).
# Optional hub probes: CURSOR_CENTRAL_PG_SSH_*.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: run-centralpg-4m-check.sh [--suggest-row DAY]

  DAY   Next monitoring-log day number (6 or 7 while window open).

Without --suggest-row, prints probe output only.
With --suggest-row, also prints a markdown table row for CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md.
EOF
}

SUGGEST_DAY=""
if [[ "${1:-}" == "--suggest-row" ]]; then
  SUGGEST_DAY="${2:?DAY number required}"
  shift 2
elif [[ -n "${1:-}" ]]; then
  usage >&2
  exit 2
fi

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
STAMP="$(TZ=Asia/Kuala_Lumpur date '+%Y-%m-%d %H:%M')"
echo "=== 4m_check $STAMP MYT ==="

PROD_API="$(curl -sS -o /dev/null -w '%{http_code}' https://api.vividworks.my/api/health)"
STAGING_API="$(curl -sS -o /dev/null -w '%{http_code}' https://api-staging.vividworks.my/api/health)"
echo "prod_api=$PROD_API"
echo "staging_api=$STAGING_API"

VM_KEY="$(mktemp)"
HUB_KEY=""
trap 'rm -f "$VM_KEY" "${HUB_KEY:-}"' EXIT
export SSH_KEY="${CURSOR_VM100_SSH_KEY:?}"
# pragma: allowlist secret
"$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"

mapfile -t VM_LINES < <(
  ssh -i "$VM_KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new \
    "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" \
    'set -euo pipefail
wg=$(systemctl is-active wg-quick@wg0)
cd /var/www/vividworks-api
db=$(php artisan tinker --execute="echo DB::selectOne(\"select inet_server_addr()::text as a\")->a;" 2>/dev/null | tail -1)
mig=$(php artisan tinker --execute="echo DB::table(\"migrations\")->count();" 2>/dev/null | tail -1)
gen=$(php artisan tinker --execute="echo DB::table(\"generations\")->count();" 2>/dev/null | tail -1)
day=$(date -u +%Y-%m-%d)
sql=0
if [[ -f storage/logs/laravel.log ]]; then
  sql=$(grep "$day" storage/logs/laravel.log 2>/dev/null | grep -ciE "SQLSTATE|connection refused|FATAL.*database" || true)
fi
printf "%s\n%s\n%s\n%s\n%s\n" "$wg" "$db" "$mig" "$gen" "$sql"' 2>/dev/null
)
VM_WG="${VM_LINES[0]:-}"
VM_DB="${VM_LINES[1]:-}"
VM_MIG="${VM_LINES[2]:-}"
VM_GEN="${VM_LINES[3]:-}"
VM_SQL="${VM_LINES[4]:-}"
echo "vm100_wg=$VM_WG"
echo "vm100_db=$VM_DB"
echo "vm100_migrations=$VM_MIG"
echo "vm100_generations=$VM_GEN"
echo "vm100_sql_errors=$VM_SQL"

export VIVIDPREVIEW_SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}"
export VIVIDPREVIEW_SSH_USER="${VIVIDPREVIEW_SSH_USER:?}"
mapfile -t STG_LINES < <(
  "$VW_SITE/.github/scripts/ssh-preview-vps.sh" \
    'set -euo pipefail
cid=$(sudo docker ps -q -f name=cuasxybecmgbxocno5unto0x- | head -1)
db=$(sudo docker exec "$cid" php artisan tinker --execute="echo DB::selectOne(\"select inet_server_addr()::text as a\")->a;" 2>/dev/null | tail -1)
mig=$(sudo docker exec "$cid" php artisan tinker --execute="echo DB::table(\"migrations\")->count();" 2>/dev/null | tail -1)
gen=$(sudo docker exec "$cid" php artisan tinker --execute="echo DB::table(\"generations\")->count();" 2>/dev/null | tail -1)
printf "%s\n%s\n%s\n%s\n" "$cid" "$db" "$mig" "$gen"' 2>/dev/null
)
STAGING_CID="${STG_LINES[0]:-}"
STAGING_DB="${STG_LINES[1]:-}"
STAGING_MIG="${STG_LINES[2]:-}"
STAGING_GEN="${STG_LINES[3]:-}"
echo "staging_container=$STAGING_CID"
echo "staging_db=$STAGING_DB"
echo "staging_migrations=$STAGING_MIG"
echo "staging_generations=$STAGING_GEN"

HUB_WG=""
HUB_RESTIC_TIMER=""
if [[ -n "${CURSOR_CENTRAL_PG_SSH_KEY:-}" && -n "${CURSOR_CENTRAL_PG_SSH_HOST:-}" && -n "${CURSOR_CENTRAL_PG_SSH_USER:-}" ]]; then
  HUB_KEY="$(mktemp)"
  export SSH_KEY="$CURSOR_CENTRAL_PG_SSH_KEY"
  # pragma: allowlist secret
  "$VW_SITE/.github/scripts/write-ssh-key.sh" "$HUB_KEY"
  mapfile -t HUB_LINES < <(
    ssh -i "$HUB_KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new \
      "${CURSOR_CENTRAL_PG_SSH_USER}@${CURSOR_CENTRAL_PG_SSH_HOST}" \
      'timer=$(systemctl is-active vividworks-ovh-restic-backup.timer 2>/dev/null || echo unknown)
hs=$(sudo wg show wg0 2>/dev/null | grep -m1 "latest handshake" | sed "s/^[[:space:]]*//" || echo wg_unavailable)
printf "%s\n%s\n" "$timer" "$hs"' 2>/dev/null
  )
  HUB_RESTIC_TIMER="${HUB_LINES[0]:-}"
  HUB_WG="${HUB_LINES[1]:-}"
  rm -f "$HUB_KEY"
  echo "hub_restic_timer=$HUB_RESTIC_TIMER"
  echo "hub_wg=$HUB_WG"
fi

if [[ -n "$SUGGEST_DAY" ]]; then
  stg_note="staging ${STAGING_MIG:-?}/${STAGING_GEN:-?} via Coolify SSH"
  [[ -n "$HUB_RESTIC_TIMER" ]] && stg_note="$stg_note; restic timer $HUB_RESTIC_TIMER"
  wg_note="active"
  [[ -n "$HUB_WG" ]] && wg_note="active (${HUB_WG})"
  db_host="${VM_DB:-10.77.0.1}"
  db_host="${db_host%/32}"
  echo ""
  echo "suggested_monitoring_row=| $STAMP | $SUGGEST_DAY | 200 (prod + staging) | $db_host | ${VM_MIG:-?} | ${VM_GEN:-?} | $wg_note | ${VM_SQL:-?} | $stg_note |"
fi