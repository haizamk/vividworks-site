#!/usr/bin/env bash
# One controlled staging W1 sync invoke: register → verify → onboard → project → design-generations.
# Requires: outbound HTTPS to api-staging; ssh-preview-vps for email verify (Coolify staging container).
# Does NOT touch production API or vm100.
#
# Usage: ./docs/infrastructure/scripts/staging-w1-happy-path-e2e.sh
# Env: STAMP (optional), BASE (default https://api-staging.vividworks.my)
set -euo pipefail

BASE="${BASE:-https://api-staging.vividworks.my}"
STAMP="${STAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
EMAIL="w1-happy-${STAMP}@test.vividworks.invalid"
EMAIL_LC="$(printf '%s' "$EMAIL" | tr '[:upper:]' '[:lower:]')"
PASS='W1Happy-Path-Test-1!'
RID="w1-staging-happy-${STAMP}"
OUT="${OUT:-/opt/cursor/artifacts/staging-w1-happy-${STAMP}.json}"
SSH="$(cd "$(dirname "$0")/../../.." && pwd)/.github/scripts/ssh-preview-vps.sh"
CURL_MAX="${CURL_MAX:-400}"

log() { echo "[staging-w1-happy] $*" >&2; }

api() {
  local method="$1" path="$2" out="$3"
  shift 3
  curl -sS -o "$out" -w '%{http_code}' -X "$method" "$BASE$path" \
    -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -H 'User-Agent: vividworks-staging-w1-happy/1.0' "$@"
}

verify_email() {
  local email_lc="$1"
  "$SSH" "CID=\$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); sudo docker exec \"\$CID\" php artisan tinker --execute=\"Illuminate\\\\Support\\\\Facades\\\\DB::table('users')->where('email', '${email_lc}')->update(['email_verified_at' => now()]);\"" >/dev/null
}

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

log "register $EMAIL"
reg_http=$(api POST /api/register "$TMP/reg.json" -d "$(jq -n --arg e "$EMAIL" --arg p "$PASS" '{name:"W1 Happy",email:$e,password:$p,password_confirmation:$p}')")
[[ "$reg_http" == "201" || "$reg_http" == "200" ]] || { log "register failed http=$reg_http"; cat "$TMP/reg.json"; exit 1; }

verify_email "$EMAIL_LC"

login_http=$(api POST /api/login "$TMP/login.json" -d "$(jq -n --arg e "$EMAIL" --arg p "$PASS" '{email:$e,password:$p}')")
[[ "$login_http" == "200" ]] || { log "login failed http=$login_http"; cat "$TMP/login.json"; exit 1; }
TOKEN=$(jq -r '.token' "$TMP/login.json")
[[ -n "$TOKEN" && "$TOKEN" != "null" ]] || { log "no token"; exit 1; }
verified=$(jq -r '.email_verified // false' "$TMP/login.json")
if [[ "$verified" != "true" ]]; then
  log "warn: login.email_verified=$verified — continuing if onboarding accepts"
fi

onb_http=$(api POST /api/onboarding "$TMP/onb.json" -H "Authorization: Bearer $TOKEN" -d '{}')
[[ "$onb_http" == "201" || "$onb_http" == "200" ]] || { log "onboarding failed http=$onb_http"; cat "$TMP/onb.json"; exit 1; }

proj_http=$(api POST /api/projects "$TMP/proj.json" -H "Authorization: Bearer $TOKEN" \
  -d "$(jq -n --arg n "W1 happy ${STAMP}" '{display_name:$n,selected_template_id:"minimal-clean"}')")
[[ "$proj_http" == "201" ]] || { log "project failed http=$proj_http"; cat "$TMP/proj.json"; exit 1; }
PROJECT=$(jq -r .project_id "$TMP/proj.json")
[[ -n "$PROJECT" && "$PROJECT" != "null" ]] || { log "missing project_id"; cat "$TMP/proj.json"; exit 1; }

PAYLOAD=$(jq -n --arg pid "$PROJECT" --arg rid "$RID" '{
  project_id: $pid, request_id: $rid, page_count: 1, package: "free",
  design_mode: "from_scratch", language: "ms",
  business: { name: "Kafe Loveyou", category: "food", description: "Staging W1 happy path probe." }
}')

log "design-generations project=$PROJECT request_id=$RID (max ${CURL_MAX}s)"
START=$(date +%s)
dg_http=$(curl -sS -o "$TMP/dg.json" -w '%{http_code}' -X POST "$BASE/api/ai/design-generations" \
  --max-time "$CURL_MAX" \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -H 'User-Agent: vividworks-staging-w1-happy/1.0' \
  -d "$PAYLOAD")
END=$(date +%s)
WALL=$((END - START))

class=$(jq -r '.delivery_classification // empty' "$TMP/dg.json")
gen_status=$(jq -r '.generation.status // .status // empty' "$TMP/dg.json")
applied=$(jq -r '.applied // false' "$TMP/dg.json")
db_sitespec=$("$SSH" "CID=\$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); sudo docker exec \"\$CID\" php artisan tinker --execute=\"
\\\$g=Illuminate\\\\Support\\\\Facades\\\\DB::table('generations')->where('project_id','${PROJECT}')->orderByDesc('created_at')->value('sitespec');
echo \\\$g ? 'yes' : 'no';
\"" 2>/dev/null | tail -1 | tr -d '\r')

mkdir -p "$(dirname "$OUT")"
jq -n \
  --arg run "$STAMP" --arg base "$BASE" --arg email "$EMAIL" --arg project "$PROJECT" --arg rid "$RID" \
  --argjson http "$dg_http" --arg class "$class" --arg gstatus "$gen_status" \
  --arg applied "$applied" --arg db_sitespec "$db_sitespec" \
  --argjson wall "$WALL" \
  --arg body "$(jq -c '{delivery_classification,generation,applied,sitespec_present:(.sitespec!=null)}' "$TMP/dg.json")" \
  '{
    run_utc: $run, api_base: $base, request_id: $rid, project_id: $project,
    http: $http, wall_clock_seconds: $wall,
    delivery_classification: $class, generation_status: $gstatus, applied: ($applied == "true"),
    db_sitespec_present: ($db_sitespec == "yes"),
    pass: ($http == 200 and $class == "sync_completed" and $applied == "true" and $db_sitespec == "yes"),
    sample: ($body | fromjson? // {})
  }' | tee "$OUT"

if jq -e '.pass == true' "$OUT" >/dev/null; then
  log "PASS — sync_completed with sitespec (${WALL}s)"
  exit 0
fi

log "FAIL or incomplete — http=$dg_http class=$class applied=$applied db_sitespec=$db_sitespec (${WALL}s)"
exit 1