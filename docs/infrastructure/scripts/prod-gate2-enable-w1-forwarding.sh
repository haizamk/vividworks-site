#!/usr/bin/env bash
# Gate 2 (I4.28): enable production W1 forwarding on vm100 Docker API.
# Copies VIVIDAI_DESIGN_AGENT_* from Coolify staging .env (preview VPS) — values never printed.
#
# Usage: ./docs/infrastructure/scripts/prod-gate2-enable-w1-forwarding.sh
# Requires: CURSOR_VM100_SSH_*, VIVIDPREVIEW_SSH_*, staging app env at COOLIFY_STAGING_API_DIR
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
STAGING_ENV_REMOTE="${COOLIFY_STAGING_API_DIR:-/data/coolify/applications/cuasxybecmgbxocno5unto0x/.env}"
COMPOSE_ENV_REMOTE="${VW_PROD_API_COMPOSE_DIR:-\$HOME/vividworks-api-docker/.env}"
LARAVEL_ENV_REMOTE="${VW_PROD_LARAVEL_ENV:-/var/www/vividworks-api/.env}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

VM_KEY="$(mktemp)"
PREVIEW_KEY="$(mktemp)"
FRAG="$(mktemp)"
trap 'rm -f "$VM_KEY" "$PREVIEW_KEY" "$FRAG"' EXIT

log() { echo "[prod-gate2-enable] $*"; }

SSH_KEY="${VIVIDPREVIEW_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$PREVIEW_KEY"
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"

PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
PREVIEW_USER="${VIVIDPREVIEW_SSH_USER:?}"

log "fetch W1 trio from staging env (names only logged)"
ssh -i "$PREVIEW_KEY" -o BatchMode=yes "${PREVIEW_USER}@${PREVIEW_HOST}" \
  "sudo grep -E '^VIVIDAI_DESIGN_AGENT_(URL|HEADER|TOKEN|TIMEOUT)=' '${STAGING_ENV_REMOTE}'" >"$FRAG"
for key in URL HEADER TOKEN; do
  grep -q "VIVIDAI_DESIGN_AGENT_${key}=" "$FRAG" || {
    log "missing VIVIDAI_DESIGN_AGENT_${key} in staging fragment"
    exit 1
  }
done
if ! grep -q '^VIVIDAI_DESIGN_AGENT_TIMEOUT=' "$FRAG"; then
  echo 'VIVIDAI_DESIGN_AGENT_TIMEOUT=360' >>"$FRAG"
fi

log "apply on vm100 + backup compose .env"
scp -i "$VM_KEY" -o BatchMode=yes "$FRAG" "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}:/tmp/gate2-w1-fragment-${STAMP}.env"
ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
STAMP='$STAMP'
FRAG="/tmp/gate2-w1-fragment-\${STAMP}.env"
COMPOSE_ENV="${COMPOSE_ENV_REMOTE}"
LARAVEL_ENV="${LARAVEL_ENV_REMOTE}"
for ENV_FILE in "\$HOME/vividworks-api-docker/.env" "\$LARAVEL_ENV"; do
  [[ -f "\$ENV_FILE" ]] || continue
  cp "\$ENV_FILE" "\${ENV_FILE}.pre-gate2-enable-\${STAMP}"
  python3 - "\$ENV_FILE" "\$FRAG" <<'PY'
import sys
from pathlib import Path

target = Path(sys.argv[1])
fragment = Path(sys.argv[2])
updates = {}
for line in fragment.read_text().splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, _, v = line.partition("=")
        updates[k] = v
lines = target.read_text().splitlines()
seen = set()
out = []
for line in lines:
    if "=" in line and not line.lstrip().startswith("#"):
        k, _, _ = line.partition("=")
        if k in updates:
            out.append(f"{k}={updates[k]}")
            seen.add(k)
            continue
    out.append(line)
for k, v in updates.items():
    if k not in seen:
        out.append(f"{k}={v}")
target.write_text("\\n".join(out) + "\\n")
print("patched", target)
PY
done
REMOTE

log "recreate production API container"
ssh -i "$VM_KEY" -o BatchMode=yes "${CURSOR_VM100_SSH_USER}@${CURSOR_VM100_SSH_HOST}" bash -s <<'REMOTE'
set -euo pipefail
cd "$HOME/vividworks-api-docker"
IMAGE=$(docker inspect vividworks-laravel-production --format '{{.Config.Image}}' 2>/dev/null || true)
[[ -n "$IMAGE" ]] || { echo "missing running container to infer image" >&2; exit 1; }
export VIVIDWORKS_LARAVEL_IMAGE="$IMAGE"
docker compose up -d --force-recreate
sleep 6
CID=$(docker ps -q -f name=vividworks-laravel-production | head -1)
docker exec "$CID" php artisan config:clear
docker exec "$CID" php artisan tinker --execute="
echo 'forwarding='.(App\\Support\\DesignAgent\\DesignAgentInvokeConfiguration::isForwardingEnabled()?'yes':'no').PHP_EOL;
echo 'stub='.get_class(app(App\\Support\\DesignAgent\\DesignInvokeStub::class)).PHP_EOL;
foreach (['design_agent_url'=>'URL','design_agent_header'=>'HEADER','design_agent_token'=>'TOKEN'] as \$k=>\$l) {
  \$v=config('services.vividai.'.\$k)??'';
  echo \$l.'='.(\$v===''?'EMPTY':'SET').PHP_EOL;
}
"
curl -fsS http://127.0.0.1:18080/api/health
echo
REMOTE

log "done — Gate 2 forwarding should be ON; run GATE3-EXEC probe before customer traffic"