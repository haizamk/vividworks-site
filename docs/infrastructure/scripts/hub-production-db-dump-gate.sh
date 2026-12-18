#!/usr/bin/env bash
# Logical dump of vividworks_production_db on Central PG hub (pre-migrate / pre-publish gate).
#
# Usage:
#   ./docs/infrastructure/scripts/hub-production-db-dump-gate.sh [reason-tag]
#   reason-tag defaults to "manual" → filename vividworks_production_db_pre-manual-<UTC>.dump
#
# Requires: CURSOR_CENTRAL_PG_SSH_* (see CENTRAL-POSTGRESQL-POST-4M-OPS doc).
set -euo pipefail

REASON="${1:-manual}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DB="vividworks_production_db"
BASENAME="${DB}_pre-${REASON}-${STAMP}.dump"
VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
KEY="$(mktemp)"
trap 'rm -f "$KEY"' EXIT

SSH_KEY="${CURSOR_CENTRAL_PG_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$KEY"
TARGET="${CURSOR_CENTRAL_PG_SSH_USER:?}@${CURSOR_CENTRAL_PG_SSH_HOST:?}"

echo "[hub-dump] ${BASENAME}"
ssh -i "$KEY" -o BatchMode=yes -o StrictHostKeyChecking=accept-new "$TARGET" bash -s <<REMOTE
set -euo pipefail
TMP="/tmp/${BASENAME}"
DEST="/var/backups/vividworks/${BASENAME}"
sudo -u postgres pg_dump -Fc --no-owner --no-acl -f "\$TMP" ${DB}
sudo mkdir -p /var/backups/vividworks
sudo mv "\$TMP" "\$DEST"
sudo chmod 600 "\$DEST"
sudo sha256sum "\$DEST"
ls -la "\$DEST"
REMOTE
echo "[hub-dump] done"