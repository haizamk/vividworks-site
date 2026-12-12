#!/usr/bin/env bash
# A4.20 — Production backup & runtime state audit (READ-ONLY).
# Target: vividworks-vm100, /var/www/vividworks-api
# Do NOT create backups, edit config, reload services, or print secrets.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/vividworks-api}"
DOMAIN="${DOMAIN:-api.vividworks.my}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/vividworks-api}"

redact_env() {
  awk -F= '
    /^[[:space:]]*#/ { next }
    /^[[:space:]]*$/ { next }
    {
      key=$1; sub(/^[^=]*=/, "", $0);
      if (key ~ /(PASSWORD|SECRET|KEY|TOKEN|DATABASE_URL|REDIS)/i) print key "=***REDACTED***";
      else if (key ~ /^APP_(ENV|DEBUG|URL|NAME)$/) print key "=" $0;
      else if (key ~ /^DB_(CONNECTION|HOST|PORT|DATABASE|USERNAME)$/) print key "=" $0;
    }
  '
}

log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

log "STEP=A4.20_AUDIT_BEGIN"
log "SSH_HOST=$(hostname -f 2>/dev/null || hostname)"
log "SSH_USER=$(whoami)"
log "APP_ROOT=${APP_ROOT}"

if [[ -d "${APP_ROOT}" ]]; then
  log "APP_ROOT_EXISTS=yes"
  ls -la "${APP_ROOT}" 2>/dev/null | head -20 | while read -r line; do log "APP_LS=${line}"; done
  if [[ -f "${APP_ROOT}/artisan" ]]; then
    log "ARTISAN=yes"
    head -5 "${APP_ROOT}/composer.json" 2>/dev/null | while read -r line; do log "COMPOSER_HEAD=${line}"; done
  else
    log "ARTISAN=no"
  fi
  if [[ -d "${APP_ROOT}/.git" ]]; then log "GIT_REPO=yes"; else log "GIT_REPO=no"; fi
else
  log "APP_ROOT_EXISTS=no"
fi

for cmd in php composer pg_dump psql node npx supabase; do
  if command -v "$cmd" >/dev/null 2>&1; then
  ver="$("$cmd" --version 2>/dev/null | head -1 || true)"
    log "TOOL_${cmd^^}=present VERSION=${ver}"
  else
    log "TOOL_${cmd^^}=missing"
  fi
done

if [[ -d "${BACKUP_ROOT}" ]]; then
  log "BACKUP_ROOT=${BACKUP_ROOT} exists"
  find "${BACKUP_ROOT}" -maxdepth 2 -type f -name 'manifest*' -o -name 'MANIFEST*' -o -name '*.sha256' 2>/dev/null | while read -r f; do
    log "BACKUP_MANIFEST=${f}"
    head -20 "$f" 2>/dev/null | while read -r line; do log "MANIFEST_LINE=${line}"; done
  done
  find "${BACKUP_ROOT}" -maxdepth 1 -mindepth 1 -type d 2>/dev/null | sort | while read -r d; do
    log "BACKUP_DIR=${d}"
  done
else
  log "BACKUP_ROOT=missing"
fi

for d in /var/backups/supabase /home/*/backups /root/backups /opt/backups; do
  [[ -e $d ]] 2>/dev/null || continue
  log "SUPABASE_BACKUP_CANDIDATE=${d}"
  find "$d" -maxdepth 2 -type f 2>/dev/null | head -15 | while read -r f; do log "SUPABASE_BACKUP_FILE=${f}"; done
done

log "STEP=nginx_gate_search"
if command -v nginx >/dev/null 2>&1; then
  nginx -t 2>&1 | while read -r line; do log "NGINX_T=${line}"; done || true
  NGINX_DUMP="$(sudo nginx -T 2>/dev/null || true)"
  if [[ -n "${NGINX_DUMP}" ]]; then
    echo "${NGINX_DUMP}" | grep -n 'return 503\|Service temporarily unavailable\|Retry-After' | head -20 | while read -r line; do
      log "NGINX_GATE_MATCH=${line}"
    done
    echo "${NGINX_DUMP}" | grep -n "server_name.*${DOMAIN}" | head -5 | while read -r line; do
      log "NGINX_VHOST=${line}"
    done
  fi
fi

HESTIA_GLOB="/home/*/conf/web/${DOMAIN}/"
if compgen -G "${HESTIA_GLOB}*" >/dev/null 2>&1; then
  for f in /home/*/conf/web/"${DOMAIN}"/*; do
    [[ -f "$f" ]] || continue
    grep -n 'return 503\|Service temporarily unavailable' "$f" 2>/dev/null | while read -r line; do
      log "HESTIA_GATE file=${f} line=${line}"
    done || true
  done
fi

MAINT="${APP_ROOT}/storage/framework/maintenance.php"
if [[ -f "${MAINT}" ]]; then
  log "LARAVEL_MAINTENANCE=active"
else
  log "LARAVEL_MAINTENANCE=inactive"
fi

if [[ -f "${APP_ROOT}/.env" ]]; then
  log "ENV_SUMMARY_START"
  redact_env < "${APP_ROOT}/.env" | while read -r line; do log "ENV_SAFE=${line}"; done
  log "ENV_SUMMARY_END"
fi

for svc in nginx php8.4-fpm php8.5-fpm php-fpm; do
  if systemctl is-active "$svc" >/dev/null 2>&1; then
    log "SERVICE_${svc}=active"
  elif systemctl list-unit-files "$svc" 2>/dev/null | grep -q "$svc"; then
    log "SERVICE_${svc}=$(systemctl is-active "$svc" 2>/dev/null || echo unknown)"
  fi
done

PUB="$(curl -sS -o /tmp/a420-pub.txt -w '%{http_code}' -H 'Accept: application/json' "https://${DOMAIN}/api/health" 2>/dev/null || echo 000)"
log "HTTP_PUBLIC=${PUB} BODY=$(head -c 120 /tmp/a420-pub.txt 2>/dev/null | tr -d '\n')"

LOC="$(curl -sS -o /tmp/a420-loc.txt -w '%{http_code}' -H 'Accept: application/json' \
  --resolve "${DOMAIN}:443:127.0.0.1" "https://${DOMAIN}/api/health" -k 2>/dev/null || echo 000)"
log "HTTP_LOCAL_TLS=${LOC} BODY=$(head -c 120 /tmp/a420-loc.txt 2>/dev/null | tr -d '\n')"

log "STEP=A4.20_AUDIT_COMPLETE"
log "BACKUP_METHOD_NOTE=Prefer Supabase dashboard/PITR or pg_dump with credentials from .env via env file not argv; use PGPASSFILE or .pgpass mode 600"