#!/usr/bin/env bash
# Deploy or rollback GOSME Studio & Auth SPA (app.gosme.my) on ag-vm101 (/opt/gosme-hosting).
#
# Usage:
#   ./gosme-studio-app-deploy.sh <COMMIT_SHA> [SRC_TAR]
#   ./gosme-studio-app-deploy.sh --rollback <ROLLBACK_IMAGE_TAG>
#
# Important:
# - Targets ONLY the `gosme-studio` service via `docker compose up -d --no-deps`.
# - NEVER touches, restarts, or recreates `caddy` or `gosme-marketing`.
set -euo pipefail

SERVICE_NAME="gosme-studio"
IMAGE_REPO="${GOSME_STUDIO_IMAGE:-gosme-studio}"
HOSTING_DIR="${GOSME_HOSTING_DIR:-/opt/gosme-hosting}"
COMPOSE_FILE="${HOSTING_DIR}/docker-compose.yml"
CONTAINER_NAME="${GOSME_STUDIO_CONTAINER:-gosme-hosting-gosme-studio-1}"
ROUTING_HOST="${GOSME_STUDIO_ROUTING_HOST:-app.gosme.my}"
MARKETING_URL="${VITE_GOSME_MARKETING_URL:-https://gosme.my}"
API_URL="${VITE_LARAVEL_API_URL:-https://api.vividworks.my}"
CONTACT_EMAIL="${VITE_CONTACT_EMAIL:-support@vividworks.my}"
PROD_W1_ENABLED="${VITE_PROD_W1_ENABLED:-true}"
GRAPES_SPIKE_ENABLED="${VITE_GRAPES_SPIKE_ENABLED:-true}"
SKIP_HTTP_VERIFY="${GOSME_SKIP_HTTP_VERIFY:-0}"

log() { echo "[gosme-studio-app-deploy] $*"; }
die() { echo "[gosme-studio-app-deploy] ERROR: $*" >&2; exit 1; }

[[ -f "$COMPOSE_FILE" ]] || die "missing compose file: ${COMPOSE_FILE}"

verify_live_http() {
  if [[ "$SKIP_HTTP_VERIFY" == "1" ]]; then
    log "skipping HTTP verification (GOSME_SKIP_HTTP_VERIFY=1)"
    return 0
  fi
  local code
  code="$(curl -fsS -o /dev/null -w '%{http_code}' "https://${ROUTING_HOST}/login" || true)"
  log "https://${ROUTING_HOST}/login -> HTTP ${code:-ERR}"
  [[ "$code" == "200" ]] || die "health check failed for https://${ROUTING_HOST}/login (HTTP ${code:-ERR})"
}

if [[ "${1:-}" == "--rollback" ]]; then
  ROLLBACK_TAG="${2:-}"
  [[ -n "$ROLLBACK_TAG" ]] || die "usage: $0 --rollback <ROLLBACK_IMAGE_TAG>"
  [[ "$ROLLBACK_TAG" =~ ^[A-Za-z0-9._:/-]+$ ]] || die "invalid rollback image tag: ${ROLLBACK_TAG}"
  docker image inspect "$ROLLBACK_TAG" >/dev/null 2>&1 || die "rollback image not found locally: ${ROLLBACK_TAG}"

  log "rolling back ${SERVICE_NAME} -> ${ROLLBACK_TAG}"
  docker tag "$ROLLBACK_TAG" "${IMAGE_REPO}:latest"
  (cd "$HOSTING_DIR" && docker compose up -d --no-deps "$SERVICE_NAME")
  verify_live_http
  log "rollback complete: ${SERVICE_NAME} now running ${ROLLBACK_TAG}"
  exit 0
fi

COMMIT="${1:-}"
[[ "$COMMIT" =~ ^[0-9a-f]{7,40}$ ]] || die "usage: $0 <COMMIT_SHA> [SRC_TAR] | --rollback <IMAGE_TAG>"
SHORT_SHA="${COMMIT:0:7}"
SRC_TAR="${2:-/tmp/vw-src-${COMMIT}.tar.gz}"
[[ -f "$SRC_TAR" ]] || die "missing source archive: ${SRC_TAR}"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
build_dir="/tmp/gosme-studio-build-${SHORT_SHA}-${stamp}"
cleanup() { rm -rf "$build_dir"; }
trap cleanup EXIT

# Preserve rollback tag BEFORE building/replacing :latest
prev_img_id="$(docker inspect --format '{{.Image}}' "$CONTAINER_NAME" 2>/dev/null || true)"
if [[ -z "$prev_img_id" ]]; then
  prev_img_id="$(docker image inspect --format '{{.Id}}' "${IMAGE_REPO}:latest" 2>/dev/null || true)"
fi
rollback_tag=""
if [[ -n "$prev_img_id" ]]; then
  prev_short="${prev_img_id#sha256:}"
  prev_short="${prev_short:0:12}"
  rollback_tag="${IMAGE_REPO}:rollback-${prev_short}-${stamp}"
  docker tag "$prev_img_id" "$rollback_tag"
  log "preserved rollback image tag: ${rollback_tag}"
else
  log "no previous ${IMAGE_REPO} image found; skipping rollback tag"
fi

rm -rf "$build_dir"
mkdir -p "$build_dir"
tar -xzf "$SRC_TAR" -C "$build_dir"

image_tag="${IMAGE_REPO}:${SHORT_SHA}"
log "building ${image_tag} (and ${IMAGE_REPO}:latest) for https://${ROUTING_HOST}"
docker build \
  --build-arg "VIVIDWORKS_GIT_SHA=${COMMIT}" \
  --build-arg "VIVIDWORKS_RELEASE_TAG=gosme-studio/${SHORT_SHA}" \
  --build-arg "VITE_APP_SURFACE=gosme_studio" \
  --build-arg "VITE_SITE_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_GOSME_MARKETING_URL=${MARKETING_URL}" \
  --build-arg "VITE_SAAS_APP_BASE_URL=https://${ROUTING_HOST}" \
  --build-arg "VITE_LARAVEL_API_URL=${API_URL}" \
  --build-arg "VITE_PROD_W1_ENABLED=${PROD_W1_ENABLED}" \
  --build-arg "VITE_GRAPES_SPIKE_ENABLED=${GRAPES_SPIKE_ENABLED}" \
  --build-arg "VITE_CONTACT_EMAIL=${CONTACT_EMAIL}" \
  -t "$image_tag" \
  -t "${IMAGE_REPO}:latest" \
  "$build_dir"

log "cutting over ${SERVICE_NAME} via docker compose up -d --no-deps (caddy untouched)"
(cd "$HOSTING_DIR" && docker compose up -d --no-deps "$SERVICE_NAME")

if ! verify_live_http; then
  if [[ -n "$rollback_tag" ]]; then
    log "rollback command: $0 --rollback ${rollback_tag}"
  fi
  exit 1
fi

log "done — ${SERVICE_NAME} deployed at ${SHORT_SHA}"
if [[ -n "$rollback_tag" ]]; then
  log "rollback tag available: ${rollback_tag}"
fi
