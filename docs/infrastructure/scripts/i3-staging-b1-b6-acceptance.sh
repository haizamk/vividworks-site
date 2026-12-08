#!/usr/bin/env bash
# I3 staging B1–B6 (read-only HTTP + one-off test users). Requires ssh-preview-vps for verify + callback secret.
set -euo pipefail
BASE="https://api-staging.vividworks.my"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
EMAIL_A="i3-acc-${STAMP}@test.vividworks.invalid"
EMAIL_B="i3-acc-b-${STAMP}@test.vividworks.invalid"
PASS='I3Accept-Test-Password-1!'
OUT="/opt/cursor/artifacts/i3-staging-acceptance/i3-b1-b6-results.json"
SSH="$(cd "$(dirname "$0")/../../.." && pwd)/.github/scripts/ssh-preview-vps.sh"

payload() {
  jq -n --arg pid "$1" --arg rid "$2" '{
    project_id: $pid, request_id: $rid, page_count: 1, package: "free",
    design_mode: "from_scratch", language: "ms",
    business: { name: "Kedai", category: "retail", description: "I3 acceptance." }
  }'
}

api() {
  local method="$1" path="$2" out="$3"
  shift 3
  curl -sS -o "$out" -w '%{http_code}' -X "$method" "$BASE$path" \
    -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -H 'User-Agent: vividworks-i3-acceptance/1.0' "$@"
}

verify_email() {
  local email="$1"
  "$SSH" "CID=\$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); sudo docker exec \"\$CID\" php artisan tinker --execute=\"Illuminate\\\\Support\\\\Facades\\\\DB::table('users')->where('email', '${email}')->update(['email_verified_at' => now()]);\"" >/dev/null
}

mkdir -p "$(dirname "$OUT")"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

B1=$(api POST /api/ai/design-generations "$TMP/b1.json" -d "$(payload orphan-b1 "req-b1-$STAMP")")

api POST /api/register "$TMP/reg.json" -d "$(jq -n --arg e "$EMAIL_A" --arg p "$PASS" '{name:"I3 A",email:$e,password:$p,password_confirmation:$p}')" >/dev/null
api POST /api/login "$TMP/login.json" -d "$(jq -n --arg e "$EMAIL_A" --arg p "$PASS" '{email:$e,password:$p}')" >/dev/null
TOKEN_A=$(jq -r '.token' "$TMP/login.json")
B2=$(api POST /api/ai/design-generations "$TMP/b2.json" -H "Authorization: Bearer $TOKEN_A" -d "$(payload orphan-b2 "req-b2-$STAMP")")

verify_email "$EMAIL_A"
B3=$(api POST /api/ai/design-generations "$TMP/b3.json" -H "Authorization: Bearer $TOKEN_A" -d "$(payload orphan-b3 "req-b3-$STAMP")")

api POST /api/onboarding "$TMP/onb.json" -H "Authorization: Bearer $TOKEN_A" -d '{}' >/dev/null
api POST /api/projects "$TMP/proj.json" -H "Authorization: Bearer $TOKEN_A" -d '{"display_name":"I3 own"}' >/dev/null
PROJECT_A=$(jq -r .project_id "$TMP/proj.json")

api POST /api/register "$TMP/regb.json" -d "$(jq -n --arg e "$EMAIL_B" --arg p "$PASS" '{name:"I3 B",email:$e,password:$p,password_confirmation:$p}')" >/dev/null
api POST /api/login "$TMP/loginb.json" -d "$(jq -n --arg e "$EMAIL_B" --arg p "$PASS" '{email:$e,password:$p}')" >/dev/null
TOKEN_B=$(jq -r '.token' "$TMP/loginb.json")
verify_email "$EMAIL_B"
api POST /api/onboarding "$TMP/onbb.json" -H "Authorization: Bearer $TOKEN_B" -d '{}' >/dev/null
api POST /api/projects "$TMP/projb.json" -H "Authorization: Bearer $TOKEN_B" -d '{"display_name":"I3 foreign"}' >/dev/null
PROJECT_B=$(jq -r .project_id "$TMP/projb.json")

B4=$(api POST /api/ai/design-generations "$TMP/b4.json" -H "Authorization: Bearer $TOKEN_A" -d "$(payload "$PROJECT_B" "req-b4-$STAMP")")
B5=$(api POST /api/ai/design-generations "$TMP/b5.json" -H "Authorization: Bearer $TOKEN_A" -d "$(payload "$PROJECT_A" "req-b5-$STAMP")")

B6A=$(api POST /api/ai/design-callback "$TMP/b6a.json" -d '{}')
B6B=$(api POST /api/ai/design-callback "$TMP/b6b.json" -H 'X-VividAI-Callback-Token: wrong' -d '{}')
VALID=$("$SSH" "CID=\$(sudo docker ps -q -f 'name=cuasxybecmgbxocno5unto0x-' | head -1); sudo docker exec \"\$CID\" php artisan tinker --execute=\"echo config('services.vividai.callback_token');\"" | tail -1)
B6C=$(api POST /api/ai/design-callback "$TMP/b6c.json" -H "X-VividAI-Callback-Token: $VALID" -d '{}')

jq -n \
  --arg run "$STAMP" --arg commit "0701c68" --arg deploy "uxm9uuiykoawlvcmvke38ait" \
  --argjson b1 "$B1" --argjson b2 "$B2" --argjson b3 "$B3" --argjson b4 "$B4" --argjson b5 "$B5" \
  --argjson b6a "$B6A" --argjson b6b "$B6B" --argjson b6c "$B6C" \
  --arg pa "$PROJECT_A" --arg pb "$PROJECT_B" \
  --arg b5body "$(head -c 500 "$TMP/b5.json")" \
  '{run_utc:$run,staging_commit:$commit,coolify_deployment:$deploy,project_ids:{own:$pa,foreign:$pb},
    http:{B1:$b1,B2:$b2,B3:$b3,B4:$b4,B5:$b5,B6_no_token:$b6a,B6_wrong_secret:$b6b,B6_valid_secret:$b6c},
    pass:{B1:($b1==401),B2:($b2==403),B3:($b3==403),B4:($b4==403),B5:($b5==200 or $b5==202),
          B6:($b6a==401 and $b6b==401 and ($b6c!=401))},
    sample_b5:$b5body}' | tee "$OUT"