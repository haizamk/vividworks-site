#!/usr/bin/env bash
# Redeploy Coolify api-staging (cuasxybecmgbxocno5unto0x) from an existing Dockerfile.laravel image tag on the preview VPS.
set -euo pipefail

COMMIT="${1:?usage: $0 COMMIT_SHA}"
APP_DIR="${COOLIFY_STAGING_API_DIR:-/data/coolify/applications/cuasxybecmgbxocno5unto0x}"
IMAGE="cuasxybecmgbxocno5unto0x:${COMMIT}"
SOURCE_IMAGE="${STAGING_SOURCE_IMAGE:-vividworks-laravel-production:${COMMIT}}"

log() { echo "[coolify-staging-api-redeploy] $*"; }

if ! sudo docker image inspect "$SOURCE_IMAGE" >/dev/null 2>&1; then
  log "missing source image $SOURCE_IMAGE — build on VPS first"
  exit 1
fi

sudo docker tag "$SOURCE_IMAGE" "$IMAGE"
log "tagged $IMAGE"

sudo cp "${APP_DIR}/docker-compose.yaml" "${APP_DIR}/docker-compose.yaml.pre-redeploy-${COMMIT:0:12}"
sudo sed -i "s|image: 'cuasxybecmgbxocno5unto0x:[^']*'|image: '${IMAGE}'|" "${APP_DIR}/docker-compose.yaml"

cd "$APP_DIR"
sudo docker compose up -d --force-recreate
sleep 5
curl -fsS http://127.0.0.1/api/health -H 'Host: api-staging.vividworks.my' || curl -fsS https://api-staging.vividworks.my/api/health
log "done"