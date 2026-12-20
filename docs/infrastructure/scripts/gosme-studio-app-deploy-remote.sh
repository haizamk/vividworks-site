#!/usr/bin/env bash
# Pack repo, upload to preview VPS, run gosme-studio-app-deploy.sh (app.gosme.my Studio SPA).
# Usage: ./gosme-studio-app-deploy-remote.sh [COMMIT_SHA]
set -euo pipefail

COMMIT="${1:-$(git -C "$(dirname "$0")/../../.." rev-parse HEAD)}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
PREVIEW_KEY="$(mktemp)"
BUILD_TAR="$(mktemp "/tmp/vw-src-${COMMIT:0:12}.XXXXXX.tar.gz")"
trap 'rm -f "$PREVIEW_KEY" "$BUILD_TAR"' EXIT

SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"

echo "[gosme-studio-remote] pack commit=${COMMIT}"
tar -czf "$BUILD_TAR" \
  --exclude node_modules --exclude laravel/vendor --exclude .git \
  --exclude 'workers/gosme-site-delivery/node_modules' \
  -C "$VW_SITE" .

scp -i "$PREVIEW_KEY" -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
  "$BUILD_TAR" "${VIVIDPREVIEW_SSH_USER:?}@${PREVIEW_HOST}:/tmp/vw-src-${COMMIT}.tar.gz"

ssh -i "$PREVIEW_KEY" -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
  "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}" bash -s <<REMOTE
set -euo pipefail
COMMIT='${COMMIT}'
export VITE_PROD_W1_ENABLED=true
export VITE_GRAPES_SPIKE_ENABLED=true
BUILD="/tmp/gosme-studio-remote-\${COMMIT}"
rm -rf "\$BUILD"
mkdir -p "\$BUILD"
tar -xzf "/tmp/vw-src-\${COMMIT}.tar.gz" -C "\$BUILD"
cd "\$BUILD"
sudo -E bash docs/infrastructure/scripts/gosme-studio-app-deploy.sh "\$COMMIT" "/tmp/vw-src-\${COMMIT}.tar.gz"
REMOTE

echo "[gosme-studio-remote] done — run GOSME_SAAS_HOST=https://app.gosme.my ./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh"
