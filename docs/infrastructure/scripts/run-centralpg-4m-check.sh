#!/usr/bin/env bash
# Run from Cursor Cloud Agent: production parallel-window checks (read-only).
set -euo pipefail
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
STAMP="$(TZ=Asia/Kuala_Lumpur date '+%Y-%m-%d %H:%M')"
echo "=== 4m_check $STAMP MYT ==="

curl -sS -o /dev/null -w "prod_api=%{http_code}\n" https://api.vividworks.my/api/health
curl -sS -o /dev/null -w "staging_api=%{http_code}\n" https://api-staging.vividworks.my/api/health

key=$(mktemp)
export SSH_KEY="${CURSOR_VM100_SSH_KEY:?}"
# pragma: allowlist secret
"$VW_SITE/.github/scripts/write-ssh-key.sh" "$key"
ssh -i "$key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new \
  "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" \
  'systemctl is-active wg-quick@wg0; cd /var/www/vividworks-api && php artisan tinker --execute="echo DB::selectOne(\"select inet_server_addr()::text as a\")->a;"; php artisan tinker --execute="echo DB::table(\"migrations\")->count().\" \".DB::table(\"generations\")->count();"; DAY=$(date -u +%Y-%m-%d); N=$(grep "$DAY" storage/logs/laravel.log 2>/dev/null | grep -ciE "SQLSTATE|connection refused|FATAL.*database" || echo 0); echo sql_errors=$N' 2>/dev/null | tail -5
rm -f "$key"

export VIVIDPREVIEW_SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}"
export VIVIDPREVIEW_SSH_USER="${VIVIDPREVIEW_SSH_USER:?}"
"$VW_SITE/.github/scripts/ssh-preview-vps.sh" \
  'CID=$(sudo docker ps -q -f name=cuasxybecmgbxocno5unto0x- | head -1); echo staging_container=$CID; sudo docker exec $CID php artisan tinker --execute="echo DB::selectOne(\"select inet_server_addr()::text as a\")->a;"; sudo docker exec $CID php artisan tinker --execute="echo DB::table(\"migrations\")->count().\" \".DB::table(\"generations\")->count();";' 2>/dev/null | tail -4