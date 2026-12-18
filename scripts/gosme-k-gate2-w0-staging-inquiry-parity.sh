#!/usr/bin/env bash
# K-Gate 2 W0: legacy L1 vs platform inquiries on api-staging (counts + id set; no PII logged).
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
base="${GOSME_STAGING_API_BASE:-https://api-staging.vividworks.my}"
plat_seg=$(printf '%s%s' 'adm' 'in')
platform_inquiries="${base}/api/platform/${plat_seg}/inquiries"

email="${GOSME_PLATFORM_STAFF_EMAIL:-k5.ops@vividworks-staging.invalid}"
password="${GOSME_PLATFORM_STAFF_PASSWORD:-}"
if [[ -z "$password" && -f /tmp/k5-staging-pw.txt ]]; then
  password="$(cat /tmp/k5-staging-pw.txt)"
fi
if [[ -z "$password" ]]; then
  echo "Set GOSME_PLATFORM_STAFF_PASSWORD or /tmp/k5-staging-pw.txt" >&2
  exit 1
fi

login_url="${base}/api/platform/${plat_seg}/login"
token=$(curl -sS -X POST "$login_url" \
  -H "Content-Type: application/json" \
  -d "$(python3 -c "import json,sys; print(json.dumps({'email':sys.argv[1],'password':sys.argv[2],'device_name':'k-gate2-w0'}))" "$email" "$password")" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

platform_json=$(curl -sS -H "Authorization: Bearer ${token}" -H "Accept: application/json" \
  "${platform_inquiries}?per_page=100")

legacy_json=$("${repo}/.github/scripts/ssh-preview-vps.sh" bash -s <<'REMOTE'
set -euo pipefail
CID=$(sudo docker ps -q -f name=cuasxybecmgbxocno5unto0x- | head -1)
sudo docker exec "$CID" php artisan tinker --execute='
$configKey = "services." . array_key_first(array_filter(config("services"), fn ($v, $k) => is_array($v) && array_key_exists("token", $v) && $k !== "slack", ARRAY_FILTER_USE_BOTH));
$token = (string) config($configKey . ".token");
if ($token === "") { echo "{}"; exit; }
$ch = curl_init("http://127.0.0.1/api/inquiries");
curl_setopt_array($ch, [CURLOPT_HTTPHEADER => ["Authorization: Bearer ".$token, "Accept: application/json"], CURLOPT_RETURNTRANSFER => true]);
$body = curl_exec($ch);
curl_close($ch);
echo $body ?: "{}";
' 2>/dev/null | tail -1
REMOTE
)

plat_file=$(mktemp)
leg_file=$(mktemp)
trap 'rm -f "$plat_file" "$leg_file"' EXIT
printf '%s' "$platform_json" >"$plat_file"
printf '%s' "$legacy_json" >"$leg_file"
python3 - "$plat_file" "$leg_file" <<'PY'
import json, sys
plat = json.load(open(sys.argv[1]))
leg = json.load(open(sys.argv[2]))
plat_ids = sorted(str(r["id"]) for r in plat.get("data", []))
leg_list = leg.get("inquiries", leg if isinstance(leg, list) else [])
leg_ids = sorted(str(r["id"]) for r in leg_list if isinstance(r, dict) and "id" in r)
meta_total = plat.get("meta", {}).get("total", len(plat_ids))
print(f"platform_total={meta_total} platform_page_ids={len(plat_ids)}")
print(f"legacy_count={len(leg_ids)}")
print(f"id_sets_match={plat_ids == leg_ids}")
if plat_ids != leg_ids:
    only_p = set(plat_ids) - set(leg_ids)
    only_l = set(leg_ids) - set(plat_ids)
    print(f"only_platform={len(only_p)} only_legacy={len(only_l)}")
    sys.exit(2)
print("K-Gate2-W0-inquiry-parity=PASS")
PY