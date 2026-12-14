#!/usr/bin/env bash
# Install/update vm100 prod-api-health-watch with optional n8n webhook alert.
#
# Usage:
#   GOSME_ALERT_WEBHOOK_URL='https://n8n.vividai.my/webhook/gosme-ops-alert' \
#     ./docs/infrastructure/scripts/install-vm100-health-alert-webhook.sh
set -euo pipefail

WEBHOOK_URL="${GOSME_ALERT_WEBHOOK_URL:?set GOSME_ALERT_WEBHOOK_URL}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

scp -i "$VM_KEY" -o BatchMode=yes \
  "$VW_SITE/docs/infrastructure/scripts/prod-api-health-watch.sh" \
  "$TARGET:~/bin/prod-api-health-watch.sh"

ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" bash -s <<REMOTE
set -euo pipefail
VW_HOME="\$HOME"
chmod +x ~/bin/prod-api-health-watch.sh
mkdir -p ~/bin ~/logs
cat > ~/bin/gosme-health-alert.env <<EOF
PROD_API_ALERT_WEBHOOK_URL=${WEBHOOK_URL}
EOF
chmod 600 ~/bin/gosme-health-alert.env
# Wrapper uses install-time home (cron may run with empty HOME)
cat > ~/bin/prod-api-health-watch-with-alert.sh <<WRAP
#!/usr/bin/env bash
set -a
[ -f "\${VW_HOME}/bin/gosme-health-alert.env" ] && . "\${VW_HOME}/bin/gosme-health-alert.env"
set +a
exec "\${VW_HOME}/bin/prod-api-health-watch.sh"
WRAP
chmod +x ~/bin/prod-api-health-watch-with-alert.sh
( crontab -l 2>/dev/null | grep -v prod-api-health-watch || true
  echo "*/5 * * * * \${VW_HOME}/bin/prod-api-health-watch-with-alert.sh >>\${VW_HOME}/logs/api-health-watch.log 2>&1"
) | crontab -
REMOTE

echo "[install-vm100-health-alert-webhook] cron now uses prod-api-health-watch-with-alert.sh (webhook set, not printed)"