#!/usr/bin/env bash
# A4.18 — Production schema bootstrap on VM100 (operator script).
# Run on vividworks-vm100 as a user that can read /var/www/vividworks-api/.env
# and execute php artisan. Does not seed data. Does not lift the Nginx 503 gate.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/vividworks-api}"
DEPLOY_SHA_EXPECTED="${DEPLOY_SHA_EXPECTED:-12aa29f5ab8f29b8e4a894a319d6a1a59f8935fe}"

log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

log "STEP=A4.18_VM_MIGRATE_BEGIN"
log "APP_ROOT=${APP_ROOT}"

cd "${APP_ROOT}"

if ! command -v php >/dev/null 2>&1; then
  log "ERROR=php_not_found"
  exit 1
fi

if [[ -f .git/HEAD ]]; then
  HEAD_SHA="$(git rev-parse HEAD 2>/dev/null || true)"
  log "GIT_HEAD=${HEAD_SHA:-unknown}"
  if [[ -n "${HEAD_SHA}" && "${HEAD_SHA}" != "${DEPLOY_SHA_EXPECTED}"* ]]; then
    log "WARN=git_head_differs_from_approved_deploy expected=${DEPLOY_SHA_EXPECTED}"
  fi
fi

php -v | head -1 | while read -r line; do log "PHP=${line}"; done

log "STEP=pre_migrate_status"
php artisan migrate:status || true

log "STEP=migrate_force"
php artisan migrate --force --no-interaction

log "STEP=post_migrate_status"
php artisan migrate:status

log "STEP=A4.18_VM_MIGRATE_COMPLETE"
log "NEXT=run scripts/ops/a4-18-public-schema-audit.sql on Supabase Production"