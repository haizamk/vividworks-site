#!/usr/bin/env bash
# pragma: allowlist secret
# Canonical remote build & SPA-03 controlled cutover/rollback script for GOSME platform staff (Admin) SPA.
# Default mode is build-only (SPA-01 + SPA-02). Controlled container cutover/rollback runs only with --mode deploy.
set -euo pipefail

CANONICAL_DOCKERFILE_RELPATH="docs/infrastructure/platform-staff-spa/Dockerfile"
HISTORICAL_INVALID_DOCKERFILE_RELPATH="deploy/platform-staff/Dockerfile"

DOCKER_BIN_WAS_OVERRIDDEN=0
if [[ -n "${PLATFORM_STAFF_DOCKER_BIN:-}" ]]; then
  DOCKER_BIN_WAS_OVERRIDDEN=1
fi
DOCKER_BIN="${PLATFORM_STAFF_DOCKER_BIN:-docker}"
DOCKER_SUDO_MODE="${PLATFORM_STAFF_DOCKER_SUDO:-auto}"
USE_DOCKER_SUDO=0

TAR_BIN="${PLATFORM_STAFF_TAR_BIN:-tar}"
IMAGE_REPO="${PLATFORM_STAFF_IMAGE_REPO:-vividworks-platform-staff}"
RELEASES_BASE_DIR="${PLATFORM_STAFF_RELEASES_DIR:-${HOME}/vividworks-platform-staff/releases}"
APP_ROOT="${PLATFORM_STAFF_APP_ROOT:-${HOME}/vividworks-platform-staff}"

DEPLOY_MODE="build-only"
ROUTING_HOST=""
GO_LIVE_APPROVAL=""
CONTAINER_NAME="${PLATFORM_STAFF_CONTAINER_NAME:-vividworks-platform-staff}"
DOCKER_NETWORK="${PLATFORM_STAFF_DOCKER_NETWORK:-coolify}"
HEALTH_RETRIES="${PLATFORM_STAFF_HEALTH_RETRIES:-10}"
HEALTH_DELAY="${PLATFORM_STAFF_HEALTH_DELAY:-1}"

EXPECTED_SHA=""
PACKAGE_PATH=""
EXPECTED_ARCHIVE_SHA256=""
DOCKERFILE_RELPATH="$CANONICAL_DOCKERFILE_RELPATH"
VITE_API_URL=""
CLEANUP_PACKAGE=0
CURRENT_RELEASE_DIR=""
CANARY_CONTAINER=""
BUILD_SUCCEEDED=0

PREV_IMAGE=""
PREV_IMAGE_ID=""
PREV_GIT_SHA=""
PREV_CURRENT=""
CURRENT_SYMLINK_ADVANCED=0

log() { echo "[gosme-platform-staff-spa-remote-deploy] $*"; }
die() {
  log "ERROR: $*" >&2
  exit 1
}

resolve_docker_sudo() {
  case "$DOCKER_SUDO_MODE" in
    0 | false | no)
      USE_DOCKER_SUDO=0
      ;;
    1 | true | yes)
      USE_DOCKER_SUDO=1
      ;;
    auto)
      if [[ "$DOCKER_BIN_WAS_OVERRIDDEN" -eq 1 ]]; then
        USE_DOCKER_SUDO=0
      elif "$DOCKER_BIN" info >/dev/null 2>&1; then
        USE_DOCKER_SUDO=0
      else
        USE_DOCKER_SUDO=1
      fi
      ;;
    *)
      die "invalid PLATFORM_STAFF_DOCKER_SUDO value: ${DOCKER_SUDO_MODE} (expected auto|0|1)"
      ;;
  esac
}

run_docker() {
  if [[ "$USE_DOCKER_SUDO" -eq 1 ]]; then
    sudo -n "$DOCKER_BIN" "$@"
  else
    "$DOCKER_BIN" "$@"
  fi
}

# Process-scoped cleanup only:
# - Always remove this process's temporary canary container if left behind.
# - On failure: remove ONLY the release directory created by this process.
# - On success: retain the release directory created by this process.
# - When --cleanup-package is set: remove ONLY this process's staging archive file.
# - NEVER delete or prune existing Docker images or touch unrelated containers/releases.
cleanup_on_exit() {
  if [[ -n "$CANARY_CONTAINER" ]]; then
    run_docker rm -f "$CANARY_CONTAINER" >/dev/null 2>&1 || true
    log "cleaned up canary container=${CANARY_CONTAINER}"
    CANARY_CONTAINER=""
  fi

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
  [--app-root <dir>] \\
  [--mode build-only|deploy] \\
  [--routing-host <host>] \\
  [--go-live-approval approved-by-owner] \\
  [--container-name vividworks-platform-staff] \\
  [--docker-network coolify] \\
  [--health-retries <int>] \\
  [--health-delay <int>] \\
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
      --app-root)
        [[ $# -ge 2 ]] || die "missing value for --app-root"
        APP_ROOT="$2"
        shift 2
        ;;
      --mode)
        [[ $# -ge 2 ]] || die "missing value for --mode"
        DEPLOY_MODE="$2"
        shift 2
        ;;
      --routing-host)
        [[ $# -ge 2 ]] || die "missing value for --routing-host"
        ROUTING_HOST="$2"
        shift 2
        ;;
      --go-live-approval)
        [[ $# -ge 2 ]] || die "missing value for --go-live-approval"
        GO_LIVE_APPROVAL="$2"
        shift 2
        ;;
      --container-name)
        [[ $# -ge 2 ]] || die "missing value for --container-name"
        CONTAINER_NAME="$2"
        shift 2
        ;;
      --docker-network)
        [[ $# -ge 2 ]] || die "missing value for --docker-network"
        DOCKER_NETWORK="$2"
        shift 2
        ;;
      --health-retries)
        [[ $# -ge 2 ]] || die "missing value for --health-retries"
        HEALTH_RETRIES="$2"
        shift 2
        ;;
      --health-delay)
        [[ $# -ge 2 ]] || die "missing value for --health-delay"
        HEALTH_DELAY="$2"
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
  [[ -n "$APP_ROOT" ]] || die "app root directory must not be empty"

  case "$DEPLOY_MODE" in
    build-only | deploy) ;;
    *)
      die "unsupported --mode: ${DEPLOY_MODE} (expected build-only or deploy)"
      ;;
  esac

  if [[ "$DEPLOY_MODE" == "deploy" ]]; then
    [[ -n "$ROUTING_HOST" ]] || die "--routing-host is required in deploy mode"
    [[ "$ROUTING_HOST" =~ ^[a-zA-Z0-9.-]+$ ]] || die "invalid --routing-host: ${ROUTING_HOST}"
    case "${ROUTING_HOST,,}" in
      preview.vividworks.my | vividworks.my | www.vividworks.my | gosme.my | www.gosme.my | app.gosme.my)
        die "refusing non-admin routing host for Admin SPA deploy: ${ROUTING_HOST}"
        ;;
    esac

    if [[ "$GO_LIVE_APPROVAL" != "approved-by-owner" ]]; then
      die "refusing deploy without --go-live-approval approved-by-owner"
    fi

    [[ -n "$CONTAINER_NAME" && "$CONTAINER_NAME" =~ ^[a-zA-Z0-9._-]+$ ]] || die "invalid --container-name: ${CONTAINER_NAME}"
    case "$CONTAINER_NAME" in
      vividpreview-site | vividworks-prod-site | gosme-studio-prod-site | gosme-saas-prod-site | vividworks-platform-staging-api)
        die "refusing protected non-Admin-SPA container name: ${CONTAINER_NAME}"
        ;;
    esac

    [[ -n "$DOCKER_NETWORK" && "$DOCKER_NETWORK" =~ ^[a-zA-Z0-9._-]+$ ]] || die "invalid --docker-network: ${DOCKER_NETWORK}"

    if [[ -z "$VITE_API_URL" || "$VITE_API_URL" == "/api/platform/placeholder" ]]; then
      die "--vite-api-url must be explicitly set to a non-placeholder value in deploy mode"
    fi
    if [[ "$VITE_API_URL" != /* && "$VITE_API_URL" != https://* ]]; then
      die "invalid --vite-api-url for deploy mode (must start with / or https://): ${VITE_API_URL}"
    fi

    [[ "$HEALTH_RETRIES" =~ ^[1-9][0-9]*$ ]] || die "--health-retries must be a positive integer (got '${HEALTH_RETRIES}')"
    [[ "$HEALTH_DELAY" =~ ^[0-9]+$ ]] || die "--health-delay must be a non-negative integer (got '${HEALTH_DELAY}')"
  fi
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
    run_docker "${build_args[@]}"
  )

  BUILT_IMAGE_TAG="$image_tag"
}

poll_container_health() {
  local target_container="$1"
  local attempt=1
  while [[ "$attempt" -le "$HEALTH_RETRIES" ]]; do
    if run_docker exec "$target_container" wget -qO- http://127.0.0.1:8080/ >/dev/null 2>&1; then
      return 0
    fi
    if [[ "$HEALTH_DELAY" -gt 0 && "$attempt" -lt "$HEALTH_RETRIES" ]]; then
      sleep "$HEALTH_DELAY"
    fi
    attempt=$((attempt + 1))
  done
  return 1
}

capture_previous_state() {
  PREV_IMAGE=""
  PREV_IMAGE_ID=""
  PREV_GIT_SHA=""
  PREV_CURRENT=""

  if [[ -L "${APP_ROOT}/current" || -d "${APP_ROOT}/current" ]]; then
    PREV_CURRENT="$(readlink -f "${APP_ROOT}/current" 2>/dev/null || true)"
  fi

  if run_docker inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
    PREV_IMAGE="$(run_docker inspect "$CONTAINER_NAME" --format '{{.Config.Image}}' 2>/dev/null || true)"
    PREV_IMAGE_ID="$(run_docker inspect "$CONTAINER_NAME" --format '{{.Image}}' 2>/dev/null || true)"
    PREV_GIT_SHA="$(run_docker inspect "$CONTAINER_NAME" --format '{{index .Config.Labels "vividworks.git.sha"}}' 2>/dev/null || true)"
    log "captured previous state container=${CONTAINER_NAME} image=${PREV_IMAGE:-<none>} image_id=${PREV_IMAGE_ID:-<none>} git_sha=${PREV_GIT_SHA:-<none>} current=${PREV_CURRENT:-<none>}"
  else
    log "no existing container found for ${CONTAINER_NAME}; rollback target unavailable"
  fi
}

restore_current_symlink() {
  if [[ "$CURRENT_SYMLINK_ADVANCED" -eq 1 ]]; then
    if [[ -n "$PREV_CURRENT" && -d "$PREV_CURRENT" ]]; then
      ln -sfn "$PREV_CURRENT" "${APP_ROOT}/current"
      log "restored current symlink=${PREV_CURRENT}"
    else
      rm -f "${APP_ROOT}/current"
      log "removed newly created current symlink"
    fi
    CURRENT_SYMLINK_ADVANCED=0
  fi
}

start_spa_container() {
  local target_image="$1"
  local target_sha="$2"
  local rule="Host(\`${ROUTING_HOST}\`)"

  run_docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
  run_docker run -d \
    --name "$CONTAINER_NAME" \
    --restart unless-stopped \
    --network "$DOCKER_NETWORK" \
    --label traefik.enable=true \
    --label traefik.http.middlewares.vw-platform-staff-gzip.compress=true \
    --label traefik.http.middlewares.vw-platform-staff-redirect.redirectscheme.scheme=https \
    --label traefik.http.routers.vw-platform-staff-http.entrypoints=http \
    --label traefik.http.routers.vw-platform-staff-http.middlewares=vw-platform-staff-redirect \
    --label "traefik.http.routers.vw-platform-staff-http.rule=${rule}" \
    --label traefik.http.routers.vw-platform-staff-http.service=vw-platform-staff-svc \
    --label traefik.http.routers.vw-platform-staff-https.entrypoints=https \
    --label traefik.http.routers.vw-platform-staff-https.middlewares=vw-platform-staff-gzip \
    --label "traefik.http.routers.vw-platform-staff-https.rule=${rule}" \
    --label traefik.http.routers.vw-platform-staff-https.tls=true \
    --label traefik.http.routers.vw-platform-staff-https.tls.certresolver=letsencrypt \
    --label traefik.http.routers.vw-platform-staff-https.service=vw-platform-staff-svc \
    --label traefik.http.services.vw-platform-staff-svc.loadbalancer.server.port=8080 \
    --label coolify.managed=false \
    --label "org.opencontainers.image.revision=${target_sha}" \
    --label "vividworks.git.sha=${target_sha}" \
    "$target_image" >/dev/null
}

verify_container_config() {
  local expected_image="$1"
  local expected_sha="$2"
  local expected_rule="Host(\`${ROUTING_HOST}\`)"
  local inspected=""

  inspected="$(run_docker inspect "$CONTAINER_NAME" --format '{{.Config.Image}}|{{index .Config.Labels "vividworks.git.sha"}}|{{index .Config.Labels "traefik.http.routers.vw-platform-staff-https.rule"}}' 2>/dev/null || true)"
  local expected_tuple="${expected_image}|${expected_sha}|${expected_rule}"
  if [[ "$inspected" != "$expected_tuple" ]]; then
    log "ERROR: container config mismatch expected='${expected_tuple}' actual='${inspected}'" >&2
    return 1
  fi
  log "verified container config=${inspected}"
  return 0
}

rollback_container() {
  local reason="$1"
  local rollback_image="${PREV_IMAGE:-$PREV_IMAGE_ID}"
  local rollback_sha="${PREV_GIT_SHA:-unknown}"

  log "attempting automatic rollback reason='${reason}'"
  restore_current_symlink

  if [[ -z "$rollback_image" ]]; then
    log "ROLLBACK_STATUS=UNAVAILABLE reason='no previous image captured'"
    return 1
  fi

  if ! start_spa_container "$rollback_image" "$rollback_sha"; then
    log "ROLLBACK_STATUS=FAILED reason='failed to start previous container image=${rollback_image}'"
    return 1
  fi

  if poll_container_health "$CONTAINER_NAME"; then
    log "ROLLBACK_STATUS=SUCCESS restored_image=${rollback_image} restored_sha=${rollback_sha}"
    return 0
  fi

  log "ROLLBACK_STATUS=FAILED reason='health check failed after restoring image=${rollback_image}'"
  return 1
}

deploy_spa_container() {
  local image_tag="$1"
  local release_dir="$2"

  run_docker network inspect "$DOCKER_NETWORK" >/dev/null 2>&1 \
    || die "required docker network not found: ${DOCKER_NETWORK}"

  capture_previous_state

  # Pre-cutover canary verification (zero live downtime if candidate fails startup/HTTP check)
  CANARY_CONTAINER="${CONTAINER_NAME}-canary-$$"
  log "starting pre-cutover canary container=${CANARY_CONTAINER} image=${image_tag}"
  if ! run_docker run -d \
    --name "$CANARY_CONTAINER" \
    --network "$DOCKER_NETWORK" \
    --label traefik.enable=false \
    "$image_tag" >/dev/null; then
    die "canary container failed to start; live container ${CONTAINER_NAME} was NOT touched"
  fi

  if ! poll_container_health "$CANARY_CONTAINER"; then
    die "canary health check failed; live container ${CONTAINER_NAME} was NOT touched"
  fi

  run_docker rm -f "$CANARY_CONTAINER" >/dev/null 2>&1 || true
  CANARY_CONTAINER=""
  log "pre-cutover canary healthy; proceeding with controlled cutover"

  # Controlled container replacement with automatic rollback on failure
  if ! start_spa_container "$image_tag" "$EXPECTED_SHA"; then
    rollback_container "docker run failed for ${image_tag}" || true
    die "cutover failed while starting ${CONTAINER_NAME}"
  fi

  if ! poll_container_health "$CONTAINER_NAME"; then
    rollback_container "post-cutover health check failed for ${image_tag}" || true
    die "post-cutover health check failed for ${CONTAINER_NAME}"
  fi

  if ! verify_container_config "$image_tag" "$EXPECTED_SHA"; then
    rollback_container "post-cutover config verification failed for ${image_tag}" || true
    die "post-cutover config verification failed for ${CONTAINER_NAME}"
  fi

  mkdir -p "$APP_ROOT"
  ln -sfn "$release_dir" "${APP_ROOT}/current"
  CURRENT_SYMLINK_ADVANCED=1

  log "DEPLOY_STATUS=SUCCESS container=${CONTAINER_NAME} image=${image_tag} previous_image=${PREV_IMAGE:-<none>} routing_host=${ROUTING_HOST} expected_sha=${EXPECTED_SHA} vite_api_url=${VITE_API_URL} current=${release_dir} rollback_ready=$([[ -n "$PREV_IMAGE" || -n "$PREV_IMAGE_ID" ]] && echo true || echo false)"
}

main() {
  trap cleanup_on_exit EXIT
  parse_args "$@"
  validate_args
  resolve_docker_sudo
  verify_package_integrity
  RELEASE_DIR=""
  extract_and_validate_release
  BUILT_IMAGE_TAG=""
  build_spa_image "$RELEASE_DIR"

  if [[ "$DEPLOY_MODE" == "deploy" ]]; then
    deploy_spa_container "$BUILT_IMAGE_TAG" "$RELEASE_DIR"
  else
    log "build-only complete: image=${BUILT_IMAGE_TAG} expected_sha=${EXPECTED_SHA} release_dir=${RELEASE_DIR}"
  fi

  BUILD_SUCCEEDED=1
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
