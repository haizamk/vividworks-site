#!/usr/bin/env bash
# Verify gosme.my SPA build fingerprints (API host + no staging leak).
# Usage: GOSME_SAAS_HOST=https://gosme.my ./gosme-saas-prod-build-verify.sh
set -euo pipefail

HOST="${GOSME_SAAS_HOST:-https://gosme.my}"
HOST="${HOST%/}"

html="$(curl -fsSL "${HOST}/")"
mapfile -t assets < <(printf '%s' "$html" | rg -o '/assets/[^"'\'' ]+\.js' | sort -u)

if ((${#assets[@]} == 0)); then
  echo "FAIL: no /assets/*.js in ${HOST}/" >&2
  exit 1
fi

found_staging=0
found_prod_api=0
found_prod_w1=0

for asset in "${assets[@]}"; do
  body="$(curl -fsSL "${HOST}${asset}")"
  if printf '%s' "$body" | rg -q 'api-staging'; then
    echo "FAIL: api-staging string in ${asset}" >&2
    found_staging=1
  fi
  if printf '%s' "$body" | rg -q 'api\.vividworks\.my'; then
    found_prod_api=1
  fi
  if printf '%s' "$body" | rg -q 'API production \(W1\)|Penjanaan sedang diproses oleh API production|production \(W1\)'; then
    found_prod_w1=1
  fi
  if [[ "$asset" == *WizardPage* ]] && printf '%s' "$body" | rg -q 'API staging'; then
    echo "FAIL: WizardPage chunk still mentions API staging on ${HOST}" >&2
    found_staging=1
  fi
done

if ((found_staging)); then
  exit 1
fi

if ((!found_prod_api)); then
  echo "WARN: api.vividworks.my not found in JS chunks — confirm VITE_LARAVEL_API_URL at docker build (gosme-saas-apex-deploy.sh)" >&2
fi

echo "OK: ${#assets[@]} JS chunk(s) on ${HOST}"
echo "    prod_api_baked=${found_prod_api} prod_w1_copy=${found_prod_w1}"
echo "    Redeploy: ./gosme-saas-apex-deploy.sh <COMMIT> on preview VPS after main merges."