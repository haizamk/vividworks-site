#!/usr/bin/env bash
# B3 G-ALERT — run synthetic publish E2E from repo (SSH to vm100 via smoke script) + webhook on failure.
#
# Usage:
#   ./docs/infrastructure/scripts/prod-gosme-b3-publish-alert-smoke.sh
#
# Env: CURSOR_VM100_SSH_*; optional GOSME_SMOKE_SLUG (default gosme-b3-smoke-YYYYMMDD)
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
export GOSME_SMOKE_SLUG="${GOSME_SMOKE_SLUG:-gosme-b3-smoke-$(date -u +%Y%m%d)}"

VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

set -a
# shellcheck source=/dev/null
ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" '[ -f "$HOME/bin/gosme-health-alert.env" ] && grep -q PROD_API_ALERT_WEBHOOK_URL "$HOME/bin/gosme-health-alert.env" && echo has_webhook=1' || true
# Load webhook for local alert only if duplicate run from agent — prefer vm100 wrapper for cron.
set +a

SMOKE_LOG="$(mktemp)"
if ! "$VW_SITE/docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh" >"$SMOKE_LOG" 2>&1; then
  TAIL="$(tail -20 "$SMOKE_LOG")"
  MSG="GOSME B3 publish-path smoke FAILED slug=${GOSME_SMOKE_SLUG} ${TAIL}"
  echo "$MSG" >&2
  ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" "bash -s" <<REMOTE || true
set -a
[ -f "\$HOME/bin/gosme-health-alert.env" ] && . "\$HOME/bin/gosme-health-alert.env"
set +a
if [[ -n "\${PROD_API_ALERT_WEBHOOK_URL:-}" ]]; then
  curl -fsS --max-time 10 -X POST -H 'Content-Type: application/json' \\
    -d "{\"text\":\"GOSME B3 smoke FAILED slug=${GOSME_SMOKE_SLUG}\"}" \\
    "\$PROD_API_ALERT_WEBHOOK_URL" >/dev/null 2>&1 || true
fi
REMOTE
  cat "$SMOKE_LOG" >&2
  exit 1
fi
cat "$SMOKE_LOG"
echo "[gosme-b3-alert] smoke_ok slug=${GOSME_SMOKE_SLUG}"