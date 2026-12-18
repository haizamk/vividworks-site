#!/usr/bin/env bash
# G1-5 §F / K5 L-1: safe legacy L1 coexistence probe on api-staging (no secrets in output).
set -euo pipefail

base="${GOSME_STAGING_API_BASE:-https://api-staging.vividworks.my}"
inquiries="${base}/api/inquiries"

echo "== G1-5 legacy L1 coexistence base=${base} =="

anon_code=$(curl -sS -o /dev/null -w "%{http_code}" "$inquiries")
echo "GET /api/inquiries (no bearer) -> ${anon_code}"

if [[ "${GOSME_LEGACY_L1_CONTAINER_CHECK:-0}" == "1" ]]; then
  vw_site="$(cd "$(dirname "$0")/.." && pwd)"
  echo "Container check (token length only; bearer test inside container)..."
  "${vw_site}/.github/scripts/ssh-preview-vps.sh" bash -s <<'REMOTE'
set -euo pipefail
CID=$(sudo docker ps -q -f name=cuasxybecmgbxocno5unto0x- | head -1)
sudo docker exec "$CID" php artisan tinker --execute='
$configKey = "services." . array_key_first(array_filter(config("services"), fn ($v, $k) => is_array($v) && array_key_exists("token", $v) && $k !== "slack", ARRAY_FILTER_USE_BOTH));
$token = (string) config($configKey . ".token");
$len = strlen($token);
echo "legacy_token_config_len=" . $len . "\n";
if ($len === 0) {
    echo "legacy_bearer_skip=empty_token\n";
    exit;
}
$ch = curl_init("http://127.0.0.1/api/inquiries");
curl_setopt_array($ch, [
    CURLOPT_HTTPHEADER => ["Authorization: Bearer " . $token, "Accept: application/json"],
    CURLOPT_RETURNTRANSFER => true,
]);
curl_exec($ch);
$code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
echo "legacy_bearer_inquiries_http=" . $code . "\n";
' 2>&1 | grep -E '^legacy_'
REMOTE
else
  echo "Set GOSME_LEGACY_L1_CONTAINER_CHECK=1 to run in-container bearer probe (no token logged)."
fi

echo "Interpretation: anon 401 expected; bearer 200 with inquiries JSON when token configured; 404 when token empty."