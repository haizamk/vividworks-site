#!/usr/bin/env bash
# Loopback Central-PG test listener on vm100 (Phase 4J). Copy to ~/vividworks-centralpg-prod-test/serve.sh
# and set DB_PASSWORD from hub production-app.password.env before running.
set -euo pipefail
cd /var/www/vividworks-api
export DB_URL=
export DB_HOST=10.77.0.1
export DB_PORT=5432
export DB_DATABASE=vividworks_production_db
export DB_USERNAME=vividworks_production_app
: "${DB_PASSWORD:?set DB_PASSWORD in this script or the environment}"
export DB_SSLMODE=require
export APP_URL=http://127.0.0.1:19081
php artisan config:clear --no-interaction
exec php artisan serve --host=127.0.0.1 --port=19081