#!/usr/bin/env bash
# Write OVH S3 credentials to the hub from Cursor-injected env vars (never log values).
set -euo pipefail
: "${CURSOR_CENTRAL_PG_SSH_KEY:?}"
: "${CURSOR_CENTRAL_PG_SSH_HOST:?}"
: "${CURSOR_CENTRAL_PG_SSH_USER:?}"
: "${OVH_S3_ENDPOINT:?}"
: "${OVH_S3_BUCKET:?}"
: "${OVH_S3_ACCESS_KEY:?}"
: "${OVH_S3_SECRET_KEY:?}"

OVH_S3_REGION="${OVH_S3_REGION:-gra}"
KEY=$(mktemp)
trap 'rm -f "$KEY"' EXIT
SSH_KEY="$CURSOR_CENTRAL_PG_SSH_KEY" bash "$(dirname "$0")/../../../.github/scripts/write-ssh-key.sh" "$KEY"

REMOTE_BODY=$(mktemp)
trap 'rm -f "$KEY" "$REMOTE_BODY"' EXIT
umask 077
cat > "$REMOTE_BODY" <<EOF
OVH_S3_ENDPOINT=${OVH_S3_ENDPOINT}
OVH_S3_REGION=${OVH_S3_REGION}
OVH_S3_BUCKET=${OVH_S3_BUCKET}
OVH_S3_ACCESS_KEY=${OVH_S3_ACCESS_KEY}
OVH_S3_SECRET_KEY=${OVH_S3_SECRET_KEY}
EOF

ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR \
  "${CURSOR_CENTRAL_PG_SSH_USER}@${CURSOR_CENTRAL_PG_SSH_HOST}" \
  'sudo install -d -m 700 /etc/central-pg-backup && sudo tee /etc/central-pg-backup/ovh-s3.env >/dev/null && sudo chmod 600 /etc/central-pg-backup/ovh-s3.env' \
  < "$REMOTE_BODY"
echo "ovh-s3.env installed on hub (chmod 600)."