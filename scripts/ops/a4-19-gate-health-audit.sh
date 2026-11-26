#!/usr/bin/env bash
# A4.19 — Gate + health audit on vividworks-vm100.
# Run as admin; uses sudo for nginx/php-fpm checks. Read-only except nginx -t.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/vividworks-api}"
DOMAIN="${DOMAIN:-api.vividworks.my}"
PUBLIC_URL="${PUBLIC_URL:-https://${DOMAIN}/api/health}"

log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

log "STEP=A4.19_GATE_HEALTH_AUDIT_BEGIN"
log "APP_ROOT=${APP_ROOT}"
log "DOMAIN=${DOMAIN}"

if [[ -f "${APP_ROOT}/storage/framework/maintenance.php" ]]; then
  log "LARAVEL_MAINTENANCE=active file=${APP_ROOT}/storage/framework/maintenance.php"
else
  log "LARAVEL_MAINTENANCE=inactive"
fi

log "STEP=artisan_about_db"
sudo -u www-data php "${APP_ROOT}/artisan" about 2>/dev/null | grep -E 'Environment|Debug|URL|Database' || true

log "STEP=local_health_via_tls_loopback"
LOCAL_CODE="$(curl -sS -o /tmp/a419-local.json -w '%{http_code}' \
  -H 'Accept: application/json' \
  --resolve "${DOMAIN}:443:127.0.0.1" \
  "https://${DOMAIN}/api/health" -k 2>/dev/null || echo 000)"
log "HTTP_LOCAL_HOST_HEADER=${LOCAL_CODE}"
if [[ -f /tmp/a419-local.json ]]; then
  log "BODY_LOCAL=$(head -c 200 /tmp/a419-local.json)"
fi

log "STEP=public_health"
PUB_CODE="$(curl -sS -o /tmp/a419-pub.json -w '%{http_code}' "${PUBLIC_URL}" 2>/dev/null || echo 000)"
log "HTTP_PUBLIC=${PUB_CODE}"
if [[ -f /tmp/a419-pub.json ]]; then
  log "BODY_PUBLIC=$(head -c 200 /tmp/a419-pub.json)"
fi

log "STEP=nginx_503_directives"
if command -v nginx >/dev/null 2>&1; then
  sudo nginx -t 2>&1 | while read -r line; do log "NGINX_T=${line}"; done || true
  sudo nginx -T 2>/dev/null | grep -nE 'return 503|Service temporarily unavailable|Retry-After' | head -30 | while read -r line; do
    log "NGINX_MATCH=${line}"
  done || log "NGINX_MATCH=none_or_permission"
  sudo nginx -T 2>/dev/null | grep -n "server_name.*${DOMAIN}" | head -5 | while read -r line; do
    log "NGINX_VHOST=${line}"
  done || true
fi

HESTIA_CONF="/home/*/conf/web/${DOMAIN}/nginx*.conf"
if compgen -G ${HESTIA_CONF} >/dev/null 2>&1; then
  for f in ${HESTIA_CONF}; do
    log "HESTIA_INCLUDE=${f}"
    grep -nE 'return 503|error_page|maintenance|proxy_pass|fastcgi_pass' "$f" 2>/dev/null | head -20 | while read -r line; do
      log "HESTIA_LINE=${line}"
    done || true
  done
fi

log "STEP=php_fpm_ping"
if systemctl is-active php8.4-fpm >/dev/null 2>&1; then
  log "PHP_FPM_8_4=active"
else
  log "PHP_FPM_8_4=inactive"
  systemctl is-active php8.5-fpm 2>/dev/null && log "PHP_FPM_8_5=active" || log "PHP_FPM_8_5=unknown"
fi

log "STEP=A4.19_GATE_HEALTH_AUDIT_COMPLETE"
log "INTERPRETATION=If HTTP_LOCAL is 200 JSON ok:true and HTTP_PUBLIC is 503 plaintext, gate is Nginx (not Laravel)."