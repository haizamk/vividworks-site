#!/usr/bin/env bash
# SSH/SCP helper for the Coolify / preview VPS (51.79.159.241).
# Requires: VIVIDPREVIEW_SSH_KEY, VIVIDPREVIEW_SSH_USER (same user as preview-deploy.yml — OVH default login).
set -euo pipefail
HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
USER="${VIVIDPREVIEW_SSH_USER:?export VIVIDPREVIEW_SSH_USER in Cloud Agent environment (match .github/workflows/preview-deploy.yml)}"
KEY_FILE="${VIVIDPREVIEW_KEY_FILE:-}"
if [[ -z "$KEY_FILE" ]]; then
  KEY_FILE="$(mktemp)"
  trap 'rm -f "$KEY_FILE"' EXIT
  export SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?VIVIDPREVIEW_SSH_KEY is required}"
  bash "$(dirname "$0")/write-ssh-key.sh" "$KEY_FILE"
fi
KNOWN="${VIVIDPREVIEW_KNOWN_HOSTS:-$(dirname "$0")/../preview_known_hosts}"
exec ssh -i "$KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=accept-new \
  -o UserKnownHostsFile="$KNOWN" \
  "${USER}@${HOST}" "$@"