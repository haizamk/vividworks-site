#!/usr/bin/env bash
# pragma: allowlist secret
# Deterministic git-archive packaging and canonical remote script driver for GOSME platform staff (Admin) SPA.
# Scope: SPA-01 + SPA-02 only (build-only remote contract; container cutover/rollback belongs to SPA-03).
set -euo pipefail

REMOTE_SCRIPT_RELPATH="docs/infrastructure/scripts/gosme-platform-staff-spa-remote-deploy.sh"
CANONICAL_DOCKERFILE_RELPATH="docs/infrastructure/platform-staff-spa/Dockerfile"

GIT_BIN="${PLATFORM_STAFF_GIT_BIN:-git}"
SSH_BIN="${PLATFORM_STAFF_SSH_BIN:-ssh}"
SCP_BIN="${PLATFORM_STAFF_SCP_BIN:-scp}"
TAR_BIN="${PLATFORM_STAFF_TAR_BIN:-tar}"

TMP_DIR=""
COMMIT=""
VW_SITE=""
PREVIEW_HOST=""
PREVIEW_USER=""
ARCHIVE_TAR=""
ARCHIVE_SHA256=""
REMOTE_SCRIPT_TMP=""
PREVIEW_KEY=""
REMOTE_BIN_DIR=""
REMOTE_SCRIPT_DEST=""
REMOTE_STAGING_DIR=""
REMOTE_ARCHIVE_DEST=""
SSH_OPTS=()

log() { echo "[deploy-prod-platform-staff-spa] $*"; }
die() {
  log "ERROR: $*" >&2
  exit 1
}

compute_sha256() {
  local target="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$target" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$target" | awk '{print $1}'
  else
    die "neither sha256sum nor shasum is available"
  fi
}

# POSIX-safe single-quote escaping so remote shell treats argument literally.
shell_quote() {
  local value="$1"
  printf "'%s'" "${value//\'/\'\"\'\"\'}"
}

# Safely quote remote paths while preserving leading tilde expansion to $HOME.
remote_path_expr() {
  local path="$1"
  if [[ "$path" == "~" ]]; then
    printf '"$HOME"'
  elif [[ "$path" == "~/"* ]]; then
    printf '"$HOME"/%s' "$(shell_quote "${path#~/}")"
  else
    shell_quote "$path"
  fi
}

build_quoted_command() {
  local out=""
  local token=""
  for token in "$@"; do
    if [[ -z "$out" ]]; then
      out="$token"
    else
      out+=" $token"
    fi
  done
  printf '%s' "$out"
}

# Stage 7 — safe cleanup trap
cleanup() {
  if [[ -n "$TMP_DIR" && -d "$TMP_DIR" ]]; then
    rm -rf "$TMP_DIR"
  fi
}

# Stage 1 — Validate inputs (fail closed; never substitute HEAD)
validate_inputs() {
  if [[ $# -ne 1 ]]; then
    die "usage: $0 <full-40-char-commit-sha>"
  fi

  COMMIT="$1"
  if [[ ! "$COMMIT" =~ ^[0-9a-f]{40}$ ]]; then
    die "commit argument must be an explicit 40-character lowercase hex SHA (got '${COMMIT}')"
  fi

  PREVIEW_HOST="${VIVIDPREVIEW_SSH_HOST:-51.79.159.241}"
  PREVIEW_USER="${VIVIDPREVIEW_SSH_USER:-}"
  if [[ -z "$PREVIEW_USER" ]]; then
    die "VIVIDPREVIEW_SSH_USER must be set"
  fi
  if [[ -z "${VIVIDPREVIEW_SSH_KEY:-}" ]]; then
    die "VIVIDPREVIEW_SSH_KEY must be set"
  fi

  if [[ ! "$PREVIEW_HOST" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    die "invalid VIVIDPREVIEW_SSH_HOST: '${PREVIEW_HOST}'"
  fi
  if [[ ! "$PREVIEW_USER" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    die "invalid VIVIDPREVIEW_SSH_USER: '${PREVIEW_USER}'"
  fi
}

# Stage 2 — Verify repository and exact commit
verify_repository_and_commit() {
  VW_SITE="${PLATFORM_STAFF_REPO_ROOT:-$(cd "$(dirname "$0")/../../.." && pwd)}"

  if ! "$GIT_BIN" -C "$VW_SITE" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    die "not a valid git repository: ${VW_SITE}"
  fi

  local resolved=""
  resolved="$("$GIT_BIN" -C "$VW_SITE" rev-parse --verify "${COMMIT}^{commit}" 2>/dev/null)" \
    || die "commit does not exist locally: ${COMMIT}"

  if [[ "$resolved" != "$COMMIT" ]]; then
    die "resolved commit mismatch: requested=${COMMIT} resolved=${resolved}"
  fi

  local obj_type=""
  obj_type="$("$GIT_BIN" -C "$VW_SITE" cat-file -t "$COMMIT" 2>/dev/null)" \
    || die "unable to inspect git object type for: ${COMMIT}"
  if [[ "$obj_type" != "commit" ]]; then
    die "git object is not a commit: ${COMMIT} (type=${obj_type})"
  fi

  # Confirm commit belongs to the intended repository layout
  local required_committed_paths=(
    "$REMOTE_SCRIPT_RELPATH"
    "$CANONICAL_DOCKERFILE_RELPATH"
    "docs/infrastructure/platform-staff-spa/nginx.conf"
    "platform-staff/package.json"
  )
  local rel=""
  for rel in "${required_committed_paths[@]}"; do
    "$GIT_BIN" -C "$VW_SITE" cat-file -e "${COMMIT}:${rel}" 2>/dev/null \
      || die "required committed file missing at ${COMMIT}: ${rel}"
  done

  log "verified repo=${VW_SITE} commit=${COMMIT}"
}

# Stage 3 — Create deterministic temporary package from git archive (never working-tree tar)
create_source_archive() {
  if [[ -z "$TMP_DIR" ]]; then
    TMP_DIR="$(mktemp -d)"
  fi
  ARCHIVE_TAR="${TMP_DIR}/gosme-platform-staff-spa-${COMMIT}.tar.gz"
  REMOTE_SCRIPT_TMP="${TMP_DIR}/gosme-platform-staff-spa-remote-deploy.sh"

  if ! "$GIT_BIN" -C "$VW_SITE" archive --format=tar.gz --output="$ARCHIVE_TAR" "$COMMIT"; then
    die "git archive failed for commit ${COMMIT}; refusing to fall back to working-tree tar"
  fi

  if [[ ! -s "$ARCHIVE_TAR" ]]; then
    die "git archive produced an empty package for commit ${COMMIT}"
  fi

  ARCHIVE_SHA256="$(compute_sha256 "$ARCHIVE_TAR")"

  if ! "$TAR_BIN" -xzf "$ARCHIVE_TAR" -O "$REMOTE_SCRIPT_RELPATH" >"$REMOTE_SCRIPT_TMP"; then
    die "failed to extract canonical remote script (${REMOTE_SCRIPT_RELPATH}) from archive for ${COMMIT}"
  fi
  if [[ ! -s "$REMOTE_SCRIPT_TMP" ]]; then
    die "extracted canonical remote script is empty: ${REMOTE_SCRIPT_RELPATH}"
  fi
  chmod +x "$REMOTE_SCRIPT_TMP"

  log "packaged commit=${COMMIT} archive_sha256=${ARCHIVE_SHA256}"
}

# Stage 4 — Transfer package and canonical remote script
transfer_artifacts() {
  PREVIEW_KEY="${TMP_DIR}/preview_ssh_key"
  local key_writer="${PLATFORM_STAFF_SSH_KEY_WRITER:-${VW_SITE}/.github/scripts/write-ssh-key.sh}"
  SSH_KEY="${VIVIDPREVIEW_SSH_KEY}" "$key_writer" "$PREVIEW_KEY"

  local known="${VIVIDPREVIEW_KNOWN_HOSTS:-${VW_SITE}/.github/preview_known_hosts}"
  SSH_OPTS=(-i "$PREVIEW_KEY" -o IdentitiesOnly=yes -o BatchMode=yes)
  if [[ -f "$known" ]]; then
    SSH_OPTS+=(-o "UserKnownHostsFile=${known}")
  else
    SSH_OPTS+=(-o StrictHostKeyChecking=accept-new)
  fi

  REMOTE_BIN_DIR="${PLATFORM_STAFF_REMOTE_BIN_DIR:-~/bin}"
  REMOTE_SCRIPT_DEST="${REMOTE_BIN_DIR}/gosme-platform-staff-spa-remote-deploy"
  REMOTE_STAGING_DIR="${PLATFORM_STAFF_REMOTE_STAGING_DIR:-/tmp}"
  REMOTE_ARCHIVE_DEST="${REMOTE_STAGING_DIR}/gosme-platform-staff-spa-${COMMIT}-$$.tar.gz"

  local mkdir_cmd=""
  mkdir_cmd="$(build_quoted_command mkdir -p -- "$(remote_path_expr "$REMOTE_BIN_DIR")" "$(remote_path_expr "$REMOTE_STAGING_DIR")")"
  local chmod_cmd=""
  chmod_cmd="$(build_quoted_command chmod +x -- "$(remote_path_expr "$REMOTE_SCRIPT_DEST")")"

  "$SSH_BIN" "${SSH_OPTS[@]}" "${PREVIEW_USER}@${PREVIEW_HOST}" "$mkdir_cmd"
  "$SCP_BIN" "${SSH_OPTS[@]}" "$REMOTE_SCRIPT_TMP" "${PREVIEW_USER}@${PREVIEW_HOST}:${REMOTE_SCRIPT_DEST}"
  "$SCP_BIN" "${SSH_OPTS[@]}" "$ARCHIVE_TAR" "${PREVIEW_USER}@${PREVIEW_HOST}:${REMOTE_ARCHIVE_DEST}"
  "$SSH_BIN" "${SSH_OPTS[@]}" "${PREVIEW_USER}@${PREVIEW_HOST}" "$chmod_cmd"

  log "transferred remote_script=${REMOTE_SCRIPT_DEST} package=${REMOTE_ARCHIVE_DEST}"
}

# Stage 5 — Invoke canonical remote script with explicit verified arguments
invoke_remote_deploy() {
  local cmd_tokens=(
    "$(remote_path_expr "$REMOTE_SCRIPT_DEST")"
    "--expected-sha" "$(shell_quote "$COMMIT")"
    "--package" "$(remote_path_expr "$REMOTE_ARCHIVE_DEST")"
    "--archive-sha256" "$(shell_quote "$ARCHIVE_SHA256")"
    "--dockerfile" "$(shell_quote "$CANONICAL_DOCKERFILE_RELPATH")"
    "--cleanup-package"
  )

  if [[ -n "${VITE_PLATFORM_STAFF_API_URL:-}" ]]; then
    cmd_tokens+=("--vite-api-url" "$(shell_quote "$VITE_PLATFORM_STAFF_API_URL")")
  fi
  if [[ -n "${PLATFORM_STAFF_RELEASES_DIR:-}" ]]; then
    cmd_tokens+=("--releases-dir" "$(remote_path_expr "$PLATFORM_STAFF_RELEASES_DIR")")
  fi
  if [[ -n "${PLATFORM_STAFF_IMAGE_REPO:-}" ]]; then
    cmd_tokens+=("--image-repo" "$(shell_quote "$PLATFORM_STAFF_IMAGE_REPO")")
  fi

  local remote_cmd=""
  remote_cmd="$(build_quoted_command "${cmd_tokens[@]}")"

  local remote_rc=0
  "$SSH_BIN" -T "${SSH_OPTS[@]}" "${PREVIEW_USER}@${PREVIEW_HOST}" "$remote_cmd" || remote_rc=$?
  return "$remote_rc"
}

# Stage 6 — Report exit status
report_result() {
  local remote_rc="$1"
  log "result commit=${COMMIT} archive_sha256=${ARCHIVE_SHA256} remote_rc=${remote_rc}"
  if [[ "$remote_rc" -ne 0 ]]; then
    return "$remote_rc"
  fi
  log "note: SPA-03 container cutover and rollback are NOT implemented in the canonical remote script"
}

main() {
  trap cleanup EXIT
  validate_inputs "$@"
  verify_repository_and_commit
  create_source_archive
  transfer_artifacts

  local remote_rc=0
  invoke_remote_deploy || remote_rc=$?
  report_result "$remote_rc"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
