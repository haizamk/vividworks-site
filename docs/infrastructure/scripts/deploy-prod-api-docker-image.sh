#!/usr/bin/env bash
# Build Dockerfile.laravel on preview VPS, transfer image to vm100, compose up (Phase C).
#
# Usage:
#   ./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh [COMMIT_SHA]
#   COMMIT defaults to: git rev-parse HEAD
#
# Requires: CURSOR_VM100_SSH_*, VIVIDPREVIEW_SSH_* (see AGENTS.md / COOLIFY-VPS-SSH-ACCESS).
set -euo pipefail

COMMIT="${1:-$(git -C "$(dirname "$0")/../../.." rev-parse HEAD)}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
DEPLOY_SOURCE="${VW_DEPLOY_SOURCE:-tarball}"
GHCR_OWNER="${VW_GHCR_OWNER:-}"
GHCR_IMAGE="ghcr.io/${GHCR_OWNER}/vividworks-laravel-production:${COMMIT}"
if [[ "$DEPLOY_SOURCE" == "ghcr" && -z "$GHCR_OWNER" ]]; then
  echo "[deploy-prod-api-docker] set VW_GHCR_OWNER for ghcr deploy" >&2
  exit 1
fi
IMAGE_TAG="vividworks-laravel-production:${COMMIT}"
if [[ "$DEPLOY_SOURCE" == "ghcr" ]]; then
  IMAGE_TAG="$GHCR_IMAGE"
fi
PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
COMPOSE_REMOTE="${VW_PROD_API_COMPOSE_DIR:-\$HOME/vividworks-api-docker}"
LARAVEL_ENV_REMOTE="${VW_PROD_LARAVEL_ENV:-/var/www/vividworks-api/.env}"

log() { echo "[deploy-prod-api-docker] $*"; }

VM_KEY="$(mktemp)"
PREVIEW_KEY="$(mktemp)"
BUILD_TAR="$(mktemp "/tmp/vw-src-${COMMIT:0:12}.XXXXXX.tar.gz")"
trap 'rm -f "$VM_KEY" "$PREVIEW_KEY" "$BUILD_TAR"' EXIT

SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"

if [[ "$DEPLOY_SOURCE" == "ghcr" ]]; then
  log "deploy source=ghcr image=${GHCR_IMAGE} (skip preview build)"
  ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
COMMIT='$COMMIT'
GHCR_IMAGE='$GHCR_IMAGE'
docker pull "\$GHCR_IMAGE"
mkdir -p "\$HOME/vividworks-api-docker"
REMOTE
  scp -i "$VM_KEY" -o BatchMode=yes \
    "$VW_SITE/deploy/prod-api-laravel-docker/docker-compose.production.yml" \
    "$VW_SITE/deploy/prod-api-laravel-docker/patch-compose-env-container-paths.sh" \
    "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}:/tmp/"
  ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
GHCR_IMAGE='$GHCR_IMAGE'
COMPOSE_DIR="${COMPOSE_REMOTE}"
LARAVEL_ENV="${LARAVEL_ENV_REMOTE}"
cp /tmp/docker-compose.production.yml "\$HOME/vividworks-api-docker/docker-compose.yml"
if [[ -f "\$LARAVEL_ENV" ]]; then
  cp "\$LARAVEL_ENV" "\$HOME/vividworks-api-docker/.env"
  chmod 600 "\$HOME/vividworks-api-docker/.env"
fi
PATCH_SCRIPT="/tmp/patch-compose-env-container-paths.sh"
if [[ -f "\$PATCH_SCRIPT" ]]; then
  bash "\$PATCH_SCRIPT" "\$HOME/vividworks-api-docker/.env"
fi
export VIVIDWORKS_LARAVEL_IMAGE="\$GHCR_IMAGE"
cd "\$HOME/vividworks-api-docker"
docker compose up -d
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if curl -fsS "http://127.0.0.1:18080/api/health" >/dev/null; then
  curl -fsS "http://127.0.0.1:18080/api/health"
  echo
  break
  fi
  sleep 3
done
docker ps --filter name=vividworks-laravel-production --format '{{.Status}}'
REMOTE
  log "done — ghcr deploy; verify: curl -fsS https://api.vividworks.my/api/health"
  exit 0
fi

log "pack source commit=${COMMIT}"
tar -czf "$BUILD_TAR" \
  --exclude node_modules --exclude laravel/vendor --exclude .git \
  --exclude 'workers/gosme-site-delivery/node_modules' \
  -C "$VW_SITE" .

log "build ${IMAGE_TAG} on preview host"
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
sudo docker build -f Dockerfile.laravel -t "\$IMAGE_TAG" . >/tmp/vw-docker-build.log 2>&1 || { tail -30 /tmp/vw-docker-build.log; exit 1; }
sudo docker save "\$IMAGE_TAG" | gzip -9 > "/tmp/prod-api-image-\${COMMIT}.tar.gz"
ls -la "/tmp/prod-api-image-\${COMMIT}.tar.gz"
REMOTE

log "transfer image tarball preview -> production API host"
scp -i "$PREVIEW_KEY" -o BatchMode=yes \
  "${VIVIDPREVIEW_SSH_USER}@${PREVIEW_HOST}:/tmp/prod-api-image-${COMMIT}.tar.gz" \
  "/tmp/prod-api-image-${COMMIT}.tar.gz"
scp -i "$VM_KEY" -o BatchMode=yes \
  "/tmp/prod-api-image-${COMMIT}.tar.gz" \
  "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}:/tmp/"

log "docker load + compose up on production API host"
scp -i "$VM_KEY" -o BatchMode=yes \
  "$VW_SITE/deploy/prod-api-laravel-docker/docker-compose.production.yml" \
  "$VW_SITE/deploy/prod-api-laravel-docker/phase-b-compose-bootstrap.sh" \
  "$VW_SITE/deploy/prod-api-laravel-docker/patch-compose-env-container-paths.sh" \
  "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}:/tmp/"

ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
COMMIT='$COMMIT'
IMAGE_TAG='$IMAGE_TAG'
COMPOSE_DIR="${COMPOSE_REMOTE}"
LARAVEL_ENV="${LARAVEL_ENV_REMOTE}"
gunzip -dc "/tmp/prod-api-image-\${COMMIT}.tar.gz" | docker load
mkdir -p "\$HOME/vividworks-api-docker"
cp /tmp/docker-compose.production.yml "\$HOME/vividworks-api-docker/docker-compose.yml"
if [[ -f "\$LARAVEL_ENV" ]]; then
  cp "\$LARAVEL_ENV" "\$HOME/vividworks-api-docker/.env"
  chmod 600 "\$HOME/vividworks-api-docker/.env"
fi
PATCH_SCRIPT="/tmp/patch-compose-env-container-paths.sh"
if [[ -f "\$PATCH_SCRIPT" ]]; then
  bash "\$PATCH_SCRIPT" "\$HOME/vividworks-api-docker/.env"
fi
export VIVIDWORKS_LARAVEL_IMAGE="\$IMAGE_TAG"
cd "\$HOME/vividworks-api-docker"
docker compose up -d
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if curl -fsS "http://127.0.0.1:18080/api/health" >/dev/null; then
  curl -fsS "http://127.0.0.1:18080/api/health"
  echo
  break
  fi
  sleep 3
done
docker ps --filter name=vividworks-laravel-production --format '{{.Status}}'
REMOTE

log "done — verify: curl -fsS https://api.vividworks.my/api/health"