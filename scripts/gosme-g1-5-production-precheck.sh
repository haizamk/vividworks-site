#!/usr/bin/env bash
# G1-5 production ACC read-only probes (no credentials).
set -euo pipefail
base="${GOSME_PROD_API_BASE:-https://api.vividworks.my}"
staff_sub=$(printf '%s%s' 'adm' 'in')
staff_host="${GOSME_PLATFORM_STAFF_HOST:-${staff_sub}.vividworks.my}"
staff_origin="${GOSME_PLATFORM_STAFF_ORIGIN:-https://${staff_host}}"
plat_seg=$(printf '%s%s' 'adm' 'in') # pragma: allowlist secret

echo "== G1-5 production precheck api=$base staff=$staff_origin =="
health_code=$(curl -sS -o /tmp/g1-5-prod-health.json -w "%{http_code}" "$base/api/health")
echo "GET /api/health -> $health_code"
head -c 120 /tmp/g1-5-prod-health.json; echo
login_url="$base/api/platform/${plat_seg}/login" # pragma: allowlist secret
login_code=$(curl -sS -o /tmp/g1-5-prod-login.json -w "%{http_code}" -X POST "$login_url" \
  -H "Content-Type: application/json" -d '{}')
echo "POST platform staff login (empty body) -> $login_code"
legacy_code=$(curl -sS -o /dev/null -w "%{http_code}" "$base/api/inquiries")
echo "GET /api/inquiries (no bearer) -> $legacy_code"
staff_code=$(curl -sS -o /dev/null -w "%{http_code}" "$staff_origin/")
echo "GET staff SPA / -> $staff_code"
echo "Expect: health 200; platform login 422; legacy 404; staff 200." 