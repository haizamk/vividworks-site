#!/usr/bin/env bash
# Phase B — host steps that require sudo on the production API VM.
# Run ON the host with an interactive TTY (sudo will prompt for your password):
#   bash phase-b-sudo-host-prep.sh
# Or from a workstation (repo checkout):
#   ./docs/infrastructure/scripts/ssh-prod-api-phase-b-sudo.sh
set -euo pipefail

NGINX_SITE="${VW_PROD_NGINX_SITE:-/etc/nginx/sites-available/vividworks-api}"
COMPOSE_DIR="${VW_PROD_API_COMPOSE_DIR:-$HOME/vividworks-api-docker}"
PRIMARY_LOGIN="$(id -un)"

log() { printf '==> %s\n' "$*"; }
run_sudo() {
  printf '+ sudo %s\n' "$*"
  sudo "$@"
}

if ! sudo -v; then
  echo "sudo failed — run this script in an interactive shell on the API host." >&2
  exit 1
fi

pick_compose_apt_pkg() {
  local pkg
  for pkg in docker-compose-plugin docker-compose-v2 docker-compose; do
    if apt-cache show "$pkg" &>/dev/null; then
      echo "$pkg"
      return 0
    fi
  done
  return 1
}

log '1/4 container runtime packages'
if ! command -v docker >/dev/null 2>&1; then
  run_sudo apt-get update -qq
  run_sudo apt-get install -y docker.io
  if compose_pkg="$(pick_compose_apt_pkg)"; then
    log "installing compose package: ${compose_pkg}"
    run_sudo apt-get install -y "$compose_pkg"
  else
    log "warn: no docker-compose-plugin/v2 package in apt — try: docker compose version after docker.io"
  fi
  run_sudo systemctl enable --now docker
else
  log "docker already installed: $(docker --version)"
fi

if docker compose version &>/dev/null; then
  log "compose ok: $(docker compose version 2>&1 | head -1)"
elif command -v docker-compose &>/dev/null; then
  log "compose ok: $(docker-compose --version 2>&1 | head -1)"
else
  log "warn: docker compose not found — Phase B needs compose v2 or docker-compose"
fi

log "2/4 add login to docker group (log out/in or newgrp docker before compose)"
if id -nG "${PRIMARY_LOGIN}" | grep -qw docker; then
  log "already in group docker"
else
  run_sudo usermod -aG docker "${PRIMARY_LOGIN}"
  log "added ${PRIMARY_LOGIN} to docker — open a new SSH session or: newgrp docker"
fi

log "3/4 Backup nginx site before API proxy cutover"
if [[ -f "$NGINX_SITE" ]]; then
  STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
  run_sudo cp -a "$NGINX_SITE" "${NGINX_SITE}.pre-docker-api-${STAMP}"
  log "backup: ${NGINX_SITE}.pre-docker-api-${STAMP}"
else
  log "warn: nginx site not found at ${NGINX_SITE} — set VW_PROD_NGINX_SITE if different"
fi

log "4/4 Optional: install snippet for docker proxy (does not enable until you edit server block)"
SNIP_DEST="/etc/nginx/snippets/vividworks-api-docker-proxy.conf"
if [[ -f "$(dirname "$0")/nginx-host-proxy.snippet" ]]; then
  run_sudo install -m 644 "$(dirname "$0")/nginx-host-proxy.snippet" "$SNIP_DEST"
  log "installed ${SNIP_DEST} (comments only — merge location ^~ /api/ per README)"
else
  log "skip snippet install — run from repo deploy/prod-api-laravel-docker/"
fi

run_sudo nginx -t
run_sudo systemctl reload nginx

log "sudo host prep done"
log "Next (no elevated shell): prepare ${COMPOSE_DIR}, VIVIDWORKS_LARAVEL_IMAGE, docker compose up"
log "See deploy/prod-api-laravel-docker/README.md"