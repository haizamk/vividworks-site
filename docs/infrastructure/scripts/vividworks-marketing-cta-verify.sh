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
seo_js="$(printf '%s' "$body" | rg -o 'Seo-[A-Za-z0-9_-]+\.js' | head -1 || true)"
if [[ -n "$seo_js" ]]; then
  seo_body="$(curl -fsSL "${HOST}/assets/${seo_js}")"
  if printf '%s' "$seo_body" | rg -q 'gosme\.my' && printf '%s' "$seo_body" | rg -q '/register'; then
    echo "OK: marketing SaaS bridge live (gosme.my CTAs enabled)"
    exit 0
  fi
fi
if printf '%s' "$body" | rg -q 'https://gosme\.my/register'; then
  echo "OK: gosme CTA signals in marketing bundle"
  exit 0
fi
echo "FAIL: SaaS CTA bridge not live — deploy main with site.ts gosme fallback + production-build.env" >&2
exit 1