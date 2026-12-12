#!/usr/bin/env bash
# Install portable Node + SiteSpec renderer CLI under the deploy user home on vm100
# (production API is not the Dockerfile.laravel image; publish needs node + dist/cli.js).
#
# Run ON vm100 as the deploy user (same account as /var/www/vividworks-api):
#   bash install-vm100-sitespec-renderer.sh
#
# Requires: curl, tar, write access to $HOME and /var/www/vividworks-api/.env
set -euo pipefail

NODE_VER="${NODE_VER:-22.12.0}"
HOME_OPT="${HOME}/opt"
NODE_DIR="${HOME_OPT}/node-v${NODE_VER}-linux-x64"
RENDERER_DIR="${HOME}/packages/sitespec-renderer"
LARAVEL_APP="${LARAVEL_APP:-/var/www/vividworks-api}"
ARCHIVE="${1:-}"

log() { echo "[vm100-sitespec-renderer] $*"; }

if [[ ! -d "$LARAVEL_APP" || ! -f "$LARAVEL_APP/artisan" ]]; then
  log "LARAVEL_APP must point at Laravel tree (artisan missing)"
  exit 1
fi

if [[ ! -x "$NODE_DIR/bin/node" ]]; then
  mkdir -p "$HOME_OPT"
  log "install node v${NODE_VER}"
  curl -fsSL "https://nodejs.org/dist/v${NODE_VER}/node-v${NODE_VER}-linux-x64.tar.gz" \
    | tar -xz -C "$HOME_OPT"
fi
export PATH="${NODE_DIR}/bin:$PATH"
node --version

mkdir -p "$RENDERER_DIR"
if [[ -n "$ARCHIVE" && -f "$ARCHIVE" ]]; then
  log "extract renderer from $ARCHIVE"
  tar -xzf "$ARCHIVE" -C "$RENDERER_DIR"
elif [[ ! -f "${RENDERER_DIR}/dist/cli.js" ]]; then
  log "missing ${RENDERER_DIR}/dist/cli.js — build on a workstation:"
  log "  cd packages/sitespec-renderer && npm ci && npm run build"
  log "  tar -czf sitespec-renderer-dist.tar.gz -C packages/sitespec-renderer dist"
  log "  scp sitespec-renderer-dist.tar.gz vm100:~/ && $0 ~/sitespec-renderer-dist.tar.gz"
  exit 1
fi

node "${RENDERER_DIR}/dist/cli.js" 2>&1 | head -1 || true

NODE_BIN="${NODE_DIR}/bin/node"
CLI_PATH="${RENDERER_DIR}/dist/cli.js"

python3 - "$NODE_BIN" "$CLI_PATH" "$LARAVEL_APP/.env" <<'PY'
import sys
from pathlib import Path
node, cli, env_path = sys.argv[1], sys.argv[2], Path(sys.argv[3])
updates = {
    "SITE_SPEC_RENDERER_NODE": node,
    "SITE_SPEC_RENDERER_CLI": cli,
}
lines = env_path.read_text().splitlines() if env_path.is_file() else []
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
env_path.write_text("\n".join(out) + "\n")
print("updated", ", ".join(sorted(updates)))
PY

cd "$LARAVEL_APP"
php artisan config:clear
log "done — verify: php artisan tinker --execute=\"echo config('sitespec-renderer.cli_path');\""