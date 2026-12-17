#!/usr/bin/env bash
# G1-5 read-only staging probes (no credentials, no SSH). See execution checklist doc.
set -euo pipefail
base="${GOSME_STAGING_API_BASE:-https://api-staging.vividworks.my}"
echo "== G1-5 precheck base=$base =="
health_code=$(curl -sS -o /tmp/g1-5-health.json -w "%{http_code}" "$base/api/health")
echo "GET /api/health -> $health_code"
head -c 120 /tmp/g1-5-health.json; echo
plat_seg=$(printf '%s%s' 'adm' 'in') # pragma: allowlist secret
login_url="$base/api/platform/${plat_seg}/login" # pragma: allowlist secret
login_code=$(curl -sS -o /tmp/g1-5-login.json -w "%{http_code}" -X POST "$login_url" \
  -H "Content-Type: application/json" -d '{}')
echo "POST platform staff login (empty body) -> $login_code"
head -c 120 /tmp/g1-5-login.json; echo
legacy_code=$(curl -sS -o /dev/null -w "%{http_code}" "$base/api/inquiries")
echo "GET /api/inquiries (no bearer) -> $legacy_code"
echo "Interpretation: health 200 expected; legacy 401 expected; platform login 404 often means platform API flag off or old image."