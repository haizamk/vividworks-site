#!/usr/bin/env bash
# K1: permission matrix conformance (PHPUnit + staff SPA canonical fixture).
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
spa_pkg="platform-staff"
fixture_dir="$repo/$spa_pkg/fixtures"
mkdir -p "$fixture_dir"
php "$repo/laravel/bin/export-platform-role-matrix.php" >"$fixture_dir/platform-role-matrix.json"
cd "$repo/laravel"
env -u PLATFORM_STAFF_API_ENABLED ./vendor/bin/phpunit \
  tests/Unit/Platform/PlatformRolePermissionTest.php \
  tests/Unit/Platform/PlatformRolePermissionMatrixFixtureTest.php