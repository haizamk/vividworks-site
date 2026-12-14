#!/usr/bin/env bash
# Install B3 publish-path synthetic smoke + daily cron on vm100.
# Reuses existing ~/bin/gosme-health-alert.env for PROD_API_ALERT_WEBHOOK_URL.
#
# Usage:
#   ./docs/infrastructure/scripts/install-vm100-b3-publish-alert-cron.sh
#
# Optional: GOSME_B3_CRON_SCHEDULE (default: daily 03:00 UTC)
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
CRON_SCHEDULE="${GOSME_B3_CRON_SCHEDULE:-0 3 * * *}"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

scp -i "$VM_KEY" -o BatchMode=yes \
  "$VW_SITE/docs/infrastructure/scripts/prod-gosme-publish-smoke-vm100.sh" \
  "$VW_SITE/docs/infrastructure/scripts/prod-gosme-b3-publish-alert-wrapper.sh" \
  "$TARGET:~/bin/"

ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" bash -s <<REMOTE
set -euo pipefail
VW_HOME="\$(getent passwd "\$(whoami)" | cut -d: -f6)"
chmod +x "\${VW_HOME}/bin/prod-gosme-publish-smoke-vm100.sh" "\${VW_HOME}/bin/prod-gosme-b3-publish-alert-wrapper.sh"
mkdir -p "\${VW_HOME}/logs"
if [[ ! -f "\${VW_HOME}/bin/gosme-health-alert.env" ]]; then
  echo "[install-b3] missing gosme-health-alert.env — run install-vm100-health-alert-webhook.sh first" >&2
  exit 1
fi
( crontab -l 2>/dev/null | grep -v prod-gosme-b3-publish-alert-wrapper || true
  echo "${CRON_SCHEDULE} \${VW_HOME}/bin/prod-gosme-b3-publish-alert-wrapper.sh >>\${VW_HOME}/logs/b3-publish-alert-smoke.log 2>&1"
) | crontab -
echo "[install-b3] cron installed (${CRON_SCHEDULE} UTC fields)"
crontab -l | grep b3-publish || true
REMOTE

echo "[install-vm100-b3-publish-alert-cron] done (webhook env on host, not printed)"