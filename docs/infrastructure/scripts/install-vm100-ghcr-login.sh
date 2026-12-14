#!/usr/bin/env bash
# Configure ghcr.io docker login on vm100 (PAT never committed).
#
# Usage:
#   GHCR_READ_USER=<github_user> GHCR_READ_TOKEN='<PAT with read:packages>' \
#     ./docs/infrastructure/scripts/install-vm100-ghcr-login.sh
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
GHCR_READ_USER="${GHCR_READ_USER:?set GHCR_READ_USER}"
GHCR_READ_TOKEN="${GHCR_READ_TOKEN:?set GHCR_READ_TOKEN}"
VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" bash -s <<REMOTE
set -euo pipefail
U='${GHCR_READ_USER}'
TOK='${GHCR_READ_TOKEN}'
printf '%s' "\$TOK" | docker login ghcr.io -u "\$U" --password-stdin >/dev/null
echo "[install-vm100-ghcr-login] ghcr.io login OK for user \${U}"
REMOTE