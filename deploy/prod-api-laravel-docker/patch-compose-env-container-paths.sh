#!/usr/bin/env bash
# After copying host Laravel .env into compose dir, align SiteSpec paths with Dockerfile.laravel layout.
set -euo pipefail

ENV_FILE="${1:?path to compose .env}"

python3 - "$ENV_FILE" <<'PY'
import sys
from pathlib import Path

path = Path(sys.argv[1])
updates = {
    "SITE_SPEC_RENDERER_NODE": "/usr/local/bin/node",
    "SITE_SPEC_RENDERER_CLI": "/opt/sitespec-renderer/dist/cli.js",
}
lines = path.read_text().splitlines()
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
path.write_text("\n".join(out) + "\n")
print("patched", path)
PY