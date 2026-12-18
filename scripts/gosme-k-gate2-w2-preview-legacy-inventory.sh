#!/usr/bin/env bash
# K-Gate 2 W2 / R-04: read-only preview marketing legacy L1 inventory (no secrets).
set -euo pipefail

preview_host="${GOSME_PREVIEW_HOST:-https://preview.vividworks.my}"
staging_host="${GOSME_STAGING_API_BASE:-https://api-staging.vividworks.my}"

echo "== K-Gate 2 W2 preview inventory =="

health=$(curl -sS "${preview_host}/api/health" 2>/dev/null || echo '{}')
echo "preview_health=${health}"

anon_preview=$(curl -sS -o /dev/null -w "%{http_code}" "${preview_host}/api/inquiries")
anon_staging=$(curl -sS -o /dev/null -w "%{http_code}" "${staging_host}/api/inquiries")
echo "GET preview /api/inquiries (no bearer) -> ${anon_preview}"
echo "GET staging /api/inquiries (no bearer) -> ${anon_staging}"

repo="$(cd "$(dirname "$0")/.." && pwd)"
if [[ "${GOSME_W2_CONTAINER_INVENTORY:-1}" == "1" ]]; then
  echo "Container env keys (names only):"
  "${repo}/.github/scripts/ssh-preview-vps.sh" bash -s <<'REMOTE'
set -euo pipefail
C=${GOSME_PREVIEW_CONTAINER:-vividpreview-site}
sudo docker inspect "$C" --format '{{.Config.Image}}' 2>/dev/null || { echo "container_missing"; exit 0; }
sudo docker inspect "$C" --format '{{range .Config.Env}}{{println .}}{{end}}' \
  | grep -E '^(DATABASE_URL|PORT|NODE_ENV)=' \
  | sed 's/=.*$/=***/' || true
sudo docker exec "$C" node -e "const k=Object.keys(process.env).filter(x=>x.includes('TOKEN')&&x.length<32); console.log('token_env_keys='+k.join(','));" 2>/dev/null || echo "token_env_keys="
for f in ~/vividpreview/preview-build.env /home/*/vividpreview/preview-build.env; do
  if [[ -f "$f" ]]; then
    echo "preview_build_env=$(basename "$(dirname "$f")")/preview-build.env"
    grep -E '^VITE_LARAVEL_API_URL=' "$f" | sed -E 's#=https?://([^/]+).*#=host:\1#' || true
    break
  fi
done
REMOTE
fi

echo "Interpretation: preview Express hides L1 when legacy bearer env unset (404). Hub PG inquiries: use staging Laravel API."