#!/usr/bin/env bash
# pragma: allowlist secret
# Stream repo tarball to preview VPS and deploy platform staff SPA (prod staff hostname).
set -euo pipefail

COMMIT="${1:-$(git -C "$(dirname "$0")/../../.." rev-parse HEAD)}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
PREVIEW_USER="${VIVIDPREVIEW_SSH_USER:?set VIVIDPREVIEW_SSH_USER}"

PREVIEW_KEY="$(mktemp)"
trap 'rm -f "$PREVIEW_KEY"' EXIT
SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"
KNOWN="${VIVIDPREVIEW_KNOWN_HOSTS:-$VW_SITE/.github/preview_known_hosts}"

ssh_opts=(-i "$PREVIEW_KEY" -o IdentitiesOnly=yes -o BatchMode=yes)
if [[ -f "$KNOWN" ]]; then
  ssh_opts+=(-o UserKnownHostsFile="$KNOWN")
else
  ssh_opts+=(-o StrictHostKeyChecking=accept-new)
fi

log() { echo "[deploy-prod-platform-staff-spa] $*"; }

log "commit=$COMMIT"
REMOTE_DEPLOY="$VW_SITE/docs/infrastructure/scripts/gosme-platform-staff-spa-remote-deploy.sh"
scp "${ssh_opts[@]}" "$REMOTE_DEPLOY" \
  "${PREVIEW_USER}@${PREVIEW_HOST}:~/bin/gosme-platform-staff-spa-remote-deploy"
ssh "${ssh_opts[@]}" "${PREVIEW_USER}@${PREVIEW_HOST}" 'chmod +x ~/bin/gosme-platform-staff-spa-remote-deploy'

tar -czf - \
  --exclude node_modules \
  --exclude platform-staff/node_modules \
  --exclude dist \
  --exclude platform-staff/dist \
  --exclude .git \
  -C "$VW_SITE" . | ssh -T "${ssh_opts[@]}" "${PREVIEW_USER}@${PREVIEW_HOST}" \
  "cd && VIVIDWORKS_PLATFORM_STAFF_GO_LIVE=approved-by-owner VIVIDWORKS_GIT_SHA=${COMMIT} bin/gosme-platform-staff-spa-remote-deploy"

log "verify: curl -fsSI https://staff-host/ (see default in remote deploy script)"