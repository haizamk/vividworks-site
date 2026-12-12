#!/usr/bin/env bash
# Install Uptime Kuma on Coolify preview VPS (local bind 127.0.0.1:3001).
# After install: SSH tunnel or nginx vhost + owner creates monitors in UI.
#
# Usage: ./docs/infrastructure/scripts/install-uptime-kuma-preview.sh
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
PREVIEW_KEY="$(mktemp)"
trap 'rm -f "$PREVIEW_KEY"' EXIT
SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
TARGET="${VIVIDPREVIEW_SSH_USER:?}@${PREVIEW_HOST}"

scp -i "$PREVIEW_KEY" -o BatchMode=yes \
  "$VW_SITE/docs/infrastructure/uptime-kuma/docker-compose.yml" \
  "$TARGET:~/uptime-kuma/docker-compose.yml" 2>/dev/null || {
  ssh -i "$PREVIEW_KEY" -o BatchMode=yes "$TARGET" 'mkdir -p ~/uptime-kuma'
  scp -i "$PREVIEW_KEY" -o BatchMode=yes \
    "$VW_SITE/docs/infrastructure/uptime-kuma/docker-compose.yml" \
    "$TARGET:~/uptime-kuma/docker-compose.yml"
}

ssh -i "$PREVIEW_KEY" -o BatchMode=yes "$TARGET" bash -s <<'REMOTE'
set -euo pipefail
cd ~/uptime-kuma
if docker info >/dev/null 2>&1; then
  DC=(docker compose)
elif sudo docker info >/dev/null 2>&1; then
  DC=(sudo docker compose)
else
  echo "docker not available" >&2
  exit 1
fi
"${DC[@]}" pull
"${DC[@]}" up -d
"${DC[@]}" ps
REMOTE

echo "[install-uptime-kuma-preview] listening on preview host 127.0.0.1:3001 (create monitors: prod + staging /api/health)"