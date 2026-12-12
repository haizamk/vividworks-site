#!/usr/bin/env bash
# Build Dockerfile.laravel on the preview VPS (Docker) and sync /opt/sitespec-renderer
# to the production API host under the deploy user's home — same paths as the container.
#
# See deploy/prod-api-laravel-docker/README.md for usage and required env exports.
#
# Requires: production-host SSH_*, VIVIDPREVIEW_SSH_* (see COOLIFY-VPS-SSH-ACCESS doc),
#           tarball deploy tree on preview host or builds from stdin tar (this script ships tar).
set -euo pipefail

COMMIT="${1:?COMMIT sha required}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
IMAGE_TAG="vividworks-laravel-production:${COMMIT}"
: "${VW_PROD_API_PARITY_DIR?}"
: "${VW_PROD_API_RENDERER_SUBDIR?}"
: "${VW_PROD_API_NODE_SUBDIR?}"
PROD_PARITY_DIR="${VW_PROD_API_PARITY_DIR}"
RENDERER_SUBDIR="${VW_PROD_API_RENDERER_SUBDIR}"
NODE_SUBDIR="${VW_PROD_API_NODE_SUBDIR}"
RENDERER_REL="opt/${RENDERER_SUBDIR}"
NODE_REL="opt/${NODE_SUBDIR}"

log() { echo "[sync-prod-api-sitespec] $*"; }

VM_KEY="$(mktemp)"
PREVIEW_KEY=""

SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
PREVIEW_KEY="$(mktemp)"
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"

BUILD_TAR="$(mktemp "/tmp/vw-src-${COMMIT:0:12}.XXXXXX.tar.gz")"
trap 'rm -f "$VM_KEY" "${PREVIEW_KEY:-}" "$BUILD_TAR"' EXIT

log "pack source -> $BUILD_TAR"
tar -czf "$BUILD_TAR" \
  --exclude node_modules --exclude laravel/vendor --exclude .git \
  --exclude 'workers/gosme-site-delivery/node_modules' \
  -C "$VW_SITE" .

log "upload + build image on preview VPS tag=$IMAGE_TAG"
scp -i "$PREVIEW_KEY" -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
  "$BUILD_TAR" "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}:/tmp/vw-src-${COMMIT}.tar.gz"
ssh -i "$PREVIEW_KEY" -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
  "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}" bash -s <<REMOTE
set -euo pipefail
COMMIT='$COMMIT'
IMAGE_TAG='$IMAGE_TAG'
BUILD="/tmp/vw-laravel-build-\${COMMIT}"
rm -rf "\$BUILD"
mkdir -p "\$BUILD"
tar -xzf "/tmp/vw-src-\${COMMIT}.tar.gz" -C "\$BUILD"
cd "\$BUILD"
sudo docker build -f Dockerfile.laravel -t "\$IMAGE_TAG" . >/tmp/vw-docker-build.log 2>&1 || { tail -20 /tmp/vw-docker-build.log; exit 1; }
CID=\$(sudo docker create "\$IMAGE_TAG")
trap 'sudo docker rm -f "\$CID" >/dev/null 2>&1 || true' EXIT
sudo docker cp "\$CID:/opt/sitespec-renderer" "/tmp/sitespec-renderer-\${COMMIT}"
sudo docker cp "\$CID:/usr/local/bin/node" "/tmp/node-binary-\${COMMIT}"
sudo chmod -R a+rX "/tmp/sitespec-renderer-\${COMMIT}"
sudo chmod a+rx "/tmp/node-binary-\${COMMIT}"
tar -czf "/tmp/prod-api-sitespec-\${COMMIT}.tar.gz" -C "/tmp/sitespec-renderer-\${COMMIT}" .
gzip -c "/tmp/node-binary-\${COMMIT}" > "/tmp/prod-api-node-binary-\${COMMIT}.gz"
sudo docker rm -f "\$CID"
ls -la "/tmp/prod-api-sitespec-\${COMMIT}.tar.gz" "/tmp/prod-api-node-binary-\${COMMIT}.gz"
REMOTE

log "transfer artifacts preview -> production API host"
scp -i "$PREVIEW_KEY" -o BatchMode=yes \
  "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}:/tmp/prod-api-sitespec-${COMMIT}.tar.gz" \
  /tmp/prod-api-sitespec-"${COMMIT}.tar.gz"
scp -i "$PREVIEW_KEY" -o BatchMode=yes \
  "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}:/tmp/prod-api-node-binary-${COMMIT}.gz" \
  /tmp/prod-api-node-binary-"${COMMIT}.gz"
scp -i "$VM_KEY" -o BatchMode=yes \
  /tmp/prod-api-sitespec-"${COMMIT}.tar.gz" /tmp/prod-api-node-binary-"${COMMIT}.gz" \
  "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}:/tmp/"

log "install parity tree on production API host"
ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
COMMIT='$COMMIT'
PARITY_BASE="\$HOME/${PROD_PARITY_DIR}"
RENDERER="\$PARITY_BASE/${RENDERER_REL}"
NODE_BIN="\$PARITY_BASE/${NODE_REL}/bin/node"
mkdir -p "\$RENDERER" "\$(dirname "\$NODE_BIN")"
tar -xzf "/tmp/prod-api-sitespec-\${COMMIT}.tar.gz" -C "\$RENDERER"
gzip -dc "/tmp/prod-api-node-binary-\${COMMIT}.gz" > "\$NODE_BIN"
chmod 755 "\$NODE_BIN"
test -f "\$RENDERER/dist/cli.js"
"\$NODE_BIN" --version
"\$NODE_BIN" "\$RENDERER/dist/cli.js" 2>&1 | head -1
LARAVEL_APP=/var/www/vividworks-api
python3 - "\$NODE_BIN" "\$RENDERER/dist/cli.js" "\$LARAVEL_APP/.env" <<'PY'
import sys
from pathlib import Path
node, cli, env_path = sys.argv[1], sys.argv[2], Path(sys.argv[3])
updates = {
    "SITE_SPEC_RENDERER_NODE": node,
    "SITE_SPEC_RENDERER_CLI": cli,
}
lines = env_path.read_text().splitlines()
seen = set()
out = []
for line in lines:
    if "=" in line and not line.lstrip().startswith("#"):
        k, _, _ = line.partition("=")
        if k in updates:
            out.append(f"{k}={updates[k]}")
            seen.add(k)
            continue
    out.append(line)
for k, v in updates.items():
    if k not in seen:
        out.append(f"{k}={v}")
env_path.write_text("\n".join(out) + "\n")
print("env_ok")
PY
cd "\$LARAVEL_APP" && php artisan config:clear
php artisan tinker --execute="echo json_encode(['cli'=>config('sitespec-renderer.cli_path'),'node'=>config('sitespec-renderer.node_binary')]);" 2>&1 | tail -1
REMOTE

log "done"