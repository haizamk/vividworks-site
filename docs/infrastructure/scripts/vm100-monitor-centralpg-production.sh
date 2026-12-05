#!/usr/bin/env bash
# Daily-style health check for production on Central PG (post-4L). Run on vm100 as deploy user.
set -euo pipefail
APP=/var/www/vividworks-api
cd "$APP"
STAMP=$(date -Iseconds)
echo "=== centralpg_monitor $STAMP ==="
systemctl is-active wg-quick@wg0 || true
curl -sS -o /dev/null -w "api_health=%{http_code} time_total=%{time_total}s\n" https://api.vividworks.my/api/health
php artisan db:show 2>&1 | grep -E 'Database|Host|Username|PostgreSQL|Open Connections' || true
php artisan tinker --execute='echo optional(DB::selectOne("select inet_server_addr()::text as a"))->a;' 2>/dev/null | tail -1
php artisan tinker --execute='$m=DB::table("migrations")->count(); $g=DB::table("generations")->count(); $i=DB::table("inquiries")->count(); echo "counts migrations=$m generations=$g inquiries=$i";' 2>/dev/null | tail -1
if command -v wg >/dev/null 2>&1; then
  sudo wg show wg0 2>/dev/null | grep -E 'latest handshake|transfer' | head -4 || wg show wg0 2>/dev/null | head -6 || echo "wg_show: permission denied (use sudo)"
fi
LOG=storage/logs/laravel.log
if [ -f "$LOG" ]; then
  DAY=$(date -u +%Y-%m-%d)
  N=$(grep "$DAY" "$LOG" 2>/dev/null | grep -ciE 'SQLSTATE|connection refused|FATAL.*database' || true)
  echo "laravel_sql_errors_today_approx=$N"
fi
BACKUPS=$(ls -1 "$APP"/.env.supabase-backup-* 2>/dev/null | wc -l)
echo "supabase_env_backups=$BACKUPS"