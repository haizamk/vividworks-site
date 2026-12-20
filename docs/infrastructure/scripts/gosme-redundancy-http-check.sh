#!/usr/bin/env bash
# HTTP checks mirroring recommended Uptime Kuma monitors (Trek D3).
# Usage: ./gosme-redundancy-http-check.sh
set -euo pipefail

fail=0

check() {
  local name="$1"
  local url="$2"
  local expect="${3:-200}"
  local code
  code="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 25 "$url" || echo "000")"
  if [[ "$code" == "$expect" ]]; then
    echo "OK  $name  $code  $url"
  else
    echo "FAIL $name  $code (want $expect)  $url" >&2
    fail=1
  fi
}

check "prod_api_health" "https://api.vividworks.my/api/health"
check "staging_api_health" "https://api-staging.vividworks.my/api/health"
check "gosme_apex" "https://gosme.my/"
if [[ "${GOSME_CHECK_STUDIO_APP:-0}" == "1" ]]; then
  check "gosme_studio_app" "https://app.gosme.my/login"
fi
check "www_redirect" "https://www.gosme.my/" "301"
check "edge_demo" "https://demo-spae2e-demo.gosme.my/"
check "owner_pilot" "https://ayamkhairul.gosme.my/"

exit "$fail"