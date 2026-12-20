#!/usr/bin/env bash
# Deploy GOSME Studio & Auth SPA on app.gosme.my (Coolify Traefik network). Run on preview VPS.
# Prerequisites: public DNS A record `app.gosme.my -> 51.79.159.241` must resolve BEFORE first run so Traefik Let's Encrypt succeeds.
set -euo pipefail

COMMIT="${1:?usage: $0 COMMIT_SHA}"
SRC_TAR="${2:-/tmp/vw-src-${COMMIT}.tar.gz}"
CONTAINER_NAME="${GOSME_STUDIO_CONTAINER:-gosme-studio-prod-site}"
IMAGE_REPO="${GOSME_STUDIO_IMAGE:-gosme-studio-prod}"
NETWORK="${GOSME_STUDIO_NETWORK:-coolify}"
DATA_VOLUME="${GOSME_STUDIO_DATA_VOLUME:-gosme-studio-prod-inquiries-data}"
ROUTING_HOST="${GOSME_STUDIO_ROUTING_HOST:-app.gosme.my}"
MARKETING_URL="${GOSME_MARKETING_URL:-https://gosme.my}"

log() { echo "[gosme-studio-app-deploy] $*"; }

[[ -f "$SRC_TAR" ]] || { log "missing $SRC_TAR"; exit 1; }

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
build_dir="/tmp/gosme-studio-build-${stamp}"
rm -rf "$build_dir"
mkdir -p "$build_dir"
tar -xzf "$SRC_TAR" -C "$build_dir"

image_tag="${IMAGE_REPO}:${stamp}"
log "building ${image_tag} for ${ROUTING_HOST}"
sudo docker build \
  --build-arg "VIVIDWORKS_GIT_SHA=${COMMIT}" \
  --build-arg "VIVIDWORKS_RELEASE_TAG=gosme-studio/${stamp}" \
  --build-arg "VITE_APP_SURFACE=gosme_studio" \
  --build-arg "VITE_SITE_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_GOSME_MARKETING_URL=${MARKETING_URL}" \
  --build-arg "VITE_SAAS_APP_BASE_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_LARAVEL_API_URL=https://api.vividworks.my" \
  --build-arg "VITE_PROD_W1_ENABLED=${VITE_PROD_W1_ENABLED:-true}" \
  --build-arg "VITE_GRAPES_SPIKE_ENABLED=${VITE_GRAPES_SPIKE_ENABLED:-true}" \
  --build-arg "VITE_CONTACT_EMAIL=support@vividworks.my" \
  -t "$image_tag" \
  -t "${IMAGE_REPO}:latest" \
  "$build_dir"

sudo docker volume create "$DATA_VOLUME" >/dev/null 2>&1 || true
sudo docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true

traefik_rule="Host(\`${ROUTING_HOST}\`)"
log "Traefik rule: ${traefik_rule}"

sudo docker run -d \
  --name "$CONTAINER_NAME" \
  --restart unless-stopped \
  --network "$NETWORK" \
  -e NODE_ENV=production \
  -e PORT=8080 \
  -v "${DATA_VOLUME}:/app/data" \
  --label traefik.enable=true \
  --label traefik.http.middlewares.gosme-studio-gzip.compress=true \
  --label traefik.http.middlewares.gosme-studio-redirect-to-https.redirectscheme.scheme=https \
  --label traefik.http.routers.gosme-studio-http.entrypoints=http \
  --label traefik.http.routers.gosme-studio-http.middlewares=gosme-studio-redirect-to-https \
  --label "traefik.http.routers.gosme-studio-http.rule=${traefik_rule}" \
  --label traefik.http.routers.gosme-studio-http.service=gosme-studio-svc \
  --label traefik.http.routers.gosme-studio-http.priority=97 \
  --label traefik.http.routers.gosme-studio-https.entrypoints=https \
  --label traefik.http.routers.gosme-studio-https.middlewares=gosme-studio-gzip \
  --label "traefik.http.routers.gosme-studio-https.rule=${traefik_rule}" \
  --label traefik.http.routers.gosme-studio-https.service=gosme-studio-svc \
  --label traefik.http.routers.gosme-studio-https.tls=true \
  --label traefik.http.routers.gosme-studio-https.tls.certresolver=letsencrypt \
  --label traefik.http.routers.gosme-studio-https.priority=97 \
  --label traefik.http.services.gosme-studio-svc.loadbalancer.server.port=8080 \
  --label coolify.managed=false \
  --label vividworks.git.sha="${COMMIT}" \
  "$image_tag"

sleep 4
curl -fsS -o /dev/null -w 'login:%{http_code}\n' -H "Host: ${ROUTING_HOST}" "http://127.0.0.1/login"
curl -fsS -o /dev/null -w 'register:%{http_code}\n' -H "Host: ${ROUTING_HOST}" "http://127.0.0.1/register"
log "done — verify https://${ROUTING_HOST}/login"
