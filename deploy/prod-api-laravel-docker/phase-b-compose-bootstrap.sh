#!/usr/bin/env bash
# Non-sudo steps after phase-b-sudo-host-prep.sh (run on production API host).
set -euo pipefail

COMPOSE_DIR="${VW_PROD_API_COMPOSE_DIR:-$HOME/vividworks-api-docker}"
LARAVEL_ENV="${VW_PROD_LARAVEL_ENV:-/var/www/vividworks-api/.env}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
COMMIT="${1:-}"

mkdir -p "$COMPOSE_DIR"
cp "$SCRIPT_DIR/docker-compose.production.yml" "$COMPOSE_DIR/docker-compose.yml"

patch_renderer_paths() {
  "$SCRIPT_DIR/patch-compose-env-container-paths.sh" "$1"
}

if [[ ! -f "$COMPOSE_DIR/.env" ]]; then
  if [[ -f "$LARAVEL_ENV" ]]; then
    cp "$LARAVEL_ENV" "$COMPOSE_DIR/.env"
    chmod 600 "$COMPOSE_DIR/.env"
    patch_renderer_paths "$COMPOSE_DIR/.env"
    echo "copied .env from ${LARAVEL_ENV}"
  else
    echo "missing .env — copy production Laravel .env to ${COMPOSE_DIR}/.env" >&2
    exit 1
  fi
fi

if [[ -z "$COMMIT" ]]; then
  echo "usage: $0 <image-tag-commit-sha>" >&2
  echo "image must already be loaded: vividworks-laravel-production:<sha>" >&2
  exit 1
fi

if [[ -f "$COMPOSE_DIR/.env" ]]; then
  patch_renderer_paths "$COMPOSE_DIR/.env"
fi

export VIVIDWORKS_LARAVEL_IMAGE="vividworks-laravel-production:${COMMIT}"
cd "$COMPOSE_DIR"
docker compose up -d
curl -fsS "http://127.0.0.1:18080/api/health"
echo
echo "ok — enable host nginx proxy_pass to 127.0.0.1:18080 (see nginx-host-proxy.snippet)"