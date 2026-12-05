#!/usr/bin/env bash
# Rollback api-staging Coolify app (cuasxybecmgbxocno5unto0x) to Supabase .env backup.
# Run on staging VPS (51.79.159.241) with sudo docker access:
#   BACKUP=/data/coolify/applications/cuasxybecmgbxocno5unto0x/.env.supabase-backup-YYYYMMDDTHHMMSSZ \
#     sudo bash coolify-staging-rollback-centralpg-to-supabase.sh
set -euo pipefail
APP_DIR=/data/coolify/applications/cuasxybecmgbxocno5unto0x
BACKUP="${BACKUP:-}"
if [ -z "$BACKUP" ]; then
  BACKUP=$(sudo ls -1t "$APP_DIR"/.env.supabase-backup-* 2>/dev/null | head -1 || true)
fi
if [ -z "$BACKUP" ] || [ ! -f "$BACKUP" ]; then
  echo "Set BACKUP to a .env.supabase-backup-* file under $APP_DIR" >&2
  exit 1
fi
sudo cp -a "$BACKUP" "$APP_DIR/.env"
sudo docker compose -f "$APP_DIR/docker-compose.yaml" up -d --force-recreate
sleep 10
C=$(sudo docker ps --format '{{.Names}}' | grep '^cuasxybecmgbxocno5unto0x-' | head -1)
sudo docker exec "$C" php artisan config:clear --no-interaction
echo "rollback_env_restored from $(basename "$BACKUP") container=$C"
curl -sS -o /dev/null -w "api-staging_health=%{http_code}\n" https://api-staging.vividworks.my/api/health