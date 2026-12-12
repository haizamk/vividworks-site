#!/usr/bin/env bash
# Exit 0 when production API health is OK; non-zero for cron/alert hooks.
# Optional: PROD_API_HEALTH_URL (default https://api.vividworks.my/api/health)
set -euo pipefail

URL="${PROD_API_HEALTH_URL:-https://api.vividworks.my/api/health}"
BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

CODE="$(curl -sS -o "$BODY" -w "%{http_code}" --max-time 15 "$URL")"
if [[ "$CODE" != "200" ]]; then
  echo "health_fail http_code=${CODE} url=${URL}" >&2
  fail_msg="health_fail http_code=${CODE} url=${URL}"
  if [[ -n "${PROD_API_ALERT_WEBHOOK_URL:-}" ]]; then
    curl -fsS --max-time 10 -X POST \
      -H 'Content-Type: application/json' \
      -d "{\"text\":\"${fail_msg}\"}" \
      "$PROD_API_ALERT_WEBHOOK_URL" >/dev/null 2>&1 || true
  fi
  exit 1
fi
if ! grep -q '"ok":true' "$BODY"; then
  echo "health_fail body=${BODY}" >&2
  fail_msg="health_fail url=${URL}"
  if [[ -n "${PROD_API_ALERT_WEBHOOK_URL:-}" ]]; then
    curl -fsS --max-time 10 -X POST \
      -H 'Content-Type: application/json' \
      -d "{\"text\":\"${fail_msg}\"}" \
      "$PROD_API_ALERT_WEBHOOK_URL" >/dev/null 2>&1 || true
  fi
  exit 1
fi
echo "health_ok"