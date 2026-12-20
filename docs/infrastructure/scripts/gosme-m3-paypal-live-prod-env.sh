#!/usr/bin/env bash
# Apply PayPal Live billing env keys on production API host (values from caller env — never logged).
#
# Usage (operator/agent with secrets in environment only):
#   export PAYPAL_LIVE_CLIENT_ID=... PAYPAL_LIVE_CLIENT_SECRET=... ...
#   ./docs/infrastructure/scripts/gosme-m3-paypal-live-prod-env.sh
#
# Optional: HUB_DUMP=1 runs hub-production-db-dump-gate.sh m3-paypal-live first.
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
LARAVEL_ENV_REMOTE="${VW_PROD_LARAVEL_ENV:-/var/www/vividworks-api/.env}"

required=(
  PAYPAL_LIVE_CLIENT_ID
  PAYPAL_LIVE_CLIENT_SECRET
  PAYPAL_LIVE_WEBHOOK_ID
  PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID
  BILLING_LIVE_GROW_MONTHLY_AMOUNT
  BILLING_LIVE_GROW_MONTHLY_CURRENCY
)

missing=()
for k in "${required[@]}"; do
  if [[ -z "${!k:-}" ]]; then
    missing+=("$k")
  fi
done

if ((${#missing[@]} > 0)); then
  echo "[m3-paypal-live-prod-env] missing env: ${missing[*]}" >&2
  echo "[m3-paypal-live-prod-env] bind PAYPAL_LIVE_* in Cloud Agent secrets, start a new agent, then re-run." >&2
  exit 1
fi

if [[ "${HUB_DUMP:-0}" == "1" ]]; then
  "$VW_SITE/docs/infrastructure/scripts/hub-production-db-dump-gate.sh" m3-paypal-live
fi

FRONTEND_URL="${FRONTEND_URL:-https://app.gosme.my}"
BILLING_DEFAULT_PROVIDER="${BILLING_DEFAULT_PROVIDER:-paypal_live}"
BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION="${BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION:-2026-12-18-m3-live-v1}"
BILLING_PAYPAL_RETURN_URL="${BILLING_PAYPAL_RETURN_URL:-https://app.gosme.my/studio/langganan?paypal=return}"
BILLING_PAYPAL_CANCEL_URL="${BILLING_PAYPAL_CANCEL_URL:-https://app.gosme.my/studio/langganan?paypal=cancel}"
PAYPAL_LIVE_API_BASE="${PAYPAL_LIVE_API_BASE:-https://api-m.paypal.com}"

VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
SSH_OPTS=(-i "$VM_KEY" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new)
VM_TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

apply_remote() {
  local env_file="$1"
  ssh "${SSH_OPTS[@]}" "$VM_TARGET" \
    "ENV_FILE='$env_file'" \
    FRONTEND_URL="$FRONTEND_URL" \
    BILLING_DEFAULT_PROVIDER="$BILLING_DEFAULT_PROVIDER" \
    BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION="$BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION" \
    BILLING_PAYPAL_RETURN_URL="$BILLING_PAYPAL_RETURN_URL" \
    BILLING_PAYPAL_CANCEL_URL="$BILLING_PAYPAL_CANCEL_URL" \
    BILLING_LIVE_GROW_MONTHLY_AMOUNT="$BILLING_LIVE_GROW_MONTHLY_AMOUNT" \
    BILLING_LIVE_GROW_MONTHLY_CURRENCY="$BILLING_LIVE_GROW_MONTHLY_CURRENCY" \
    PAYPAL_LIVE_API_BASE="$PAYPAL_LIVE_API_BASE" \
    PAYPAL_LIVE_CLIENT_ID="$PAYPAL_LIVE_CLIENT_ID" \
    PAYPAL_LIVE_CLIENT_SECRET="$PAYPAL_LIVE_CLIENT_SECRET" \
    PAYPAL_LIVE_WEBHOOK_ID="$PAYPAL_LIVE_WEBHOOK_ID" \
    PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID="$PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID" \
    bash -s <<'REMOTE'
set -euo pipefail
set_kv() {
  local key="$1" val="$2"
  if grep -q "^${key}=" "$ENV_FILE" 2>/dev/null; then
    sed -i "s|^${key}=.*|${key}=${val}|" "$ENV_FILE"
  else
    printf '%s=%s\n' "$key" "$val" >> "$ENV_FILE"
  fi
}
[[ -f "$ENV_FILE" ]] || touch "$ENV_FILE"
chmod 600 "$ENV_FILE"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
cp "$ENV_FILE" "${ENV_FILE}.pre-m3-live-${STAMP}"
set_kv FRONTEND_URL "${FRONTEND_URL}"
set_kv BILLING_DEFAULT_PROVIDER "${BILLING_DEFAULT_PROVIDER}"
set_kv BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION "${BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION}"
set_kv BILLING_PAYPAL_RETURN_URL "${BILLING_PAYPAL_RETURN_URL}"
set_kv BILLING_PAYPAL_CANCEL_URL "${BILLING_PAYPAL_CANCEL_URL}"
set_kv BILLING_LIVE_GROW_MONTHLY_AMOUNT "${BILLING_LIVE_GROW_MONTHLY_AMOUNT}"
set_kv BILLING_LIVE_GROW_MONTHLY_CURRENCY "${BILLING_LIVE_GROW_MONTHLY_CURRENCY}"
set_kv PAYPAL_LIVE_API_BASE "${PAYPAL_LIVE_API_BASE}"
set_kv PAYPAL_LIVE_CLIENT_ID "${PAYPAL_LIVE_CLIENT_ID}"
set_kv PAYPAL_LIVE_CLIENT_SECRET "${PAYPAL_LIVE_CLIENT_SECRET}"
set_kv PAYPAL_LIVE_WEBHOOK_ID "${PAYPAL_LIVE_WEBHOOK_ID}"
set_kv PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID "${PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID}"
echo "[remote] patched $ENV_FILE (backup pre-m3-live-${STAMP})"
REMOTE
}

apply_remote "$LARAVEL_ENV_REMOTE"
ssh "${SSH_OPTS[@]}" "$VM_TARGET" \
  "ENV_FILE=\$HOME/vividworks-api-docker/.env" \
  FRONTEND_URL="$FRONTEND_URL" \
  BILLING_DEFAULT_PROVIDER="$BILLING_DEFAULT_PROVIDER" \
  BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION="$BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION" \
  BILLING_PAYPAL_RETURN_URL="$BILLING_PAYPAL_RETURN_URL" \
  BILLING_PAYPAL_CANCEL_URL="$BILLING_PAYPAL_CANCEL_URL" \
  BILLING_LIVE_GROW_MONTHLY_AMOUNT="$BILLING_LIVE_GROW_MONTHLY_AMOUNT" \
  BILLING_LIVE_GROW_MONTHLY_CURRENCY="$BILLING_LIVE_GROW_MONTHLY_CURRENCY" \
  PAYPAL_LIVE_API_BASE="$PAYPAL_LIVE_API_BASE" \
  PAYPAL_LIVE_CLIENT_ID="$PAYPAL_LIVE_CLIENT_ID" \
  PAYPAL_LIVE_CLIENT_SECRET="$PAYPAL_LIVE_CLIENT_SECRET" \
  PAYPAL_LIVE_WEBHOOK_ID="$PAYPAL_LIVE_WEBHOOK_ID" \
  PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID="$PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID" \
  bash -s <<'REMOTE'
set -euo pipefail
[[ -f "$ENV_FILE" ]] || exit 0
set_kv() {
  local key="$1" val="$2"
  if grep -q "^${key}=" "$ENV_FILE"; then
    sed -i "s|^${key}=.*|${key}=${val}|" "$ENV_FILE"
  else
    printf '%s=%s\n' "$key" "$val" >> "$ENV_FILE"
  fi
}
chmod 600 "$ENV_FILE"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
cp "$ENV_FILE" "${ENV_FILE}.pre-m3-live-${STAMP}"
set_kv FRONTEND_URL "${FRONTEND_URL}"
set_kv BILLING_DEFAULT_PROVIDER "${BILLING_DEFAULT_PROVIDER}"
set_kv BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION "${BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION}"
set_kv BILLING_PAYPAL_RETURN_URL "${BILLING_PAYPAL_RETURN_URL}"
set_kv BILLING_PAYPAL_CANCEL_URL "${BILLING_PAYPAL_CANCEL_URL}"
set_kv BILLING_LIVE_GROW_MONTHLY_AMOUNT "${BILLING_LIVE_GROW_MONTHLY_AMOUNT}"
set_kv BILLING_LIVE_GROW_MONTHLY_CURRENCY "${BILLING_LIVE_GROW_MONTHLY_CURRENCY}"
set_kv PAYPAL_LIVE_API_BASE "${PAYPAL_LIVE_API_BASE}"
set_kv PAYPAL_LIVE_CLIENT_ID "${PAYPAL_LIVE_CLIENT_ID}"
set_kv PAYPAL_LIVE_CLIENT_SECRET "${PAYPAL_LIVE_CLIENT_SECRET}"
set_kv PAYPAL_LIVE_WEBHOOK_ID "${PAYPAL_LIVE_WEBHOOK_ID}"
set_kv PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID "${PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID}"
echo "[remote] patched $ENV_FILE"
REMOTE

ssh "${SSH_OPTS[@]}" "$VM_TARGET" bash -s <<'REMOTE'
set -euo pipefail
if [[ -d "$HOME/vividworks-api-docker" ]]; then
  export VIVIDWORKS_LARAVEL_IMAGE=$(docker inspect vividworks-laravel-production --format '{{.Config.Image}}' 2>/dev/null || true)
  if [[ -n "$VIVIDWORKS_LARAVEL_IMAGE" ]]; then
    cd "$HOME/vividworks-api-docker"
    cp "$HOME/vividworks-api-docker/.env" "$HOME/vividworks-api-docker/.env" 2>/dev/null || true
    docker compose up -d
  fi
fi
docker exec vividworks-laravel-production php artisan tinker --execute='echo "billing_provider=".config("billing.default_provider")."\n";' 2>&1 | grep billing_provider || true
REMOTE

echo "[m3-paypal-live-prod-env] done — confirm PayPal Live webhook URL POST https://api.vividworks.my/api/webhooks/paypal/live"