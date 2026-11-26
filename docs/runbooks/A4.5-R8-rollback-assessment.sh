#!/usr/bin/env bash
# VividWorks A4.5 R10 (final) — rollback ASSESSMENT only (no file changes, no rm)
# PREPARE/REVIEW artifact — execute on VM100 only with separate owner authorization.
#
# A4.5 env-creation marker contract (R10 — supersedes R9 single-line timestamp-only):
#
# R9/R1 issue: marker was written immediately after `install` (Phase 1), before
# Phase 2–4 edits, so a lone UTC timestamp did not bind to the final .env bytes.
#
# R10 creation order (env-creation runbook — owner executes on VM, not this script):
#   1. Phases 1–4 complete (.env installed, edited, permissions 640 admin:www-data).
#   2. Then write marker (binds timestamp + SHA-256 of final .env at that moment):
#        ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
#        hash="$(sudo sha256sum "$ENV_FILE" | awk '{print $1}')"
#        printf '%s\nENV_SHA256=%s\n' "$ts" "$hash" | sudo tee "$A45_MARKER" >/dev/null
#        sudo chmod 600 "$A45_MARKER"
#
# Marker path: /tmp/vividworks-a45-env-creation.marker
# On-disk layout: exactly two line records (NR==2): UTC timestamp, then ENV_SHA256=…;
#                 normal terminating newline after line 2 (tee); no third line record.
set -euo pipefail

export APP_ROOT='/var/www/vividworks-api'
export ENV_FILE="$APP_ROOT/.env"
export A45_MARKER='/tmp/vividworks-a45-env-creation.marker'

# GNU date -u +%Y-%m-%dT%H:%M:%SZ — entire line 1, no surrounding whitespace
readonly A45_MARKER_UTC_RE='^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$'
readonly A45_MARKER_HASH_RE='^ENV_SHA256=[a-f0-9]{64}$'

CANONICAL_SECRET_KEYS=(
  APP_KEY
  DB_PASSWORD
  ADMIN_TOKEN
  VIVIDAI_CALLBACK_TOKEN
  VIVIDAI_DESIGN_AGENT_TOKEN
)

is_canonical_secret() {
  local k="$1" c
  for c in "${CANONICAL_SECRET_KEYS[@]}"; do
    [[ "$k" == "$c" ]] && return 0
  done
  return 1
}

# Non-canonical credential name detection (variable names only; never print values)
is_sensitive_key_name() {
  local k="$1"
  [[ "$k" == "APP_KEY" ]] && return 0
  [[ "$k" =~ _(PASSWORD|SECRET|TOKEN|ACCESS_KEY|ACCESS_KEY_ID|API_KEY|PRIVATE_KEY|CREDENTIAL|CREDENTIALS)$ ]] && return 0
  return 1
}

rb_secret_status() {
  local key="$1"
  local env_file="$2"
  local grep_out grep_ec line line_count val

  if grep_out="$(grep -E "^${key}=" "$env_file" 2>&1)"; then
    :
  else
    grep_ec=$?
    if [[ "$grep_ec" -eq 1 ]]; then
      printf 'ERROR\n'
      return 2
    fi
    printf 'ERROR\n'
    return 2
  fi

  if [[ -z "${grep_out}" ]]; then
    printf 'ERROR\n'
    return 2
  fi

  line_count=0
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" ]] && continue
    line_count=$((line_count + 1))
  done <<< "${grep_out}"

  if [[ "$line_count" -ne 1 ]]; then
    printf 'ERROR\n'
    return 2
  fi

  line="${grep_out%%$'\n'*}"
  if [[ "$line" != *=* ]]; then
    printf 'ERROR\n'
    return 2
  fi

  val="${line#*=}"
  if [[ "$val" == \"*\" && "$val" == *\" ]]; then
    val="${val:1:${#val}-2}"
  fi

  if [[ "${#val}" -eq 0 ]]; then
    printf 'EMPTY\n'
    return 0
  fi

  case "$val" in
    OWNER_SECRET_*|*OWNER_SECRET*|*CHANGE_ME*|*REPLACE_ME*|*TODO*|*PLACEHOLDER*)
      printf 'PLACEHOLDER\n'
      return 0
      ;;
  esac

  printf 'SET\n'
  return 0
}

rb_scan_env_assignments() {
  local env_file="$1"
  local line key

  if [[ ! -r "$env_file" ]]; then
    echo "STOP: cannot read .env for assignment scan" >&2
    return 1
  fi

  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "${line//[[:space:]]/}" ]] && continue
    [[ "$line" =~ ^[[:space:]]*# ]] && continue

    if [[ "$line" =~ ^[[:space:]]*export[[:space:]] ]]; then
      echo "STOP: export-style assignment rejected" >&2
      return 1
    fi

    if [[ ! "$line" =~ ^[A-Z][A-Z0-9_]*= ]]; then
      echo "STOP: unclassifiable assignment format (expected KEY=value)" >&2
      return 1
    fi

    key="${line%%=*}"
    key="${key//$'\r'/}"

    if [[ "$key" =~ [a-z] ]]; then
      echo "STOP: lowercase variable name rejected (name only): ${key}" >&2
      return 1
    fi

    if is_sensitive_key_name "$key" && ! is_canonical_secret "$key"; then
      echo "STOP: unrecognized sensitive variable (name only): ${key}" >&2
      return 1
    fi
  done < "$env_file"

  echo "CHECK_ASSIGNMENT_SCAN=OK"
  return 0
}

check_path_not_symlink() {
  local label="$1"
  local path="$2"
  if [[ -L "$path" ]]; then
    echo "STOP: ${label} is a symbolic link" >&2
    [[ ! -e "$path" ]] && echo "STOP: ${label} is a dangling symbolic link" >&2
    return 1
  fi
  return 0
}

check_app_root_accessible() {
  if [[ ! -e "$APP_ROOT" ]]; then
    echo "STOP: APP_ROOT does not exist: $APP_ROOT" >&2
    return 1
  fi
  if [[ -L "$APP_ROOT" ]]; then
    echo "STOP: APP_ROOT is a symbolic link" >&2
    [[ ! -e "$APP_ROOT" ]] && echo "STOP: APP_ROOT is dangling" >&2
    return 1
  fi
  if [[ ! -d "$APP_ROOT" ]]; then
    echo "STOP: APP_ROOT is not a directory" >&2
    return 1
  fi
  if [[ ! -r "$APP_ROOT" ]]; then
    echo "STOP: APP_ROOT directory is not readable" >&2
    return 1
  fi
  if [[ ! -x "$APP_ROOT" ]]; then
    echo "STOP: APP_ROOT directory is not traversable" >&2
    return 1
  fi
  return 0
}

# Read-only: bind marker to .env via ENV_SHA256 line (never print .env or secret values)
rb_verify_marker_env_sha256() {
  local env_file="$1"
  local hash_line="$2"
  local expected="${hash_line#ENV_SHA256=}"
  local computed

  if [[ ! -r "$env_file" ]]; then
    echo "STOP: cannot read .env for SHA-256 binding check" >&2
    return 1
  fi

  if ! computed="$(sha256sum "$env_file" | awk '{print $1}')"; then
    echo "STOP: sha256sum failed on .env" >&2
    return 1
  fi

  if [[ "$computed" != "$expected" ]]; then
    echo "STOP: marker ENV_SHA256 does not match current .env file" >&2
    return 1
  fi

  echo "CHECK_MARKER_ENV_BINDING=OK"
  return 0
}

# Semantic UTC check (format regex is applied separately; contract string unchanged)
rb_validate_utc_timestamp_semantic() {
  local ts="$1"
  local roundtrip

  if ! date -u -d "$ts" +%s >/dev/null 2>&1; then
    echo "STOP: marker timestamp is not a valid UTC date/time" >&2
    return 1
  fi

  roundtrip="$(date -u -d "$ts" +%Y-%m-%dT%H:%M:%SZ)"
  if [[ "$roundtrip" != "$ts" ]]; then
    echo "STOP: marker timestamp fails UTC round-trip validation" >&2
    return 1
  fi

  echo "CHECK_MARKER_TIMESTAMP_UTC=OK"
  return 0
}

# Exactly two line records; count before field extraction (no $(cat) on whole file)
rb_validate_a45_marker() {
  local marker_file="$1"
  local env_file="$2"
  local l1="" l2="" line_nr

  if [[ ! -r "$marker_file" ]]; then
    echo "STOP: cannot read A4.5 marker content" >&2
    return 1
  fi

  line_nr="$(awk 'END { print NR + 0 }' "$marker_file")"
  if [[ -z "$line_nr" || "$line_nr" -ne 2 ]]; then
    echo "STOP: marker must contain exactly two lines (found ${line_nr:-0})" >&2
    return 1
  fi

  l1="$(awk 'NR==1 { sub(/\r$/, ""); print; exit }' "$marker_file")"
  l2="$(awk 'NR==2 { sub(/\r$/, ""); print; exit }' "$marker_file")"

  if [[ -z "$l1" || -z "$l2" ]]; then
    echo "STOP: marker must not contain blank content lines" >&2
    return 1
  fi

  if [[ ! "$l1" =~ $A45_MARKER_UTC_RE ]]; then
    echo "STOP: marker line 1 is not a valid A4.5 UTC timestamp" >&2
    return 1
  fi

  if ! rb_validate_utc_timestamp_semantic "$l1"; then
    return 1
  fi

  if [[ ! "$l2" =~ $A45_MARKER_HASH_RE ]]; then
    echo "STOP: marker line 2 is not ENV_SHA256=<64 lowercase hex>" >&2
    return 1
  fi

  if ! rb_verify_marker_env_sha256 "$env_file" "$l2"; then
    return 1
  fi

  echo "CHECK_MARKER_CONTENT=OK"
  echo "MARKER_CONTRACT=R10"
  echo "MARKER_PROVENANCE_UTC=${l1}"
  return 0
}

rollback_a45_env() {
  echo "=== A4.5 R10 rollback assessment (no auto-delete) ==="

  if ! check_app_root_accessible; then
    echo "ROLLBACK=BLOCKED"
    return 1
  fi
  echo "CHECK_APP_ROOT_ACCESSIBLE=OK"

  if [[ -L "$ENV_FILE" ]]; then
    check_path_not_symlink '.env' "$ENV_FILE" || {
      echo "ROLLBACK=BLOCKED"
      return 1
    }
  fi

  if [[ ! -e "$ENV_FILE" ]]; then
    echo "ROLLBACK=NOT_NEEDED"
    echo "REASON=env_absent_app_root_verified"
    return 0
  fi

  if ! check_path_not_symlink '.env' "$ENV_FILE"; then
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  if [[ ! -f "$ENV_FILE" ]] || [[ ! -r "$ENV_FILE" ]]; then
    echo "STOP: .env not a readable regular file" >&2
    echo "ROLLBACK=BLOCKED"
    return 1
  fi
  echo "CHECK_ENV_FILE=OK"

  if [[ ! -e "$A45_MARKER" ]]; then
    echo "STOP: .env exists but A4.5 marker absent" >&2
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  if ! check_path_not_symlink 'A4.5 marker' "$A45_MARKER"; then
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  if [[ ! -f "$A45_MARKER" ]] || [[ ! -r "$A45_MARKER" ]]; then
    echo "STOP: marker invalid or unreadable" >&2
    echo "ROLLBACK=BLOCKED"
    return 1
  fi
  echo "CHECK_MARKER_PRESENT=OK"

  if ! rb_validate_a45_marker "$A45_MARKER" "$ENV_FILE"; then
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  if ! rb_scan_env_assignments "$ENV_FILE"; then
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  local blocked=no key st rc
  for key in "${CANONICAL_SECRET_KEYS[@]}"; do
    rc=0
    st="$(rb_secret_status "$key" "$ENV_FILE")" || rc=$?

    if [[ "$rc" -ne 0 ]] || [[ "$st" == "ERROR" ]]; then
      echo "STOP: canonical key inspection failed: ${key}" >&2
      echo "${key}_CLASSIFICATION=ERROR"
      echo "ROLLBACK=BLOCKED"
      return 1
    fi

    echo "${key}_CLASSIFICATION=${st}"

    if [[ "$st" != "EMPTY" ]]; then
      blocked=yes
    fi
  done

  if [[ "$blocked" == yes ]]; then
    echo "STOP: canonical secret not EMPTY (SET or PLACEHOLDER)" >&2
    echo "ROLLBACK=BLOCKED"
    return 1
  fi

  echo "ROLLBACK_ASSESSMENT=ELIGIBLE_FOR_OWNER_REVIEW"
  echo "NOTE=deletion_requires_separate_owner_procedure"
  echo "ROLLBACK=AWAITING_OWNER_DECISION"
  return 0
}

rollback_a45_env