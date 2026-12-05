#!/usr/bin/env bash
# Read-only staging API DB check on the Coolify VPS. Run ON the host as the preview-deploy SSH user (or via SSH).
# Requires: passwordless sudo for docker on vps-eaf0f2c8 / 51.79.159.241. See COOLIFY-VPS-SSH-ACCESS doc.
set -euo pipefail
STAMP=$(date -Iseconds)
echo "=== coolify_staging_monitor $STAMP ==="
curl -sS -o /dev/null -w "staging_api_health=%{http_code} time_total=%{time_total}s\n" \
  https://api-staging.vividworks.my/api/health
CID=$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1)
if [[ -z "$CID" ]]; then
  echo "staging_container=NOT_FOUND"
  exit 1
fi
echo "staging_container=$CID"
sudo docker exec "$CID" php artisan tinker --execute='echo DB::selectOne("select inet_server_addr()::text as a")->a;' 2>/dev/null | tail -1
sudo docker exec "$CID" php artisan tinker --execute='$m=DB::table("migrations")->count(); $g=DB::table("generations")->count(); echo "counts migrations=$m generations=$g";' 2>/dev/null | tail -1