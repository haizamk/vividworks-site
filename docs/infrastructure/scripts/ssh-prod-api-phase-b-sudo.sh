#!/usr/bin/env bash
# Open an interactive SSH session on the production API host and run Phase B sudo prep.
# Prompts for your sudo password ON THE REMOTE HOST (needs ssh -t).
#
# Requires in environment (Cursor Agent / operator shell):
#   CURSOR_VM100_SSH_KEY, CURSOR_VM100_SSH_USER, CURSOR_VM100_SSH_HOST
#
# Usage:
#   ./docs/infrastructure/scripts/ssh-prod-api-phase-b-sudo.sh
#   ./docs/infrastructure/scripts/ssh-prod-api-phase-b-sudo.sh sudo nginx -t
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
PHASE_B="${VW_SITE}/deploy/prod-api-laravel-docker/phase-b-sudo-host-prep.sh"

if [[ ! -f "$PHASE_B" ]]; then
  echo "missing ${PHASE_B}" >&2
  exit 1
fi

KEY="$(mktemp)"
trap 'rm -f "$KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$KEY"

TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"
SSH_OPTS=(-t -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new)

if [[ $# -eq 0 ]]; then
  exec ssh "${SSH_OPTS[@]}" "$TARGET" "bash -s" < "$PHASE_B"
fi

exec ssh "${SSH_OPTS[@]}" "$TARGET" "$@"