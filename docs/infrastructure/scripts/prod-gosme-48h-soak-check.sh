#!/usr/bin/env bash
# Read-only 48h post–Phase B soak assessment (no production mutation).
#
# Phase B cutover reference: 2026-12-12T05:15:39Z (nginx backup suffix in ops log).
# Usage: ./docs/infrastructure/scripts/prod-gosme-48h-soak-check.sh
set -euo pipefail

CUTOVER_EPOCH="$(date -u -d '2026-12-12 05:15:39' +%s)"
NOW_EPOCH="$(date -u +%s)"
ELAPSED_H=$(( (NOW_EPOCH - CUTOVER_EPOCH) / 3600 ))
ELAPSED_M=$(( ((NOW_EPOCH - CUTOVER_EPOCH) % 3600) / 60 ))
NEED_H=48
PASSED="no"
if (( ELAPSED_H >= NEED_H )); then
  PASSED="yes"
fi

echo "soak_cutover_utc=2026-12-12T05:15:39Z"
echo "soak_check_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "elapsed_hours=${ELAPSED_H}"
echo "elapsed_minutes_remainder=${ELAPSED_M}"
echo "window_48h_met=${PASSED}"

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
if ./docs/infrastructure/scripts/validate-gosme-deploy-readiness.sh; then
  echo "deploy_readiness=ok"
else
  echo "deploy_readiness=fail"
  exit 1
fi

VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

HEALTH_OK_COUNT="$(ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" \
  'grep -c health_ok ~/logs/api-health-watch.log 2>/dev/null || echo 0')"
echo "vm100_health_ok_log_lines=${HEALTH_OK_COUNT}"

curl -fsS "https://api.vividworks.my/api/health" | python3 -c "import json,sys; j=json.load(sys.stdin); assert j.get('ok') is True"
curl -fsS "https://api-staging.vividworks.my/api/health" | python3 -c "import json,sys; j=json.load(sys.stdin); assert j.get('ok') is True"
echo "public_health=ok"

if [[ "$PASSED" == "yes" ]]; then
  echo "soak_verdict=PASS"
  exit 0
fi
echo "soak_verdict=PENDING (re-run after 48h from cutover)"
exit 0