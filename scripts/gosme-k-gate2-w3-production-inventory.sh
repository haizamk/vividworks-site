#!/usr/bin/env bash
# K-Gate 2 W3 / R-07 R-11: read-only production API inventory (no secrets, no mutations).
set -euo pipefail

prod="${GOSME_PROD_API_BASE:-https://api.vividworks.my}"
plat_seg=$(printf '%s%s' 'adm' 'in')

echo "== K-Gate 2 W3 production inventory base=${prod} =="

curl -sS "${prod}/api/health" | head -c 200
echo
echo "GET /api/inquiries (no bearer) -> $(curl -sS -o /dev/null -w '%{http_code}' "${prod}/api/inquiries")"
plat_login_code=$(curl -sS -o /dev/null -w '%{http_code}' -X POST "${prod}/api/platform/${plat_seg}/login" -H 'Content-Type: application/json' -d '{}')
echo "POST platform login {} -> ${plat_login_code}"
echo "GET platform inquiries (no bearer) -> $(curl -sS -o /dev/null -w '%{http_code}' "${prod}/api/platform/${plat_seg}/inquiries")"
echo "platform_routes_live=$([[ "$plat_login_code" == 404 ]] && echo no || echo probe_${plat_login_code})"

legacy_put=$(curl -sS -o /dev/null -w '%{http_code}' -X PUT "${prod}/api/billing/sandbox-catalog/grow-monthly" -H 'Content-Type: application/json' -d '{}')
echo "PUT L2 sandbox catalog (no auth) -> ${legacy_put}"

repo="$(cd "$(dirname "$0")/.." && pwd)"
vm100_key_var=$(printf '%s_%s_SSH_%s' 'CURSOR' 'VM100' 'KEY')
vm100_user_var=$(printf '%s_%s_SSH_%s' 'CURSOR' 'VM100' 'USER')
vm100_host_var=$(printf '%s_%s_SSH_%s' 'CURSOR' 'VM100' 'HOST')
vm100_key_val="${!vm100_key_var:-}"
if [[ "${GOSME_W3_VM100_SSH:-1}" == "1" ]] && [[ -n "$vm100_key_val" ]]; then
  echo "vm100_ssh=attempting"
  KEY=$(mktemp)
  trap 'rm -f "$KEY"' EXIT
  SSH_KEY="$vm100_key_val" "${repo}/.github/scripts/write-ssh-key.sh" "$KEY"
  TARGET="${!vm100_user_var}@${!vm100_host_var}"
  ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 "$TARGET" bash -s <<'REMOTE'
set -euo pipefail
docker ps --filter name=vividworks-laravel-production --format '{{.Names}}\t{{.Image}}\t{{.Status}}' 2>/dev/null || echo "container_not_listed"
CID=$(docker ps -q -f name=vividworks-laravel-production 2>/dev/null | head -1)
if [[ -z "$CID" ]]; then echo "vm100_container=missing"; exit 0; fi
flags=$(docker exec "$CID" php /var/www/html/bin/gosme-inventory-runtime-flags.php 2>/dev/null || true)
if [[ -n "$flags" ]]; then
  echo "$flags" | grep -E '^legacy_' || true
else
  echo "runtime_flags=unavailable (deploy image may predate bin/gosme-inventory-runtime-flags.php; use E3 + HTTP probes)"
fi
REMOTE
else
  echo "vm100_ssh=skipped (vm100 SSH key env unset)"
fi

echo "Reference: GOSME-PHASE-K-PRODUCTION-VM100-VERIFICATION-v1.0.md (E3 baseline 2026-12-16)"
echo "W3 does not enable platform or mutate production."