#!/usr/bin/env bash
# Validates Traefik routing host for marketing production deploy (workflow + local).
set -euo pipefail

CANDIDATE_HOST="marketing-prod-candidate.51-79-159-241.sslip.io"

validate_marketing_prod_routing() {
  local host="$1"
  local go_live="${2:-}"

  if [[ "$host" == *$'\n'* ]] || [[ "$host" == *$'\r'* ]]; then
    echo "rejected: unsafe-newline"
    return 1
  fi
  if [[ "$host" == *';'* ]] || [[ "$host" == *'$'* ]] || [[ "$host" == *'`'* ]] \
    || [[ "$host" == *'|'* ]] || [[ "$host" == *'&'* ]] || [[ "$host" == *'<'* ]] || [[ "$host" == *'>'* ]]; then
    echo "rejected: shell-metachar"
    return 1
  fi

  host="${host%.}"
  host="$(printf '%s' "$host" | tr '[:upper:]' '[:lower:]')"

  case "$host" in
    "$CANDIDATE_HOST")
      echo "accepted: candidate"
      return 0
      ;;
    vividworks.my | www.vividworks.my)
      if [[ "$go_live" != "approved-by-owner" ]]; then
        echo "rejected: public-host-without-approval"
        return 1
      fi
      echo "accepted: public"
      return 0
      ;;
    *)
      echo "rejected: unknown-host"
      return 1
      ;;
  esac
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  validate_marketing_prod_routing "${1:?routing host required}" "${2:-}"
fi