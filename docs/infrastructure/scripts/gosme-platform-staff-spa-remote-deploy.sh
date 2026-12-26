#!/usr/bin/env bash
# pragma: allowlist secret
# Canonical remote build script for GOSME platform staff (Admin) SPA.
# Scope: SPA-01 + SPA-02 only (deterministic archive verification + Docker image build).
# Runtime container cutover, healthcheck gating, and rollback belong to SPA-03 (NOT IMPLEMENTED).
set -euo pipefail

CANONICAL_DOCKERFILE_RELPATH="docs/infrastructure/platform-staff-spa/Dockerfile"
HISTORICAL_INVALID_DOCKERFILE_RELPATH="deploy/platform-staff/Dockerfile"

DOCKER_BIN="${PLATFORM_STAFF_DOCKER_BIN:-docker}"
TAR_BIN="${PLATFORM_STAFF_TAR_BIN:-tar}"
IMAGE_REPO="${PLATFORM_STAFF_IMAGE_REPO:-vividworks-platform-staff}"
RELEASES_BASE_DIR="${PLATFORM_STAFF_RELEASES_DIR:-${HOME}/vividworks-platform-staff/releases}"

EXPECTED_SHA=""
PACKAGE_PATH=""
EXPECTED_ARCHIVE_SHA256=""
DOCKERFILE_RELPATH="$CANONICAL_DOCKERFILE_RELPATH"
VITE_API_URL=""
CLEANUP_PACKAGE=0
CURRENT_RELEASE_DIR=""
BUILD_SUCCEEDED=0

log() { echo "[gosme-platform-staff-spa-remote-deploy] $*"; }
die() {
  log "ERROR: $*" >&2
  exit 1
}

# Process-scoped cleanup only:
# - On failure: remove ONLY the release directory created by this process.
# - On success: retain the release directory created by this process.
# - When --cleanup-package is set: remove ONLY this process's staging archive file.
cleanup_on_exit() {
  if [[ "$BUILD_SUCCEEDED" -ne 1 && -n "$CURRENT_RELEASE_DIR" && -d "$CURRENT_RELEASE_DIR" ]]; then
    rm -rf -- "$CURRENT_RELEASE_DIR"
    log "cleaned up failed release directory=${CURRENT_RELEASE_DIR}"
  fi

  if [[ "$CLEANUP_PACKAGE" -eq 1 && -n "$PACKAGE_PATH" && -f "$PACKAGE_PATH" && ! -L "$PACKAGE_PATH" ]]; then
    rm -f -- "$PACKAGE_PATH"
    log "cleaned up staging package=${PACKAGE_PATH}"
  fi
}

usage() {
  cat >&2 <<EOF
Usage: $0 \\
  --expected-sha <40-hex-sha> \\
  --package <path-to-tar.gz> \\
  --archive-sha256 <64-hex-sha256> \\
  [--dockerfile ${CANONICAL_DOCKERFILE_RELPATH}] \\
  [--vite-api-url <url>] \\
  [--image-repo <repo>] \\
  [--releases-dir <dir>] \\
  [--cleanup-package]
EOF
}

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --expected-sha)
        [[ $# -ge 2 ]] || die "missing value for --expected-sha"
        EXPECTED_SHA="$2"
        shift 2
        ;;
      --package)
        [[ $# -ge 2 ]] || die "missing value for --package"
        PACKAGE_PATH="$2"
        shift 2
        ;;
      --archive-sha256)
        [[ $# -ge 2 ]] || die "missing value for --archive-sha256"
        EXPECTED_ARCHIVE_SHA256="$2"
        shift 2
        ;;
      --dockerfile)
        [[ $# -ge 2 ]] || die "missing value for --dockerfile"
        DOCKERFILE_RELPATH="$2"
        shift 2
        ;;
      --vite-api-url)
        [[ $# -ge 2 ]] || die "missing value for --vite-api-url"
        VITE_API_URL="$2"
        shift 2
        ;;
      --image-repo)
        [[ $# -ge 2 ]] || die "missing value for --image-repo"
        IMAGE_REPO="$2"
        shift 2
        ;;
      --releases-dir)
        [[ $# -ge 2 ]] || die "missing value for --releases-dir"
        RELEASES_BASE_DIR="$2"
        shift 2
        ;;
      --cleanup-package)
        CLEANUP_PACKAGE=1
        shift 1
        ;;
      -h | --help)
        usage
        exit 0
        ;;
      *)
        usage
        die "unknown argument: $1"
        ;;
    esac
  done
}

validate_args() {
  [[ -n "$EXPECTED_SHA" ]] || { usage; die "--expected-sha is required"; }
  [[ "$EXPECTED_SHA" =~ ^[0-9a-f]{40}$ ]] || die "--expected-sha must be a 40-character lowercase hex SHA (got '${EXPECTED_SHA}')"

  [[ -n "$EXPECTED_ARCHIVE_SHA256" ]] || { usage; die "--archive-sha256 is required"; }
  [[ "$EXPECTED_ARCHIVE_SHA256" =~ ^[0-9a-f]{64}$ ]] || die "--archive-sha256 must be a 64-character lowercase hex SHA-256"

  [[ -n "$PACKAGE_PATH" ]] || { usage; die "--package is required"; }
  [[ -f "$PACKAGE_PATH" && -r "$PACKAGE_PATH" && -s "$PACKAGE_PATH" ]] || die "package file missing, unreadable, or empty: ${PACKAGE_PATH}"

  if [[ "$DOCKERFILE_RELPATH" == "$HISTORICAL_INVALID_DOCKERFILE_RELPATH" ]]; then
    die "historical invalid Dockerfile path rejected: ${DOCKERFILE_RELPATH} (canonical path is ${CANONICAL_DOCKERFILE_RELPATH})"
  fi
  if [[ "$DOCKERFILE_RELPATH" != "$CANONICAL_DOCKERFILE_RELPATH" ]]; then
    die "unsupported Dockerfile path rejected: ${DOCKERFILE_RELPATH} (canonical path is ${CANONICAL_DOCKERFILE_RELPATH})"
  fi

  [[ -n "$IMAGE_REPO" ]] || die "image repository name must not be empty"
  [[ "$IMAGE_REPO" =~ ^[a-zA-Z0-9._:/-]+$ ]] || die "invalid image repository name: ${IMAGE_REPO}"
  [[ -n "$RELEASES_BASE_DIR" ]] || die "releases directory must not be empty"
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

extract_archive_embedded_sha() {
  local archive="$1"
  local embedded=""

  if command -v python3 >/dev/null 2>&1; then
    embedded="$(python3 - "$archive" <<'PY'
import gzip
import re
import sys

path = sys.argv[1]
try:
    with gzip.open(path, "rb") as fh:
        header = fh.read(2048)
except Exception as exc:
    print(f"ERROR:{exc}", file=sys.stderr)
    sys.exit(1)

if b"pax_global_header" not in header:
    sys.exit(2)

text = header.decode("latin-1", errors="ignore")
match = re.search(r"\b\d+ comment=([0-9a-f]{40})\b", text)
if not match:
    sys.exit(3)

print(match.group(1))
PY
    )" || true
  else
    local hdr_tmp=""
    hdr_tmp="$(mktemp)"
    gzip -dc "$archive" | {
      dd bs=2048 count=1 of="$hdr_tmp" 2>/dev/null || true
      cat >/dev/null || true
    }
    if grep -qa "pax_global_header" "$hdr_tmp"; then
      embedded="$(tr '\0' '\n' <"$hdr_tmp" | grep -E '^[0-9]+ comment=[0-9a-f]{40}$' | head -n 1 | sed 's/^[0-9]* comment=//' || true)"
    fi
    rm -f "$hdr_tmp"
  fi

  if [[ ! "$embedded" =~ ^[0-9a-f]{40}$ ]]; then
    die "archive does not contain a valid git-archive PAX commit SHA header (rejecting non-git-archive tarball)"
  fi

  printf '%s\n' "$embedded"
}

verify_package_integrity() {
  local actual_sha256=""
  local embedded_sha=""

  actual_sha256="$(compute_sha256 "$PACKAGE_PATH")"
  if [[ "$actual_sha256" != "$EXPECTED_ARCHIVE_SHA256" ]]; then
    die "archive SHA-256 mismatch: expected=${EXPECTED_ARCHIVE_SHA256} actual=${actual_sha256}"
  fi

  embedded_sha="$(extract_archive_embedded_sha "$PACKAGE_PATH")"
  if [[ "$embedded_sha" != "$EXPECTED_SHA" ]]; then
    die "archive embedded git commit SHA mismatch: expected=${EXPECTED_SHA} embedded=${embedded_sha}"
  fi

  log "verified package archive sha256=${actual_sha256} embedded_sha=${embedded_sha}"
}

extract_and_validate_release() {
  local release_dir=""
  mkdir -p "$RELEASES_BASE_DIR"
  release_dir="$(mktemp -d "${RELEASES_BASE_DIR}/sha-${EXPECTED_SHA}.XXXXXX")"
  CURRENT_RELEASE_DIR="$release_dir"

  "$TAR_BIN" -xzf "$PACKAGE_PATH" -C "$release_dir"

  # Reject forbidden local/VCS files if somehow present in archive
  if [[ -e "${release_dir}/.git" ]]; then
    die "extracted release unexpectedly contains .git"
  fi
  if [[ -e "${release_dir}/.env" || -e "${release_dir}/platform-staff/.env" ]]; then
    die "extracted release unexpectedly contains .env file"
  fi

  # Verify canonical Dockerfile exists (never fall back to deploy/platform-staff/Dockerfile)
  if [[ ! -f "${release_dir}/${CANONICAL_DOCKERFILE_RELPATH}" ]]; then
    die "canonical Dockerfile missing in release: ${CANONICAL_DOCKERFILE_RELPATH}"
  fi

  # Verify required Admin SPA source and build files exist
  local required_files=(
    "docs/infrastructure/platform-staff-spa/nginx.conf"
    "platform-staff/package.json"
    "platform-staff/package-lock.json"
    "platform-staff/index.html"
    "platform-staff/vite.config.ts"
  )
  local rel=""
  for rel in "${required_files[@]}"; do
    if [[ ! -f "${release_dir}/${rel}" ]]; then
      die "required Admin SPA file missing in release: ${rel}"
    fi
  done

  if [[ ! -d "${release_dir}/platform-staff/src" ]]; then
    die "required Admin SPA directory missing in release: platform-staff/src"
  fi
  if [[ -z "$(find "${release_dir}/platform-staff/src" -mindepth 1 -print -quit)" ]]; then
    die "required Admin SPA directory is empty: platform-staff/src"
  fi

  log "validated release directory=${release_dir}"
  RELEASE_DIR="$release_dir"
}

build_spa_image() {
  local release_dir="$1"
  local image_tag="${IMAGE_REPO}:sha-${EXPECTED_SHA}"
  local build_args=(
    build
    -f "$CANONICAL_DOCKERFILE_RELPATH"
    --label "org.opencontainers.image.revision=${EXPECTED_SHA}"
    --label "vividworks.git.sha=${EXPECTED_SHA}"
  )

  if [[ -n "$VITE_API_URL" ]]; then
    build_args+=(--build-arg "VITE_PLATFORM_STAFF_API_URL=${VITE_API_URL}")
  fi

  build_args+=(-t "$image_tag" "$release_dir")

  log "building image=${image_tag} dockerfile=${CANONICAL_DOCKERFILE_RELPATH} context=${release_dir}"
  (
    cd "$release_dir"
    "$DOCKER_BIN" "${build_args[@]}"
  )

  BUILT_IMAGE_TAG="$image_tag"
}

main() {
  trap cleanup_on_exit EXIT
  parse_args "$@"
  validate_args
  verify_package_integrity
  RELEASE_DIR=""
  extract_and_validate_release
  BUILT_IMAGE_TAG=""
  build_spa_image "$RELEASE_DIR"
  BUILD_SUCCEEDED=1

  # [SPA-03 EXTENSION POINT — NOT IMPLEMENTED]
  # Container cutover, previous-image capture, healthcheck gating, symlink switching,
  # image retention, and automatic rollback are intentionally NOT implemented in SPA-01/SPA-02.
  # Runtime container name, network, ports, volumes, env vars, and routing labels must be
  # verified and authorized separately before implementing SPA-03.
  log "build-only complete: image=${BUILT_IMAGE_TAG} expected_sha=${EXPECTED_SHA} release_dir=${RELEASE_DIR}"
  log "note: SPA-03 container cutover and rollback are NOT implemented in this script"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
