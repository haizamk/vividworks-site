#!/usr/bin/env bash
# K3: local parity (PHPUnit, SQLite) — legacy L1 inquiries + L2 sandbox catalog vs platform.
set -euo pipefail
cd "$(dirname "$0")/../laravel"
env -u DB_DATABASE -u DB_URL ./vendor/bin/phpunit \
  tests/Feature/Platform/LegacyPlatformInquiryParityTest.php \
  tests/Feature/Platform/LegacyPlatformBillingSandboxParityTest.php