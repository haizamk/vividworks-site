#!/usr/bin/env bash
# Run one or more commands under sudo on the production API host (interactive password).
#
#   ./docs/infrastructure/scripts/prod-api-sudo.sh -- nginx -t
#   ./docs/infrastructure/scripts/prod-api-sudo.sh -- systemctl reload php8.4-fpm
#
# Without arguments, runs Phase B sudo host prep (Docker + nginx backup).
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
WRAPPER="${VW_SITE}/docs/infrastructure/scripts/ssh-prod-api-phase-b-sudo.sh"

if [[ $# -eq 0 ]]; then
  exec "$WRAPPER"
fi

if [[ "${1:-}" != "--" ]]; then
  echo "usage: $0 [-- command args...]" >&2
  exit 2
fi
shift
exec "$WRAPPER" -- sudo "$@"