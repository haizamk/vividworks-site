#!/usr/bin/env bash
# Deploy GOSME SaaS SPA on gosme.my (Coolify Traefik network). Run on preview VPS.
set -euo pipefail

COMMIT="${1:?usage: $0 COMMIT_SHA}"
SRC_TAR="${2:-/tmp/vw-src-${COMMIT}.tar.gz}"
CONTAINER_NAME="${GOSME_SAAS_CONTAINER:-gosme-saas-prod-site}"
IMAGE_REPO="${GOSME_SAAS_IMAGE:-gosme-saas-prod}"
NETWORK="${GOSME_SAAS_NETWORK:-coolify}"
DATA_VOLUME="${GOSME_SAAS_DATA_VOLUME:-gosme-saas-prod-inquiries-data}"
ROUTING_HOST="${GOSME_SAAS_ROUTING_HOST:-gosme.my}"

log() { echo "[gosme-saas-apex-deploy] $*"; }

[[ -f "$SRC_TAR" ]] || { log "missing $SRC_TAR"; exit 1; }

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
build_dir="/tmp/gosme-saas-build-${stamp}"
rm -rf "$build_dir"
mkdir -p "$build_dir"
tar -xzf "$SRC_TAR" -C "$build_dir"

image_tag="${IMAGE_REPO}:${stamp}"
log "building ${image_tag}"
sudo docker build \
  --build-arg "VIVIDWORKS_GIT_SHA=${COMMIT}" \
  --build-arg "VIVIDWORKS_RELEASE_TAG=gosme-mkt/${stamp}" \
  --build-arg "VITE_APP_SURFACE=${VITE_APP_SURFACE:-gosme_marketing}" \
  --build-arg "VITE_SITE_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_GOSME_MARKETING_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_SAAS_APP_BASE_URL=${VITE_SAAS_APP_BASE_URL:-https://app.gosme.my}" \
  --build-arg "VITE_LARAVEL_API_URL=https://api.vividworks.my" \
  --build-arg "VITE_PROD_W1_ENABLED=${VITE_PROD_W1_ENABLED:-true}" \
  --build-arg "VITE_GRAPES_SPIKE_ENABLED=${VITE_GRAPES_SPIKE_ENABLED:-false}" \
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
  --label traefik.http.middlewares.gosme-saas-gzip.compress=true \
  --label traefik.http.middlewares.gosme-saas-redirect-to-https.redirectscheme.scheme=https \
  --label traefik.http.routers.gosme-saas-http.entrypoints=http \
  --label traefik.http.routers.gosme-saas-http.middlewares=gosme-saas-redirect-to-https \
  --label "traefik.http.routers.gosme-saas-http.rule=${traefik_rule}" \
  --label traefik.http.routers.gosme-saas-http.service=gosme-saas-svc \
  --label traefik.http.routers.gosme-saas-http.priority=96 \
  --label traefik.http.routers.gosme-saas-https.entrypoints=https \
  --label traefik.http.routers.gosme-saas-https.middlewares=gosme-saas-gzip \
  --label "traefik.http.routers.gosme-saas-https.rule=${traefik_rule}" \
  --label traefik.http.routers.gosme-saas-https.service=gosme-saas-svc \
  --label traefik.http.routers.gosme-saas-https.tls=true \
  --label traefik.http.routers.gosme-saas-https.tls.certresolver=letsencrypt \
  --label traefik.http.routers.gosme-saas-https.priority=96 \
  --label traefik.http.services.gosme-saas-svc.loadbalancer.server.port=8080 \
  --label coolify.managed=false \
  --label vividworks.git.sha="${COMMIT}" \
  "$image_tag"

sleep 4
curl -fsS -o /dev/null -w '%{http_code}\n' -H "Host: ${ROUTING_HOST}" "http://127.0.0.1/" 
curl -fsS -o /dev/null -w 'register:%{http_code}\n' -H "Host: ${ROUTING_HOST}" "http://127.0.0.1/register"
log "done — verify https://${ROUTING_HOST}/"
log "If apex DNS was added after first deploy, recreate this container (or restart coolify-proxy) so Traefik letsencrypt retries; otherwise browsers see the Traefik default cert until ACME succeeds."