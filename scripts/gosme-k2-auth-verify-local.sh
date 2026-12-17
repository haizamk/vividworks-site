#!/usr/bin/env bash
# K2: local auth lifecycle PHPUnit (SQLite) — method filter avoids brittle path list.
set -euo pipefail
cd "$(dirname "$0")/../laravel"
env -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit tests/Feature/Platform \
  --filter 'test_login_|test_logout_|test_deactivate_staff_revokes_non_platform_sanctum_tokens|test_suspend_|test_suspended_user'