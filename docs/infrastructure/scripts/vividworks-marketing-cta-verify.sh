#!/usr/bin/env bash
# Verify marketing CTAs point at gosme.my (not /akan-datang only).
set -euo pipefail

HOST="${VIVIDWORKS_MKT_HOST:-https://vividworks.my}"
HOST="${HOST%/}"
html="$(curl -fsSL "${HOST}/")"
index_js="$(printf '%s' "$html" | rg -o '/assets/index-[^"'\'' ]+\.js' | head -1 || true)"
if [[ -z "$index_js" ]]; then
  echo "FAIL: no index JS on ${HOST}" >&2
  exit 1
fi
body="$(curl -fsSL "${HOST}${index_js}")"
if printf '%s' "$body" | rg -q 'https://gosme\.my/register'; then
  echo "OK: gosme.my/register baked in marketing bundle"
  exit 0
fi
if printf '%s' "$body" | rg -q 'gosme\.my'; then
  echo "OK: gosme.my referenced (register path may be composed at runtime)"
  exit 0
fi
echo "FAIL: SaaS CTA bridge not live — rebuild with VITE_SAAS_APP_BASE_URL=https://gosme.my" >&2
exit 1