#!/usr/bin/env bash
# Verify app.gosme.my Studio SPA build fingerprints (API host + no staging leak).
# Usage: GOSME_SAAS_HOST=https://app.gosme.my ./gosme-saas-prod-build-verify.sh
set -euo pipefail

HOST="${GOSME_SAAS_HOST:-https://app.gosme.my}"
HOST="${HOST%/}"

html="$(curl -fsSL "${HOST}/")"
index_js="$(printf '%s' "$html" | rg -o '/assets/index-[^"'\'' ]+\.js' | head -1 || true)"
index_body=""
mapfile -t assets < <(printf '%s' "$html" | rg -o '/assets/[^"'\'' ]+\.js' | sort -u)
if [[ -n "$index_js" ]]; then
  index_body="$(curl -fsSL "${HOST}${index_js}")"
  while IFS= read -r lazy; do
    assets+=("/assets/${lazy}")
  done < <(printf '%s' "$index_body" | rg -o 'DemoBanner-[A-Za-z0-9_-]+\.js|WizardPage-[A-Za-z0-9_-]+\.js|EditorPage-[A-Za-z0-9_-]+\.js|GrapesSpikeCanvas-[A-Za-z0-9_-]+\.js' | sort -u)
fi

if ((${#assets[@]} == 0)); then
  echo "FAIL: no /assets/*.js in ${HOST}/" >&2
  exit 1
fi

found_staging=0
found_prod_api=0
found_prod_w1=0
found_grapes_spike=0
found_grapes_api_save=0
found_studio_cta_copy=0

for asset in "${assets[@]}"; do
  body="$(curl -fsSL "${HOST}${asset}")"
  if printf '%s' "$body" | rg -q 'VITE_LARAVEL_API_URL:`https://api\.vividworks\.my`'; then
    found_prod_api=1
    if printf '%s' "$body" | rg -q 'VITE_PROD_W1_ENABLED:`true`'; then
      found_prod_w1=1
    fi
  elif printf '%s' "$body" | rg -q 'api\.vividworks\.my'; then
    found_prod_api=1
  fi
  if [[ "$asset" == *WizardPage* ]] && printf '%s' "$body" | rg -q 'label:`API staging\.'; then
    echo "FAIL: WizardPage hardcodes API staging banner on ${HOST}" >&2
    found_staging=1
  fi
  if [[ "$asset" == *GrapesSpikeCanvas* ]] || [[ "$asset" == *EditorPage* ]]; then
    if printf '%s' "$body" | rg -q 'GrapesSpikeCanvas|grapesjs'; then
      found_grapes_spike=1
    fi
    if printf '%s' "$body" | rg -q 'grapes-draft|Simpan draf'; then
      found_grapes_api_save=1
    fi
  fi
done

if printf '%s' "$index_body" | rg -q 'Papan pemuka'; then
  found_studio_cta_copy=1
fi

if ((found_staging)); then
  exit 1
fi

if ((!found_prod_api)); then
  echo "WARN: api.vividworks.my not found in JS chunks — confirm VITE_LARAVEL_API_URL at docker build (gosme-saas-apex-deploy.sh)" >&2
fi

echo "OK: ${#assets[@]} JS chunk(s) on ${HOST}"
echo "    prod_api_baked=${found_prod_api} prod_w1_copy=${found_prod_w1} grapes_chunk=${found_grapes_spike} grapes_api_save=${found_grapes_api_save} frontpage_dashboard_cta=${found_studio_cta_copy}"
echo "    Redeploy (ag-vm101 /opt/gosme-hosting): ./docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh <COMMIT>  |  ./docs/infrastructure/scripts/gosme-studio-app-deploy-remote.sh <COMMIT>"