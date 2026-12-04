#!/usr/bin/env bash
# Rollback production Laravel on vm100 from Central PG back to Supabase.
# Run on vm100 as the deploy user (must write /var/www/vividworks-api/.env):
#   BACKUP=/var/www/vividworks-api/.env.supabase-backup-YYYYMMDDTHHMMSSZ bash vm100-rollback-centralpg-to-supabase.sh
set -euo pipefail
APP=/var/www/vividworks-api
BACKUP="${BACKUP:-}"
if [ -z "$BACKUP" ]; then
  BACKUP=$(ls -1t "$APP"/.env.supabase-backup-* 2>/dev/null | head -1 || true)
fi
if [ -z "$BACKUP" ] || [ ! -f "$BACKUP" ]; then
  echo "Set BACKUP to a .env.supabase-backup-* file from cutover." >&2
  exit 1
fi
cp -a "$BACKUP" "$APP/.env"
cd "$APP"
php artisan config:clear --no-interaction
php artisan cache:clear --no-interaction 2>/dev/null || true
if sudo -n systemctl reload php8.4-fpm 2>/dev/null; then
  echo "php8.4-fpm reloaded"
fi
echo "rollback_env_restored from $(basename "$BACKUP")"
curl -sS -o /dev/null -w "health_http=%{http_code}\n" https://api.vividworks.my/api/health