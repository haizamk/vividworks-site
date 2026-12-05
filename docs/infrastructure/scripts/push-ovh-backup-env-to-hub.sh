#!/usr/bin/env bash
# Push OVH S3 + Restic settings to hub; generates rclone.conf (no destructive sync tools).
set -euo pipefail
: "${CURSOR_CENTRAL_PG_SSH_KEY:?}"
: "${CURSOR_CENTRAL_PG_SSH_HOST:?}"
: "${CURSOR_CENTRAL_PG_SSH_USER:?}"
: "${OVH_S3_ENDPOINT:?}"
: "${OVH_S3_BUCKET:?}"
: "${OVH_S3_ACCESS_KEY:?}"
: "${OVH_S3_SECRET_KEY:?}"
: "${RESTIC_PASSWORD:?}"

OVH_S3_REGION="${OVH_S3_REGION:-gra}"
RESTIC_REPOSITORY="${RESTIC_REPOSITORY:-s3:${OVH_S3_ENDPOINT}/${OVH_S3_BUCKET}/restic/central-pg-hub}"

KEY=$(mktemp)
trap 'rm -f "$KEY" "$BODY"' EXIT
SSH_KEY="$CURSOR_CENTRAL_PG_SSH_KEY" bash "$(dirname "$0")/../../../.github/scripts/write-ssh-key.sh" "$KEY"

BODY=$(mktemp)
umask 077
cat > "$BODY" <<EOF
OVH_S3_ENDPOINT=${OVH_S3_ENDPOINT}
OVH_S3_REGION=${OVH_S3_REGION}
OVH_S3_BUCKET=${OVH_S3_BUCKET}
OVH_S3_ACCESS_KEY=${OVH_S3_ACCESS_KEY}
OVH_S3_SECRET_KEY=${OVH_S3_SECRET_KEY}
RESTIC_REPOSITORY=${RESTIC_REPOSITORY}
RESTIC_PASSWORD=${RESTIC_PASSWORD}
RESTIC_KEEP_DAILY=14
RESTIC_KEEP_WEEKLY=8
RESTIC_KEEP_MONTHLY=12
RESTIC_KEEP_YEARLY=2
EOF

ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR \
  "${CURSOR_CENTRAL_PG_SSH_USER}@${CURSOR_CENTRAL_PG_SSH_HOST}" \
  'sudo install -d -m 700 /etc/central-pg-backup && sudo tee /etc/central-pg-backup/backup.env >/dev/null && sudo chmod 600 /etc/central-pg-backup/backup.env' \
  < "$BODY"

RCLONE_BODY=$(mktemp)
cat > "$RCLONE_BODY" <<EOF
[ovh-backup]
type = s3
provider = Other
env_auth = false
access_key_id = ${OVH_S3_ACCESS_KEY}
secret_access_key = ${OVH_S3_SECRET_KEY}
endpoint = ${OVH_S3_ENDPOINT}
acl = private
region = ${OVH_S3_REGION}
no_check_bucket = true
EOF

ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR \
  "${CURSOR_CENTRAL_PG_SSH_USER}@${CURSOR_CENTRAL_PG_SSH_HOST}" \
  'sudo tee /etc/central-pg-backup/rclone.conf >/dev/null && sudo chmod 600 /etc/central-pg-backup/rclone.conf' \
  < "$RCLONE_BODY"

echo "backup.env and rclone.conf installed on hub."