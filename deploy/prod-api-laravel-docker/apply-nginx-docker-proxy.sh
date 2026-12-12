#!/usr/bin/env bash
# Apply /api/ proxy to Docker (127.0.0.1:18080). Requires sudo once.
set -euo pipefail
SITE=/etc/nginx/sites-available/vividworks-api
STAMP=$(date -u +%Y%m%dT%H%M%SZ)

if grep -q '127.0.0.1:18080' "$SITE" 2>/dev/null; then
  echo "already proxied to container"
else
  sudo cp -a "$SITE" "${SITE}.pre-proxy-${STAMP}"
  sudo python3 <<'PY'
from pathlib import Path
site = Path("/etc/nginx/sites-available/vividworks-api")
text = site.read_text()
block = """
    location ^~ /api/ {
        proxy_pass http://127.0.0.1:18080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 720s;
        proxy_connect_timeout 60s;
    }

"""
needle = "    location ~ \\.php$ {"
if needle not in text:
    raise SystemExit("php location block not found")
site.write_text(text.replace(needle, block + needle, 1))
print("patched")
PY
fi

sudo nginx -t
sudo systemctl reload nginx
curl -fsS https://api.vividworks.my/api/health
echo