#!/usr/bin/env bash
# B3 G-ALERT: synthetic publish E2E on vm100; POST ops webhook on failure.
# Uses PROD_API_ALERT_WEBHOOK_URL from gosme-health-alert.env (same as API health watch).
set -euo pipefail

H="$(cd "$(dirname "$0")" && pwd)"
HOME_BIN="${GOSME_VM100_BIN_DIR:-$HOME/bin}"
if [[ -x "${HOME_BIN}/prod-gosme-publish-smoke-vm100.sh" ]]; then
  SMOKE="${HOME_BIN}/prod-gosme-publish-smoke-vm100.sh"
elif [[ -x "${H}/prod-gosme-publish-smoke-vm100.sh" ]]; then
  SMOKE="${H}/prod-gosme-publish-smoke-vm100.sh"
else
  echo "b3_smoke_fail missing prod-gosme-publish-smoke-vm100.sh" >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
[ -f "${HOME_BIN}/gosme-health-alert.env" ] && . "${HOME_BIN}/gosme-health-alert.env"
set +a

export GOSME_SMOKE_SLUG="${GOSME_SMOKE_SLUG:-gosme-b3-smoke-$(date -u +%Y%m%d)}"

alert() {
  local msg="$1"
  if [[ -n "${PROD_API_ALERT_WEBHOOK_URL:-}" ]]; then
    curl -fsS --max-time 10 -X POST \
      -H 'Content-Type: application/json' \
      -d "$(python3 -c "import json,sys; print(json.dumps({'text': sys.argv[1]}))" "$msg")" \
      "$PROD_API_ALERT_WEBHOOK_URL" >/dev/null 2>&1 || true
  fi
}

if ! OUT="$("$SMOKE" 2>&1)"; then
  alert "GOSME B3 publish-path smoke FAILED slug=${GOSME_SMOKE_SLUG} output_tail=${OUT: -500}"
  echo "$OUT"
  exit 1
fi
echo "$OUT"
echo "b3_publish_smoke_ok"