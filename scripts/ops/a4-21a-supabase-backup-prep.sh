#!/usr/bin/env bash
# A4.21A — Supabase Production backup preparation (READ-ONLY).
# Run on vividworks-vm100. Does NOT run pg_dump, create dirs, or print secrets.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/vividworks-api}"
BACKUP_DEST="${BACKUP_DEST:-/var/backups/vividworks-production}"
ENV_FILE="${ENV_FILE:-${APP_ROOT}/.env}"

log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }

log "REPORT=A4.21A_BACKUP_PREPARATION"
log "REMOTE_HOST=$(hostname -f 2>/dev/null || hostname)"
log "REMOTE_USER=$(whoami)"

for cmd in pg_dump psql; do
  if command -v "$cmd" >/dev/null 2>&1; then
    log "TOOL_${cmd}=$(command -v "$cmd")"
    "$cmd" --version 2>/dev/null | head -1 | while read -r v; do log "TOOL_${cmd}_VERSION=${v}"; done
  else
    log "TOOL_${cmd}=missing"
  fi
done

if [[ -f "${ENV_FILE}" ]]; then
  log "ENV_FILE=present"
  # Masked connection fields only (no passwords)
  while IFS= read -r line; do
    case "$line" in
      DB_CONNECTION=*|DB_HOST=*|DB_PORT=*|DB_DATABASE=*|DB_USERNAME=*|DB_SSLMODE=*|DB_URL=*|DATABASE_URL=*)
        key="${line%%=*}"
        val="${line#*=}"
        if [[ "$key" == "DB_PASSWORD" || "$key" == "DATABASE_URL" || "$key" == "DB_URL" ]]; then
          if [[ "$key" == "DB_PASSWORD" ]]; then
            log "DB_PASSWORD=***REDACTED***"
          else
            log "${key}=***REDACTED_URI***"
          fi
        else
          # hide password embedded in URL if someone put it only in DATABASE_URL
          if [[ "$key" == "DB_CONNECTION" || "$key" == "DB_HOST" || "$key" == "DB_PORT" || "$key" == "DB_DATABASE" || "$key" == "DB_USERNAME" || "$key" == "DB_SSLMODE" ]]; then
            log "${key}=${val}"
          fi
        fi
        ;;
    esac
  done < <(grep -E '^(DB_CONNECTION|DB_HOST|DB_PORT|DB_DATABASE|DB_USERNAME|DB_PASSWORD|DB_SSLMODE|DB_URL|DATABASE_URL)=' "${ENV_FILE}" 2>/dev/null || true)
else
  log "ENV_FILE=missing"
fi

# Reachability: use Laravel .env via php (no password in process list) if artisan available
if [[ -f "${APP_ROOT}/artisan" ]]; then
  log "STEP=readonly_db_ping"
  sudo -u www-data php -r '
    require "vendor/autoload.php";
    $app = require_once "bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    try {
        $row = Illuminate\Support\Facades\DB::selectOne("select 1 as ok");
        echo "DB_PING=" . ($row->ok ?? "?") . PHP_EOL;
    } catch (Throwable $e) {
        echo "DB_PING=fail class=" . get_class($e) . PHP_EOL;
    }
  ' 2>/dev/null | while read -r line; do log "${line}"; done || log "DB_PING=skip_artisan_failed"
fi

log "STEP=disk_space"
df -h /var/backups 2>/dev/null | tail -n +1 | while read -r line; do log "DF_VAR_BACKUPS=${line}"; done || log "DF_VAR_BACKUPS=path_missing"
df -h / 2>/dev/null | tail -1 | while read -r line; do log "DF_ROOT=${line}"; done

log "STEP=backup_destination_probe"
if [[ -d /var/backups ]]; then
  log "VAR_BACKUPS_EXISTS=yes"
  ls -ld /var/backups 2>/dev/null | while read -r line; do log "VAR_BACKUPS_STAT=${line}"; done
else
  log "VAR_BACKUPS_EXISTS=no"
fi

if [[ -d "${BACKUP_DEST}" ]]; then
  log "BACKUP_DEST_EXISTS=yes path=${BACKUP_DEST}"
else
  log "BACKUP_DEST_EXISTS=no path=${BACKUP_DEST}"
  if [[ -w /var/backups ]] 2>/dev/null; then
    log "BACKUP_DEST_CREATE_AS_ADMIN=likely_yes_without_sudo"
  elif sudo -n true 2>/dev/null; then
    log "BACKUP_DEST_CREATE_REQUIRES=sudo"
  else
    log "BACKUP_DEST_CREATE=unknown_need_sudo_password"
  fi
fi

log "CREDENTIAL_HANDLING=recommended_PGPASSFILE_mode_600_not_on_argv"
log "PROPOSED_DUMP_FORMAT=pg_dump_custom_Fc"
log "PROPOSED_VERIFY=pg_restore_--list_and_sha256sum"
log "BACKUP_SCOPE=supabase_vividworks-production_public_schema_schema_and_data"
log "FINAL_STATUS=READY_FOR_BACKUP_EXECUTION_PENDING_OWNER"
log "NOTE=Do_not_run_pg_dump_until_owner_approves_A4.21B"