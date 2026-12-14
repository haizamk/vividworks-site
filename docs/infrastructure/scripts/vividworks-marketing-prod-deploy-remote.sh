#!/usr/bin/env bash
# Pack repo, upload to preview VPS, deploy marketing production (vividworks.my apex).
# Usage: ./vividworks-marketing-prod-deploy-remote.sh [COMMIT_SHA]
set -euo pipefail

COMMIT="${1:-$(git -C "$(dirname "$0")/../../.." rev-parse HEAD)}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
PREVIEW_KEY="$(mktemp)"
BUILD_TAR="$(mktemp "/tmp/vw-src-${COMMIT:0:12}.XXXXXX.tar.gz")"
trap 'rm -f "$PREVIEW_KEY" "$BUILD_TAR"' EXIT

SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"

echo "[vividworks-mkt-remote] pack commit=${COMMIT}"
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
mkdir -p ~/vividworks-prod
ENV_FILE=~/vividworks-prod/production-build.env
touch "\$ENV_FILE"
grep -q '^VITE_SITE_URL=' "\$ENV_FILE" || echo 'VITE_SITE_URL=https://vividworks.my' >> "\$ENV_FILE"
grep -q '^VITE_LARAVEL_API_URL=' "\$ENV_FILE" || echo 'VITE_LARAVEL_API_URL=https://api.vividworks.my' >> "\$ENV_FILE"
grep -q '^VITE_SAAS_APP_BASE_URL=' "\$ENV_FILE" \
  && sed -i 's|^VITE_SAAS_APP_BASE_URL=.*|VITE_SAAS_APP_BASE_URL=https://gosme.my|' "\$ENV_FILE" \
  || echo 'VITE_SAAS_APP_BASE_URL=https://gosme.my' >> "\$ENV_FILE"
ENV_FILE="\$(cd ~/vividworks-prod && pwd)/production-build.env"
BOOT="/tmp/vw-mkt-bootstrap-\${COMMIT}"
rm -rf "\$BOOT"
mkdir -p "\$BOOT"
tar -xzf "/tmp/vw-src-\${COMMIT}.tar.gz" -C "\$BOOT"
export VIVIDWORKS_GIT_SHA="\$COMMIT"
export VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my
export VIVIDWORKS_PROD_GO_LIVE=approved-by-owner
export VIVIDWORKS_PROD_BUILD_ENV="\$ENV_FILE"
cd "\$BOOT"
set -a
# shellcheck disable=SC1090
source "\$ENV_FILE"
set +a
export VITE_SAAS_APP_BASE_URL=https://gosme.my
export VITE_SITE_URL=https://vividworks.my
export VITE_LARAVEL_API_URL=https://api.vividworks.my
export VIVIDWORKS_DOCKER_BUILD_NO_CACHE=1
cat "/tmp/vw-src-\${COMMIT}.tar.gz" | sudo -E bash deploy/production/vividworks-prod-deploy.sh
REMOTE

echo "[vividworks-mkt-remote] done — verify: curl -sS https://vividworks.my/assets/index-*.js | rg gosme.my/register"