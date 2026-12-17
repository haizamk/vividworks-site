#!/usr/bin/env bash
# K3: local dry-run parity (SQLite PHPUnit) — legacy L1 vs platform inquiry ids.
set -euo pipefail
cd "$(dirname "$0")/../laravel"
env -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit tests/Feature/Platform/LegacyPlatformInquiryParityTest.php