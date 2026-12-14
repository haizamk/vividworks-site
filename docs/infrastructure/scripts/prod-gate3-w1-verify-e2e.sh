#!/usr/bin/env bash
# One controlled production W1 invoke (Gate 3 / GATE2-EXEC-1 evidence). Mode A verification.
# Target: https://api.vividworks.my only.
#
# Usage:
#   PROD_GATE3_EMAIL=... PROD_GATE3_PASSWORD=... ./prod-gate3-w1-verify-e2e.sh
# Or fresh user (uses Resend verify skip via vm100 tinker if PROD_GATE3_SKIP_VM100_VERIFY=1 after manual verify)
set -euo pipefail

BASE="${BASE:-https://api.vividworks.my}"
STAMP="${STAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
EMAIL="${PROD_GATE3_EMAIL:-gate3-${STAMP}@test.vividworks.invalid}"
PASS="${PROD_GATE3_PASSWORD:-ProdGate3-Test-Password-1!}"
RID="prod-gate3-${STAMP}"
OUT="${OUT:-/opt/cursor/artifacts/prod-gate3-w1-${STAMP}.json}"
CURL_MAX="${CURL_MAX:-400}"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT

log() { echo "[prod-gate3-w1] $*" >&2; }

api() {
  local method="$1" path="$2" out="$3"
  shift 3
  curl -sS -o "$out" -w '%{http_code}' -X "$method" "$BASE$path" \
    -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -H 'User-Agent: vividworks-prod-gate3-w1/1.0' "$@"
}

verify_email_vm100() {
  local email_lc="$1"
  SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
  ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
CID=\$(docker ps -q -f name=vividworks-laravel-production | head -1)
docker exec "\$CID" php artisan tinker --execute="Illuminate\\\\Support\\\\Facades\\\\DB::table('users')->where('email', '${email_lc}')->update(['email_verified_at' => now()]);"
REMOTE
}

TMP=$(mktemp -d)
trap 'rm -rf "$TMP" "$VM_KEY"' EXIT
EMAIL_LC=$(printf '%s' "$EMAIL" | tr '[:upper:]' '[:lower:]')

if [[ -z "${PROD_GATE3_EMAIL:-}" ]]; then
  reg_http=$(api POST /api/register "$TMP/reg.json" -d "$(jq -n --arg e "$EMAIL" --arg p "$PASS" '{name:"Gate3",email:$e,password:$p,password_confirmation:$p}')")
  [[ "$reg_http" == "201" || "$reg_http" == "200" ]] || { log "register failed http=$reg_http"; cat "$TMP/reg.json"; exit 1; }
  verify_email_vm100 "$EMAIL_LC"
fi

login_http=$(api POST /api/login "$TMP/login.json" -d "$(jq -n --arg e "$EMAIL_LC" --arg p "$PASS" '{email:$e,password:$p,device_name:"prod-gate3-verify"}')")
[[ "$login_http" == "200" ]] || { log "login failed http=$login_http"; cat "$TMP/login.json"; exit 1; }
TOKEN=$(jq -r '.token' "$TMP/login.json")

onb_http=$(api POST /api/onboarding "$TMP/onb.json" -H "Authorization: Bearer $TOKEN" -d '{}')
[[ "$onb_http" == "201" || "$onb_http" == "200" ]] || { log "onboarding failed http=$onb_http"; cat "$TMP/onb.json"; exit 1; }

proj_http=$(api POST /api/projects "$TMP/proj.json" -H "Authorization: Bearer $TOKEN" \
  -d "$(jq -n --arg n "Gate3 W1 ${STAMP}" '{display_name:$n,selected_template_id:"minimal-clean"}')")
[[ "$proj_http" == "201" ]] || { log "project failed http=$proj_http"; cat "$TMP/proj.json"; exit 1; }
PROJECT=$(jq -r .project_id "$TMP/proj.json")

PAYLOAD=$(jq -n --arg pid "$PROJECT" --arg rid "$RID" '{
  project_id: $pid, request_id: $rid, page_count: 1, package: "free",
  design_mode: "from_scratch", language: "ms",
  business: { name: "Gate3 verify", category: "food", description: "Production W1 Mode A probe." }
}')

log "POST design-generations project=$PROJECT rid=$RID"
START=$(date +%s)
dg_http=$(curl -sS -o "$TMP/dg.json" -w '%{http_code}' -X POST "$BASE/api/ai/design-generations" \
  --max-time "$CURL_MAX" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d "$PAYLOAD")
END=$(date +%s)
WALL=$((END - START))

class=$(jq -r '.delivery_classification // empty' "$TMP/dg.json")
applied=$(jq -r '.applied // false' "$TMP/dg.json")

SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
db_sitespec=$(ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
CID=\$(docker ps -q -f name=vividworks-laravel-production | head -1)
docker exec "\$CID" php artisan tinker --execute="
\\\$g=Illuminate\\\\Support\\\\Facades\\\\DB::table('generations')->where('project_id','${PROJECT}')->orderByDesc('created_at')->value('sitespec');
echo \\\$g ? 'yes' : 'no';
" | tail -1
REMOTE
)

jq -n \
  --arg run "$STAMP" --arg project "$PROJECT" --arg rid "$RID" --arg email "$EMAIL_LC" \
  --argjson http "$dg_http" --arg class "$class" --arg applied "$applied" --arg db "$db_sitespec" \
  --argjson wall "$WALL" \
  '{run_utc:$run,request_id:$rid,project_id:$project,email:$email,http:$http,wall_seconds:$wall,
    delivery_classification:$class,applied:($applied=="true"),db_sitespec:($db=="yes"),
    pass:($http==200 and $class=="sync_completed" and $applied=="true" and $db=="yes")}' | tee "$OUT"

jq -e '.pass == true' "$OUT" >/dev/null && log "PASS" && exit 0
log "FAIL"
exit 1