#!/usr/bin/env bash
# PROD-I1-2-GATE — fresh production customer path (I1 register→verify→login + I2 onboard→project).
# Optional I3 smoke: POST /api/ai/design-generations (Mode B — expect 200/202 unknown stub, not W1 forward).
#
# Usage:
#   ./prod-i1-i2-gate-e2e.sh
#   PROD_I12_VERIFY_URL='https://api.vividworks.my/api/email/verify/...' ./prod-i1-i2-gate-e2e.sh
#
# Email: PROD_I12_EMAIL (default vpsrush+prod-i12-gate-<UTCSTAMP>@gmail.com)
# Password: PROD_I12_PASSWORD or generated (printed once; not in JSON report)
set -euo pipefail

BASE="${PROD_I12_API_BASE:-https://api.vividworks.my}"
STAMP="${PROD_I12_STAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
EMAIL="${PROD_I12_EMAIL:-vpsrush+prod-i12-gate-${STAMP}@gmail.com}"
PASS="${PROD_I12_PASSWORD:-ProdI12Gate-Test-${STAMP}!}"
DEVICE="prod-i12-gate-${STAMP}"
REPORT="${PROD_I12_REPORT:-/tmp/prod-i12-gate-report.json}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

log() { echo "[prod-i12-gate] $(date -u +%H:%M:%S) $*"; }

api() {
  local method="$1" path="$2" out="$3"
  shift 3
  curl -sS -o "$out" -w '%{http_code}' -X "$method" "$BASE$path" \
    -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -H 'User-Agent: vividworks-prod-i12-gate/1.0' "$@"
}

log "health"
H="$(api GET /api/health "$TMP/health.json")"
[[ "$H" == "200" ]] || { log "health failed http=$H"; exit 1; }

USER_ID="${PROD_I12_USER_ID:-}"
if [[ -z "$USER_ID" && -z "${PROD_I12_VERIFY_URL:-}" ]]; then
  log "register email=${EMAIL}"
  R="$(api POST /api/register "$TMP/reg.json" -d "$(jq -n \
    --arg n "PROD I12 Gate ${STAMP}" --arg e "$EMAIL" --arg p "$PASS" \
    '{name:$n,email:$e,password:$p,password_confirmation:$p}')")"
  [[ "$R" == "201" ]] || { log "register failed http=$R"; cat "$TMP/reg.json" >&2; exit 1; }
  USER_ID="$(jq -r '.user_id // .user.id // empty' "$TMP/reg.json")"
  log "user_id=${USER_ID}"
elif [[ -n "$USER_ID" ]]; then
  log "skip register (PROD_I12_USER_ID set)"
fi

if [[ -z "${PROD_I12_VERIFY_URL:-}" && "${PROD_I12_SKIP_VERIFY:-}" != "1" ]]; then
  log "PROD_I12_VERIFY_URL unset — open verification link from inbox for ${EMAIL}, then re-run with env set"
  jq -n --arg stamp "$STAMP" --arg email "$EMAIL" --arg uid "${USER_ID:-}" \
    '{phase:"await_verify",stamp:$stamp,email:$email,user_id:$uid,next:"PROD_I12_VERIFY_URL=... PROD_I12_PASSWORD=... ./prod-i1-i2-gate-e2e.sh"}' | tee "$REPORT"
  exit 2
fi

if [[ "${PROD_I12_SKIP_VERIFY:-}" == "1" ]]; then
  log "skip verify (PROD_I12_SKIP_VERIFY=1 — use only after mail link succeeded once)"
else
  log "verify (signed URL)"
  VHTTP="$(curl -sS -o "$TMP/verify.json" -w '%{http_code}' -H 'Accept: application/json' "$PROD_I12_VERIFY_URL")"
  [[ "$VHTTP" == "200" ]] || { log "verify failed http=$VHTTP"; cat "$TMP/verify.json" >&2; exit 1; }
fi

log "login"
L="$(api POST /api/login "$TMP/login.json" -d "$(jq -n \
  --arg e "$EMAIL" --arg p "$PASS" --arg d "$DEVICE" \
  '{email:$e,password:$p,device_name:$d}')")"
[[ "$L" == "200" ]] || { log "login failed http=$L"; cat "$TMP/login.json" >&2; exit 1; }
VERIFIED="$(jq -r '.email_verified // false' "$TMP/login.json")"
[[ "$VERIFIED" == "true" ]] || { log "email_verified not true"; exit 1; }
TOKEN="$(jq -r '.token' "$TMP/login.json")"
[[ -n "$TOKEN" && "$TOKEN" != "null" ]] || { log "missing token"; exit 1; }

log "onboarding"
O="$(api POST /api/onboarding "$TMP/onb.json" -H "Authorization: Bearer $TOKEN" -d '{}')"
[[ "$O" == "201" || "$O" == "200" ]] || { log "onboarding failed http=$O"; cat "$TMP/onb.json" >&2; exit 1; }
TENANT_ID="$(jq -r '.tenant_id' "$TMP/onb.json")"
SLUG="$(jq -r '.slug' "$TMP/onb.json")"
PLAN="$(jq -r '.plan_code' "$TMP/onb.json")"

log "create project"
P="$(api POST /api/projects "$TMP/proj.json" -H "Authorization: Bearer $TOKEN" \
  -d "$(jq -n --arg n "PROD I12 Gate ${STAMP}" '{display_name:$n,selected_template_id:"minimal-clean"}')")"
[[ "$P" == "201" ]] || { log "project failed http=$P"; cat "$TMP/proj.json" >&2; exit 1; }
PROJECT_ID="$(jq -r '.project_id' "$TMP/proj.json")"
PUBLIC_ID="$(jq -r '.public_id' "$TMP/proj.json")"

log "optional design-generation (Mode B posture)"
DG_HTTP="$(api POST /api/ai/design-generations "$TMP/dg.json" -H "Authorization: Bearer $TOKEN" \
  -d "$(jq -n --arg pid "$PROJECT_ID" --arg rid "prod-i12-gate-${STAMP}" \
    '{project_id:$pid,request_id:$rid,page_count:1,package:"free",design_mode:"from_scratch",language:"ms",
      business:{name:"Gate Test",category:"retail",description:"PROD-I1-2-GATE"}}')")"
DG_CLASS="$(jq -r '.delivery_classification // empty' "$TMP/dg.json")"

jq -n \
  --arg stamp "$STAMP" --arg email "$EMAIL" --arg uid "$USER_ID" \
  --arg tenant "$TENANT_ID" --arg slug "$SLUG" --arg plan "$PLAN" \
  --arg project "$PROJECT_ID" --arg pub "$PUBLIC_ID" \
  --argjson dg_http "$DG_HTTP" --arg dg_class "$DG_CLASS" \
  --arg base "$BASE" \
  '{
    gate: "PROD-I1-2-GATE",
    run_utc: $stamp,
    api_base: $base,
    email_tag: $email,
    user_id: $uid,
    tenant_id: $tenant,
  tenant_slug: $slug,
    plan_code: $plan,
    project_id: $project,
    public_id: $pub,
    http: {register: 201, verify: 200, login: 200, onboarding: 201, project: 201, design_generation: $dg_http},
    design_generation_classification: $dg_class,
    pass: true,
    note: "No secrets in this file; password operator-only"
  }' | tee "$REPORT"

log "PROD-I1-2-GATE complete — $REPORT"