#!/usr/bin/env bash
# Package a clean git commit archive, upload to ag-vm101 (/opt/gosme-hosting),
# and run gosme-studio-app-deploy.sh for https://app.gosme.my.
#
# Usage:
#   ./gosme-studio-app-deploy-remote.sh [COMMIT_SHA] [--dry-run]
#   ./gosme-studio-app-deploy-remote.sh --rollback <ROLLBACK_IMAGE_TAG> [--dry-run]
#
# Host target defaults to SSH alias `ag-vm101` (51.79.170.224).
# Override with GOSME_VM101_SSH_TARGET or GOSME_VM101_SSH_HOST + GOSME_VM101_SSH_USER (+ optional GOSME_VM101_SSH_KEY).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
VW_SITE="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
REMOTE_DEPLOY_LOCAL="${SCRIPT_DIR}/gosme-studio-app-deploy.sh"
HOSTING_DIR="${GOSME_HOSTING_DIR:-/opt/gosme-hosting}"

log() { echo "[gosme-studio-remote] $*"; }
die() { echo "[gosme-studio-remote] ERROR: $*" >&2; exit 1; }

DRY_RUN=0
MODE="deploy"
COMMIT=""
ROLLBACK_TAG=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --rollback)
      MODE="rollback"
      ROLLBACK_TAG="${2:-}"
      [[ -n "$ROLLBACK_TAG" ]] || die "missing tag after --rollback"
      shift 2
      ;;
    -h|--help)
      sed -n '2,10p' "$0"
      exit 0
      ;;
    *)
      if [[ -z "$COMMIT" ]]; then
        COMMIT="$1"
        shift
      else
        die "unexpected argument: $1"
      fi
      ;;
  esac
done

# Resolve SSH target and fail closed against ag-coolify (51.79.159.241)
if [[ -n "${GOSME_VM101_SSH_TARGET:-}" ]]; then
  SSH_TARGET="$GOSME_VM101_SSH_TARGET"
elif [[ -n "${GOSME_VM101_SSH_HOST:-}" ]]; then
  SSH_TARGET="${GOSME_VM101_SSH_USER:-admin}@${GOSME_VM101_SSH_HOST}"
else
  SSH_TARGET="ag-vm101"
fi

if [[ "$SSH_TARGET" == *"ag-coolify"* ]] || [[ "$SSH_TARGET" == *"51.79.159.241"* ]]; then
  die "refusing to deploy app.gosme.my to ag-coolify (51.79.159.241); public DNS points to ag-vm101 (51.79.170.224)"
fi

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15)
if [[ -n "${GOSME_VM101_SSH_KEY:-}" ]]; then
  SSH_OPTS+=(-i "$GOSME_VM101_SSH_KEY" -o IdentitiesOnly=yes)
fi

if [[ "$MODE" == "rollback" ]]; then
  [[ "$ROLLBACK_TAG" =~ ^[A-Za-z0-9._:/-]+$ ]] || die "invalid rollback image tag: ${ROLLBACK_TAG}"
  REMOTE_SCRIPT="/tmp/gosme-studio-app-deploy-$$.sh"
  printf -v remote_cmd 'chmod +x %q && GOSME_HOSTING_DIR=%q bash %q --rollback %q; rc=$?; rm -f %q; exit $rc' \
    "$REMOTE_SCRIPT" "$HOSTING_DIR" "$REMOTE_SCRIPT" "$ROLLBACK_TAG" "$REMOTE_SCRIPT"
  if ((DRY_RUN)); then
    log "DRY_RUN rollback target=${SSH_TARGET} tag=${ROLLBACK_TAG}"
    log "DRY_RUN cmd: ${remote_cmd}"
    exit 0
  fi
  scp "${SSH_OPTS[@]}" "$REMOTE_DEPLOY_LOCAL" "${SSH_TARGET}:${REMOTE_SCRIPT}"
  ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "$remote_cmd"
  exit 0
fi

if [[ -z "$COMMIT" ]]; then
  COMMIT="$(git -C "$VW_SITE" rev-parse HEAD)"
fi
[[ "$COMMIT" =~ ^[0-9a-f]{7,40}$ ]] || die "invalid commit SHA: ${COMMIT}"
COMMIT="$(git -C "$VW_SITE" rev-parse --verify "${COMMIT}^{commit}")"
SHORT_SHA="${COMMIT:0:7}"

BUILD_TAR="$(mktemp "/tmp/vw-src-${SHORT_SHA}.XXXXXX.tar.gz")"
trap 'rm -f "$BUILD_TAR"' EXIT

log "archiving clean git commit=${COMMIT} (untracked files excluded)"
git -C "$VW_SITE" archive --format=tar.gz -o "$BUILD_TAR" "$COMMIT"

REMOTE_TAR="/tmp/vw-src-gosme-studio-${SHORT_SHA}-$$.tar.gz"
REMOTE_SCRIPT="/tmp/gosme-studio-app-deploy-${SHORT_SHA}-$$.sh"
printf -v remote_cmd 'chmod +x %q && GOSME_HOSTING_DIR=%q bash %q %q %q; rc=$?; rm -f %q %q; exit $rc' \
  "$REMOTE_SCRIPT" "$HOSTING_DIR" "$REMOTE_SCRIPT" "$COMMIT" "$REMOTE_TAR" "$REMOTE_TAR" "$REMOTE_SCRIPT"

if ((DRY_RUN)); then
  log "DRY_RUN deploy target=${SSH_TARGET} commit=${COMMIT} archive=${BUILD_TAR}"
  log "DRY_RUN cmd: ${remote_cmd}"
  exit 0
fi

log "uploading archive + remote deploy script to ${SSH_TARGET}"
scp "${SSH_OPTS[@]}" "$BUILD_TAR" "${SSH_TARGET}:${REMOTE_TAR}"
scp "${SSH_OPTS[@]}" "$REMOTE_DEPLOY_LOCAL" "${SSH_TARGET}:${REMOTE_SCRIPT}"

log "executing remote deploy on ${SSH_TARGET} (${HOSTING_DIR})"
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "$remote_cmd"

log "done — verify with GOSME_SAAS_HOST=https://app.gosme.my ./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh"
