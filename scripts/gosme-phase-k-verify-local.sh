#!/usr/bin/env bash
# Phase K local verify bundle (repo only — not staging/production).
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo"
npm test
npm run test:platform-staff-spa
"$repo/scripts/gosme-k1-matrix-verify-local.sh"
"$repo/scripts/gosme-k2-auth-verify-local.sh"
"$repo/scripts/gosme-k3-parity-local.sh"
cd "$repo/laravel"
env -u PLATFORM_STAFF_API_ENABLED ./vendor/bin/phpunit tests/Unit/Platform tests/Feature/Platform