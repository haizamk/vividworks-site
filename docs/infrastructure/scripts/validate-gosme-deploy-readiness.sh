#!/usr/bin/env bash
# Read-only checks: production API Docker deploy path + nginx rollback artifacts.
# Exit 0 when all required artifacts respond OK; non-zero lists gaps (no mutations).
#
# Usage (from repo):
#   ./docs/infrastructure/scripts/validate-gosme-deploy-readiness.sh
#
# Optional env (same as deploy script): CURSOR_VM100_SSH_*
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT

if [[ -z "${CURSOR_VM100_SSH_KEY:-}" || -z "${CURSOR_VM100_SSH_USER:-}" || -z "${CURSOR_VM100_SSH_HOST:-}" ]]; then
  echo "[validate-gosme-deploy] SKIP vm100 SSH — set CURSOR_VM100_SSH_* for host checks" >&2
else
  SSH_KEY="${CURSOR_VM100_SSH_KEY}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
  ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<'REMOTE'
set -uo pipefail
ok=0
fail=0
check() { if "$@"; then echo "OK  $*"; ok=$((ok+1)); else echo "FAIL $*"; fail=$((fail+1)); fi; }

check test -d "$HOME/vividworks-api-docker"
check test -f "$HOME/vividworks-api-docker/docker-compose.yml"
check test -f "$HOME/vividworks-api-docker/.env"
check docker ps --filter name=vividworks-laravel-production --format '{{.Names}}' | grep -q vividworks-laravel-production
check curl -fsS --max-time 10 http://127.0.0.1:18080/api/health | grep -q '"ok":true'
if ls /etc/nginx/sites-available/vividworks-api.pre-proxy-* 1>/dev/null 2>&1; then
  echo "OK  nginx pre-proxy backup present"
  ok=$((ok+1))
else
  echo "FAIL nginx pre-proxy backup missing"
  fail=$((fail+1))
fi
if ls /etc/nginx/sites-available/vividworks-api.pre-docker-api-* 1>/dev/null 2>&1; then
  echo "OK  nginx pre-docker backup present"
  ok=$((ok+1))
else
  echo "FAIL nginx pre-docker backup missing"
  fail=$((fail+1))
fi
grep -q 'proxy_pass http://127.0.0.1:18080' /etc/nginx/sites-available/vividworks-api && check true || check false

echo "host_checks ok=${ok} fail=${fail}"
exit "$fail"
REMOTE
fi

echo "[validate-gosme-deploy] public health"
curl -fsS --max-time 15 https://api.vividworks.my/api/health | grep -q '"ok":true'
curl -fsS --max-time 15 https://api-staging.vividworks.my/api/health | grep -q '"ok":true'
echo "[validate-gosme-deploy] all checks passed"