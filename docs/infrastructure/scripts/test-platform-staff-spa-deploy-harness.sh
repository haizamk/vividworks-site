#!/usr/bin/env bash
# SPA-01 + SPA-02 mocked deployment harness — no real SSH, SCP, Docker daemon, or VPS contact.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
LOCAL_SCRIPT="$ROOT/docs/infrastructure/scripts/deploy-prod-platform-staff-spa.sh"
REMOTE_SCRIPT="$ROOT/docs/infrastructure/scripts/gosme-platform-staff-spa-remote-deploy.sh"
CANONICAL_DOCKERFILE="docs/infrastructure/platform-staff-spa/Dockerfile"
INVALID_DOCKERFILE="deploy/platform-staff/Dockerfile"
CANONICAL_NGINX="docs/infrastructure/platform-staff-spa/nginx.conf"

pass=0
fail=0
skip=0

pass_test() {
  echo "PASS $1"
  pass=$((pass + 1))
}

fail_test() {
  echo "FAIL $1"
  fail=$((fail + 1))
}

skip_test() {
  echo "SKIP $1"
  skip=$((skip + 1))
}

HARNESS_TMP="$(mktemp -d)"
cleanup() {
  rm -rf "$HARNESS_TMP"
}
trap cleanup EXIT

SAFE_PATH_DIR="$HARNESS_TMP/safe-bin"
MOCK_BIN="$HARNESS_TMP/mock-bin"
MOCK_REMOTE_HOME="$HARNESS_TMP/remote-home"
MOCK_REMOTE_TMP="$HARNESS_TMP/remote-tmp"
MOCK_RELEASES_DIR="$HARNESS_TMP/remote-releases"
MOCK_AUDIT_LOG="$HARNESS_TMP/mock-audit.log"
DOCKER_CALLS_LOG="$HARNESS_TMP/docker-calls.log"
DOCKER_LAST_ARGV_FILE="$HARNESS_TMP/docker-last-argv.txt"
MOCK_DOCKER_STATE_DIR="$HARNESS_TMP/mock-docker-state"
TEMP_REPO="$HARNESS_TMP/temp-repo"
REAL_TMP_BASE="$HARNESS_TMP/local-tmpdir"

mkdir -p "$SAFE_PATH_DIR" "$MOCK_BIN" "$MOCK_REMOTE_HOME/bin" "$MOCK_REMOTE_TMP" "$MOCK_RELEASES_DIR" "$REAL_TMP_BASE" "$MOCK_DOCKER_STATE_DIR"
: >"$MOCK_AUDIT_LOG"
: >"$DOCKER_CALLS_LOG"
: >"$DOCKER_LAST_ARGV_FILE"

# Build restricted PATH containing ONLY safe local utilities (no real ssh/scp/docker/sudo/curl/wget).
for tool in \
  bash sh env git tar gzip sha256sum shasum mktemp mkdir rm cp chmod cat head tail \
  awk sed grep dirname basename pwd date python3 dd tr wc readlink find ln touch ls strings; do
  if resolved="$(command -v "$tool" 2>/dev/null)"; then
    ln -sf "$resolved" "$SAFE_PATH_DIR/$tool"
  fi
done

# Mock write-ssh-key.sh (never reads or validates a real private key)
cat >"$MOCK_BIN/write-ssh-key.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
dest="$1"
printf 'MOCK-SSH-KEY-NOT-REAL\n' >"$dest"
chmod 600 "$dest"
printf 'KEY_WRITER dest=%s\n' "$dest" >>"${MOCK_AUDIT_LOG:?}"
EOF
chmod +x "$MOCK_BIN/write-ssh-key.sh"

# Mock ssh: only permits mock-host.invalid, executes command locally in sandboxed HOME
cat >"$MOCK_BIN/ssh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
printf 'SSH %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
args=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    -i | -o)
      shift 2
      ;;
    -T)
      shift
      ;;
    --)
      shift
      break
      ;;
    -*)
      shift
      ;;
    *)
      args+=("$1")
      shift
      ;;
  esac
done

target="${args[0]:-}"
if [[ "$target" != "mock-user@mock-host.invalid" ]]; then
  printf 'FORBIDDEN_SSH_TARGET %s\n' "$target" >>"${MOCK_AUDIT_LOG:?}"
  echo "ERROR: mock ssh refused unexpected target: $target" >&2
  exit 99
fi

shift_cmd=""
if [[ "${#args[@]}" -gt 1 ]]; then
  shift_cmd="${args[*]:1}"
fi

if [[ -z "$shift_cmd" ]]; then
  echo "ERROR: mock ssh received empty remote command" >&2
  exit 98
fi

HOME="${MOCK_REMOTE_HOME:?}" \
  PLATFORM_STAFF_DOCKER_BIN="${MOCK_BIN:?}/docker" \
  PLATFORM_STAFF_RELEASES_DIR="${MOCK_RELEASES_DIR:?}" \
  MOCK_DOCKER_FAIL="${MOCK_DOCKER_FAIL:-0}" \
  MOCK_ALLOW_DEPLOY_OPS="${MOCK_ALLOW_DEPLOY_OPS:-0}" \
  MOCK_CANARY_FAIL="${MOCK_CANARY_FAIL:-0}" \
  MOCK_LIVE_HEALTH_FAIL="${MOCK_LIVE_HEALTH_FAIL:-0}" \
  MOCK_DOCKER_STATE_DIR="${MOCK_DOCKER_STATE_DIR:?}" \
  DOCKER_LAST_ARGV_FILE="${DOCKER_LAST_ARGV_FILE:?}" \
  bash -c "$shift_cmd"
EOF
chmod +x "$MOCK_BIN/ssh"

# Mock scp: only permits mock-host.invalid, copies locally to mock remote dirs
cat >"$MOCK_BIN/scp" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
printf 'SCP %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
args=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    -i | -o)
      shift 2
      ;;
    -*)
      shift
      ;;
    *)
      args+=("$1")
      shift
      ;;
  esac
done

if [[ "${#args[@]}" -ne 2 ]]; then
  echo "ERROR: mock scp expected src and dest, got ${#args[@]}" >&2
  exit 98
fi

src="${args[0]}"
dest="${args[1]}"
host_part="${dest%%:*}"
path_part="${dest#*:}"

if [[ "$host_part" != "mock-user@mock-host.invalid" ]]; then
  printf 'FORBIDDEN_SCP_TARGET %s\n' "$host_part" >>"${MOCK_AUDIT_LOG:?}"
  echo "ERROR: mock scp refused unexpected target: $host_part" >&2
  exit 99
fi

if [[ "$path_part" == "~/"* ]]; then
  local_dest="${MOCK_REMOTE_HOME:?}/${path_part#~/}"
else
  local_dest="$path_part"
fi

mkdir -p "$(dirname "$local_dest")"
cp "$src" "$local_dest"
EOF
chmod +x "$MOCK_BIN/scp"

# Mock docker:
# - In build-only mode (MOCK_ALLOW_DEPLOY_OPS!=1): strictly permits ONLY `build`.
# - In deploy mode (MOCK_ALLOW_DEPLOY_OPS=1): simulates stateful network/inspect/run/exec/rm
#   ONLY for vividworks-platform-staff and vividworks-platform-staff-canary-*.
# - ALWAYS forbids rmi/image/system/prune/volume and any other container name.
cat >"$MOCK_BIN/docker" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
subcmd="${1:-}"
state_dir="${MOCK_DOCKER_STATE_DIR:?}"
printf 'DOCKER subcmd=%s cwd=%s argv=%s\n' "$subcmd" "$(pwd)" "$*" >>"${MOCK_AUDIT_LOG:?}"

case "$subcmd" in
  build)
    : >"${DOCKER_LAST_ARGV_FILE:?}"
    for arg in "$@"; do
      printf '%s\n' "$arg" >>"${DOCKER_LAST_ARGV_FILE:?}"
    done
    printf 'CWD=%s|ARGS=%s\n' "$(pwd)" "$*" >>"${DOCKER_CALLS_LOG:?}"
    if [[ "${MOCK_DOCKER_FAIL:-0}" == "1" ]]; then
      echo "simulated docker build failure" >&2
      exit 1
    fi
    exit 0
    ;;
  rmi | image | system | prune | volume)
    printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
    echo "ERROR: forbidden docker subcommand: $subcmd" >&2
    exit 99
    ;;
esac

if [[ "${MOCK_ALLOW_DEPLOY_OPS:-0}" != "1" ]]; then
  printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
  echo "ERROR: non-build docker subcommand outside deploy mode: $subcmd" >&2
  exit 99
fi

is_allowed_container() {
  local name="$1"
  [[ "$name" == "vividworks-platform-staff" || "$name" == vividworks-platform-staff-canary-* ]]
}

case "$subcmd" in
  network)
    if [[ "${2:-}" == "inspect" && "${3:-}" == "coolify" ]]; then
      exit 0
    fi
    exit 1
    ;;
  inspect)
    cname="${2:-}"
    if ! is_allowed_container "$cname"; then
      printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
      exit 99
    fi
    cfile="${state_dir}/${cname}.env"
    [[ -f "$cfile" ]] || exit 1
    # shellcheck disable=SC1090
    source "$cfile"
    fmt="${4:-}"
    if [[ "${3:-}" == "--format" ]]; then
      case "$fmt" in
        "{{.Config.Image}}") printf '%s\n' "${MOCK_C_IMAGE:-}" ;;
        "{{.Image}}") printf '%s\n' "${MOCK_C_IMAGE_ID:-sha256:mockprev}" ;;
        '{{index .Config.Labels "vividworks.git.sha"}}') printf '%s\n' "${MOCK_C_SHA:-}" ;;
        '{{.Config.Image}}|{{index .Config.Labels "vividworks.git.sha"}}|{{index .Config.Labels "traefik.http.routers.vw-platform-staff-https.rule"}}')
          printf '%s|%s|%s\n' "${MOCK_C_IMAGE:-}" "${MOCK_C_SHA:-}" "${MOCK_C_RULE:-}"
          ;;
        *) printf '%s\n' "${MOCK_C_IMAGE:-}" ;;
      esac
    fi
    exit 0
    ;;
  rm)
    cname="${3:-}"
    if ! is_allowed_container "$cname"; then
      printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
      exit 99
    fi
    printf 'DOCKER_RM %s\n' "$cname" >>"${state_dir}/events.log"
    rm -f "${state_dir}/${cname}.env"
    exit 0
    ;;
  run)
    shift 2 || true
    cname=""
    csha=""
    crule=""
    prev=""
    last=""
    for arg in "$@"; do
      if [[ "$prev" == "--name" ]]; then cname="$arg"; fi
      if [[ "$prev" == "--label" && "$arg" == vividworks.git.sha=* ]]; then csha="${arg#vividworks.git.sha=}"; fi
      if [[ "$prev" == "--label" && "$arg" == traefik.http.routers.vw-platform-staff-https.rule=* ]]; then crule="${arg#traefik.http.routers.vw-platform-staff-https.rule=}"; fi
      prev="$arg"
      last="$arg"
    done
    if ! is_allowed_container "$cname"; then
      printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
      exit 99
    fi
    {
      printf 'MOCK_C_IMAGE=%q\n' "$last"
      printf 'MOCK_C_IMAGE_ID=%q\n' "sha256:mock-${last##*:}"
      printf 'MOCK_C_SHA=%q\n' "$csha"
      printf 'MOCK_C_RULE=%q\n' "$crule"
    } >"${state_dir}/${cname}.env"
    printf 'DOCKER_RUN name=%s image=%s rule=%s\n' "$cname" "$last" "$crule" >>"${state_dir}/events.log"
    echo "mock-container-id-${cname}"
    exit 0
    ;;
  exec)
    cname="${2:-}"
    if ! is_allowed_container "$cname"; then
      printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
      exit 99
    fi
    cfile="${state_dir}/${cname}.env"
    [[ -f "$cfile" ]] || exit 1
    # shellcheck disable=SC1090
    source "$cfile"
    if [[ "$cname" == vividworks-platform-staff-canary-* ]]; then
      [[ "${MOCK_CANARY_FAIL:-0}" == "1" ]] && exit 1
      exit 0
    fi
    if [[ "${MOCK_LIVE_HEALTH_FAIL:-0}" == "1" && "${MOCK_C_IMAGE:-}" == *:sha-* ]]; then
      exit 1
    fi
    exit 0
    ;;
  *)
    printf 'FORBIDDEN_DOCKER_CMD %s\n' "$*" >>"${MOCK_AUDIT_LOG:?}"
    echo "ERROR: unsupported docker subcommand: $subcmd" >&2
    exit 99
    ;;
esac
EOF
chmod +x "$MOCK_BIN/docker"

# Trap unexpected external commands
for forbidden in sudo curl wget; do
  cat >"$MOCK_BIN/$forbidden" <<EOF
#!/usr/bin/env bash
printf 'UNEXPECTED_EXTERNAL_CMD %s %s\n' "$forbidden" "\$*" >>"\${MOCK_AUDIT_LOG:?}"
echo "ERROR: unexpected external command invoked: $forbidden" >&2
exit 99
EOF
  chmod +x "$MOCK_BIN/$forbidden"
done

export MOCK_BIN MOCK_REMOTE_HOME MOCK_REMOTE_TMP MOCK_RELEASES_DIR MOCK_AUDIT_LOG DOCKER_CALLS_LOG DOCKER_LAST_ARGV_FILE MOCK_DOCKER_STATE_DIR

# Helper to run commands with strictly isolated PATH and temp dir
run_isolated() {
  env -i \
    PATH="$MOCK_BIN:$SAFE_PATH_DIR" \
    HOME="$MOCK_REMOTE_HOME" \
    TMPDIR="$REAL_TMP_BASE" \
    MOCK_BIN="$MOCK_BIN" \
    MOCK_REMOTE_HOME="$MOCK_REMOTE_HOME" \
    MOCK_REMOTE_TMP="$MOCK_REMOTE_TMP" \
    MOCK_RELEASES_DIR="$MOCK_RELEASES_DIR" \
    MOCK_AUDIT_LOG="$MOCK_AUDIT_LOG" \
    DOCKER_CALLS_LOG="$DOCKER_CALLS_LOG" \
    DOCKER_LAST_ARGV_FILE="$DOCKER_LAST_ARGV_FILE" \
    MOCK_DOCKER_STATE_DIR="$MOCK_DOCKER_STATE_DIR" \
    "$@"
}

# Build synthetic isolated git repository with 2 commits + untracked sensitive/legacy files
mkdir -p "$TEMP_REPO/docs/infrastructure/scripts" \
         "$TEMP_REPO/docs/infrastructure/platform-staff-spa" \
         "$TEMP_REPO/platform-staff/src"

cp "$LOCAL_SCRIPT" "$TEMP_REPO/docs/infrastructure/scripts/deploy-prod-platform-staff-spa.sh"
cp "$REMOTE_SCRIPT" "$TEMP_REPO/docs/infrastructure/scripts/gosme-platform-staff-spa-remote-deploy.sh"
cp "$ROOT/$CANONICAL_DOCKERFILE" "$TEMP_REPO/$CANONICAL_DOCKERFILE"
cp "$ROOT/$CANONICAL_NGINX" "$TEMP_REPO/$CANONICAL_NGINX"
chmod +x "$TEMP_REPO/docs/infrastructure/scripts/deploy-prod-platform-staff-spa.sh" \
         "$TEMP_REPO/docs/infrastructure/scripts/gosme-platform-staff-spa-remote-deploy.sh"

printf '{"name":"platform-staff-test","private":true}\n' >"$TEMP_REPO/platform-staff/package.json"
printf '{"name":"platform-staff-test","lockfileVersion":3}\n' >"$TEMP_REPO/platform-staff/package-lock.json"
printf '<!doctype html><html><body>SPA</body></html>\n' >"$TEMP_REPO/platform-staff/index.html"
printf 'export default {};\n' >"$TEMP_REPO/platform-staff/vite.config.ts"
printf 'export const app = "ok";\n' >"$TEMP_REPO/platform-staff/src/main.tsx"
printf 'commit=one\n' >"$TEMP_REPO/platform-staff/src/commit-marker.txt"

git -C "$TEMP_REPO" init -q
git -C "$TEMP_REPO" config user.email "spa-harness@test.invalid"
git -C "$TEMP_REPO" config user.name "spa-harness"
git -C "$TEMP_REPO" add -A
git -C "$TEMP_REPO" commit -qm "commit one"
SHA1="$(git -C "$TEMP_REPO" rev-parse HEAD)"

printf 'commit=two\n' >"$TEMP_REPO/platform-staff/src/commit-marker.txt"
git -C "$TEMP_REPO" add platform-staff/src/commit-marker.txt
git -C "$TEMP_REPO" commit -qm "commit two"
SHA2="$(git -C "$TEMP_REPO" rev-parse HEAD)"

# Synthetic untracked files (MUST NEVER enter git archive package)
printf 'should-never-be-packaged\n' >"$TEMP_REPO/untracked-working-file.txt"
printf 'SECRET_TEST_VALUE=do-not-package\n' >"$TEMP_REPO/.env"
printf 'VITE_SECRET=do-not-package\n' >"$TEMP_REPO/platform-staff/.env"

PREEXISTING_LARAVEL_UNTRACKED=(
  "laravel/app/Http/Controllers/Api/MediaLibraryController.php"
  "laravel/app/Models/MediaAsset.php"
  "laravel/app/Services/PayPalGracePeriodService.php"
  "laravel/app/Services/WebpImageCompressor.php"
  "laravel/database/migrations/2026_12_20_210000_create_media_assets_table.php"
  "laravel/database/migrations/2026_12_20_211000_add_grace_period_to_billing_subscriptions.php"
)
for rel in "${PREEXISTING_LARAVEL_UNTRACKED[@]}"; do
  mkdir -p "$TEMP_REPO/$(dirname "$rel")"
  printf '<?php // untracked fixture %s\n' "$rel" >"$TEMP_REPO/$rel"
done

mkdir -p "$TEMP_REPO/docs/audits"
printf '# Untracked Audit Report Fixture\n' >"$TEMP_REPO/docs/audits/GOSME-PHASE-K-TEST-UNTRACKED-AUDIT.md"

run_local_deploy() {
  local target_repo="$1"
  shift
  run_isolated \
    env \
    PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
    PLATFORM_STAFF_SSH_USER="mock-user" \
    PLATFORM_STAFF_SSH_KEY="mock-key-value" \
    PLATFORM_STAFF_REPO_ROOT="$target_repo" \
    PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
    PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
    PLATFORM_STAFF_REMOTE_STAGING_DIR="$MOCK_REMOTE_TMP" \
    PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
    bash "$LOCAL_SCRIPT" "$@"
}

echo "=== Group A: Source Package Safety ==="
: >"$DOCKER_CALLS_LOG"
rm -rf "$MOCK_RELEASES_DIR"/* "$MOCK_REMOTE_TMP"/* "$REAL_TMP_BASE"/*
if run_local_deploy "$TEMP_REPO" "$SHA2" >"$HARNESS_TMP/deploy-sha2.log" 2>&1; then
  rel_sha2="$(find "$MOCK_RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA2}.*" | head -n 1)"
  if [[ -n "$rel_sha2" && -f "$rel_sha2/platform-staff/src/commit-marker.txt" && -f "$rel_sha2/$CANONICAL_DOCKERFILE" ]] \
    && [[ "$(cat "$rel_sha2/platform-staff/src/commit-marker.txt")" == "commit=two" ]]; then
    pass_test "A1 committed files included in extracted release ($SHA2)"
  else
    fail_test "A1 committed files missing or wrong content in extracted release"
  fi

  if [[ ! -e "$rel_sha2/untracked-working-file.txt" ]]; then
    pass_test "A2 untracked working-tree file excluded"
  else
    fail_test "A2 untracked working-tree file leaked into release"
  fi

  if [[ ! -e "$rel_sha2/.env" && ! -e "$rel_sha2/platform-staff/.env" ]]; then
    pass_test "A3 local .env files excluded"
  else
    fail_test "A3 local .env file leaked into release"
  fi

  laravel_leak=0
  for rel in "${PREEXISTING_LARAVEL_UNTRACKED[@]}"; do
    if [[ -e "$rel_sha2/$rel" ]]; then
      laravel_leak=1
    fi
  done
  if [[ "$laravel_leak" -eq 0 ]]; then
    pass_test "A4 all 6 synthetic untracked Laravel files excluded in end-to-end release"
  else
    fail_test "A4 untracked Laravel file leaked into release"
  fi

  if [[ ! -e "$rel_sha2/docs/audits/GOSME-PHASE-K-TEST-UNTRACKED-AUDIT.md" ]]; then
    pass_test "A5 synthetic untracked audit report excluded in end-to-end release"
  else
    fail_test "A5 synthetic untracked audit report leaked into release"
  fi
else
  cat "$HARNESS_TMP/deploy-sha2.log"
  fail_test "A1 end-to-end mocked deploy failed for SHA2"
fi

# Read-only check against real repository HEAD for existing pre-existing untracked files
REAL_HEAD="$(git -C "$ROOT" rev-parse HEAD)"
REAL_ARCH="$HARNESS_TMP/real-head.tar.gz"
git -C "$ROOT" archive --format=tar.gz --output="$REAL_ARCH" "$REAL_HEAD"
tar -tzf "$REAL_ARCH" >"$HARNESS_TMP/real-head-files.txt"

real_laravel_present=0
real_laravel_leaked=0
for rel in "${PREEXISTING_LARAVEL_UNTRACKED[@]}"; do
  if [[ -e "$ROOT/$rel" ]]; then
    real_laravel_present=$((real_laravel_present + 1))
    if grep -Fxq "$rel" "$HARNESS_TMP/real-head-files.txt"; then
      real_laravel_leaked=1
    fi
  fi
done
if [[ "$real_laravel_present" -gt 0 ]]; then
  if [[ "$real_laravel_leaked" -eq 0 ]]; then
    pass_test "A4b real repo read-only git archive excludes $real_laravel_present/6 pre-existing untracked Laravel files"
  else
    fail_test "A4b real repo git archive leaked pre-existing untracked Laravel file"
  fi
else
  skip_test "A4b real repo has no pre-existing untracked Laravel files (CI checkout)"
fi

mapfile -t real_audit_untracked < <(git -C "$ROOT" ls-files --others --exclude-standard -- docs/audits/)
if [[ "${#real_audit_untracked[@]}" -gt 0 ]]; then
  real_audit_leaked=0
  for rel in "${real_audit_untracked[@]}"; do
    if grep -Fxq "$rel" "$HARNESS_TMP/real-head-files.txt"; then
      real_audit_leaked=1
    fi
  done
  if [[ "$real_audit_leaked" -eq 0 ]]; then
    pass_test "A5b real repo read-only git archive excludes all ${#real_audit_untracked[@]} untracked docs/audits files"
  else
    fail_test "A5b real repo git archive leaked untracked docs/audits file"
  fi
else
  skip_test "A5b real repo has no untracked docs/audits files (CI checkout)"
fi

# A6: Reject missing/invalid/short/symbolic/non-existent SHA
a6_fail=0
for bad_case in "MISSING" "${SHA2:0:7}" "HEAD" "main" "not-a-sha" "0000000000000000000000000000000000000000"; do
  if [[ "$bad_case" == "MISSING" ]]; then
    if run_local_deploy "$TEMP_REPO" >/dev/null 2>&1; then
      a6_fail=1
      echo "  unexpected accept for <missing>"
    fi
  else
    if run_local_deploy "$TEMP_REPO" "$bad_case" >/dev/null 2>&1; then
      a6_fail=1
      echo "  unexpected accept for '$bad_case'"
    fi
  fi
done
if [[ "$a6_fail" -eq 0 ]]; then
  pass_test "A6 missing, short, HEAD, main, invalid, and non-existent SHAs rejected"
else
  fail_test "A6 one or more invalid SHA inputs were accepted"
fi

# A7: Failed git archive exits non-zero and never falls back to working-tree tar
FAIL_GIT_WRAP="$HARNESS_TMP/fail-git.sh"
cat >"$FAIL_GIT_WRAP" <<EOF
#!/usr/bin/env bash
for arg in "\$@"; do
  if [[ "\$arg" == "archive" ]]; then
    echo "simulated git archive failure" >&2
    exit 42
  fi
done
exec "$SAFE_PATH_DIR/git" "\$@"
EOF
chmod +x "$FAIL_GIT_WRAP"

docker_calls_before="$(wc -l <"$DOCKER_CALLS_LOG")"
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_GIT_BIN="$FAIL_GIT_WRAP" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$MOCK_REMOTE_TMP" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  fail_test "A7 expected non-zero exit when git archive fails"
else
  docker_calls_after="$(wc -l <"$DOCKER_CALLS_LOG")"
  if [[ "$docker_calls_after" -eq "$docker_calls_before" ]]; then
    pass_test "A7 failed git archive exits non-zero with zero fallback or docker calls"
  else
    fail_test "A7 docker was called despite failed git archive"
  fi
fi

echo "=== Group B: Dockerfile Contract ==="
docker_line_sha2="$(tail -n 1 "$DOCKER_CALLS_LOG")"
if [[ "$docker_line_sha2" == *"-f ${CANONICAL_DOCKERFILE}"* ]] && [[ "$docker_line_sha2" != *"${INVALID_DOCKERFILE}"* ]]; then
  pass_test "B1 canonical Dockerfile path used in docker build"
else
  fail_test "B1 unexpected Dockerfile path in docker build: $docker_line_sha2"
fi

docker_cwd="${docker_line_sha2#CWD=}"
docker_cwd="${docker_cwd%%|ARGS=*}"
if [[ "$docker_line_sha2" == *"${rel_sha2}" && "$docker_cwd" == "$rel_sha2" && -d "$docker_cwd/platform-staff" && -f "$docker_cwd/$CANONICAL_DOCKERFILE" ]]; then
  pass_test "B2 repository root used as docker build context"
else
  fail_test "B2 unexpected docker build context: $docker_line_sha2"
fi

# Helper to create a valid archive from temp repo commit for direct remote-script tests
make_valid_archive() {
  local repo="$1"
  local commit="$2"
  local out="$3"
  git -C "$repo" archive --format=tar.gz --output="$out" "$commit"
  sha256sum "$out" | awk '{print $1}'
}

ARCH_SHA2="$HARNESS_TMP/direct-sha2.tar.gz"
SUM_SHA2="$(make_valid_archive "$TEMP_REPO" "$SHA2" "$ARCH_SHA2")"

# B3: Reject historical invalid Dockerfile path
docker_calls_before="$(wc -l <"$DOCKER_CALLS_LOG")"
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA2" \
    --package "$ARCH_SHA2" \
    --archive-sha256 "$SUM_SHA2" \
    --dockerfile "$INVALID_DOCKERFILE" >/dev/null 2>&1; then
  fail_test "B3 historical invalid Dockerfile path should be rejected"
else
  docker_calls_after="$(wc -l <"$DOCKER_CALLS_LOG")"
  if [[ "$docker_calls_after" -eq "$docker_calls_before" ]]; then
    pass_test "B3 historical invalid Dockerfile path rejected before docker build"
  else
    fail_test "B3 docker invoked despite invalid Dockerfile path"
  fi
fi

# B4: Missing Dockerfile commit causes non-zero exit (remote & local)
REPO_NO_DF="$HARNESS_TMP/repo-no-df"
cp -a "$TEMP_REPO" "$REPO_NO_DF"
git -C "$REPO_NO_DF" rm -q "$CANONICAL_DOCKERFILE"
git -C "$REPO_NO_DF" commit -qm "remove dockerfile"
SHA_NO_DF="$(git -C "$REPO_NO_DF" rev-parse HEAD)"
ARCH_NO_DF="$HARNESS_TMP/no-df.tar.gz"
SUM_NO_DF="$(make_valid_archive "$REPO_NO_DF" "$SHA_NO_DF" "$ARCH_NO_DF")"

docker_calls_before="$(wc -l <"$DOCKER_CALLS_LOG")"
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA_NO_DF" \
    --package "$ARCH_NO_DF" \
    --archive-sha256 "$SUM_NO_DF" >/dev/null 2>&1; then
  fail_test "B4 missing Dockerfile should cause remote script to fail"
elif run_local_deploy "$REPO_NO_DF" "$SHA_NO_DF" >/dev/null 2>&1; then
  fail_test "B4 missing Dockerfile should cause local script to fail"
else
  docker_calls_after="$(wc -l <"$DOCKER_CALLS_LOG")"
  if [[ "$docker_calls_after" -eq "$docker_calls_before" ]]; then
    pass_test "B4 missing Dockerfile fails closed in both remote and local scripts"
  else
    fail_test "B4 docker called despite missing Dockerfile"
  fi
fi

# B5: Missing required SPA source file causes remote script to fail before docker build
REPO_NO_SPA="$HARNESS_TMP/repo-no-spa"
cp -a "$TEMP_REPO" "$REPO_NO_SPA"
git -C "$REPO_NO_SPA" rm -q "platform-staff/index.html"
git -C "$REPO_NO_SPA" commit -qm "remove spa index"
SHA_NO_SPA="$(git -C "$REPO_NO_SPA" rev-parse HEAD)"
ARCH_NO_SPA="$HARNESS_TMP/no-spa.tar.gz"
SUM_NO_SPA="$(make_valid_archive "$REPO_NO_SPA" "$SHA_NO_SPA" "$ARCH_NO_SPA")"

docker_calls_before="$(wc -l <"$DOCKER_CALLS_LOG")"
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA_NO_SPA" \
    --package "$ARCH_NO_SPA" \
    --archive-sha256 "$SUM_NO_SPA" >/dev/null 2>&1; then
  fail_test "B5 missing required SPA source file should fail"
else
  docker_calls_after="$(wc -l <"$DOCKER_CALLS_LOG")"
  if [[ "$docker_calls_after" -eq "$docker_calls_before" ]]; then
    pass_test "B5 missing required SPA source file fails closed before docker build"
  else
    fail_test "B5 docker called despite missing SPA source file"
  fi
fi

# B6: Admin SPA nginx config forwards X-Forwarded-For (SPA-05)
if grep -Fq 'proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;' "$ROOT/$CANONICAL_NGINX"; then
  pass_test "B6 nginx.conf includes X-Forwarded-For forwarding header (SPA-05)"
else
  fail_test "B6 nginx.conf missing X-Forwarded-For forwarding header"
fi

echo "=== Group C: SHA Integrity ==="
if grep -Fq -- "--expected-sha '${SHA2}'" "$MOCK_AUDIT_LOG"; then
  pass_test "C1 requested full 40-char SHA reached remote script (properly quoted)"
else
  fail_test "C1 full SHA not observed in remote invocation audit log"
fi

# C2a: PAX commit SHA mismatch rejected
c2_fail=0
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA1" \
    --package "$ARCH_SHA2" \
    --archive-sha256 "$SUM_SHA2" >/dev/null 2>&1; then
  c2_fail=1
  echo "  unexpected accept for embedded SHA mismatch"
fi

# C2b: Archive SHA-256 mismatch rejected
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA2" \
    --package "$ARCH_SHA2" \
    --archive-sha256 "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" >/dev/null 2>&1; then
  c2_fail=1
  echo "  unexpected accept for archive sha256 mismatch"
fi

# C2c: Plain non-git-archive tarball without PAX header rejected
PLAIN_TAR="$HARNESS_TMP/plain.tar.gz"
tar -czf "$PLAIN_TAR" -C "$TEMP_REPO" platform-staff docs/infrastructure/platform-staff-spa
PLAIN_SUM="$(sha256sum "$PLAIN_TAR" | awk '{print $1}')"
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA2" \
    --package "$PLAIN_TAR" \
    --archive-sha256 "$PLAIN_SUM" >/dev/null 2>&1; then
  c2_fail=1
  echo "  unexpected accept for plain non-git-archive tarball"
fi

if [[ "$c2_fail" -eq 0 ]]; then
  pass_test "C2 remote script rejects embedded SHA mismatch, checksum mismatch, and plain tarballs"
else
  fail_test "C2 one or more integrity mismatch checks failed"
fi

if [[ "$docker_line_sha2" == *"--label org.opencontainers.image.revision=${SHA2}"* ]] \
  && [[ "$docker_line_sha2" == *"--label vividworks.git.sha=${SHA2}"* ]] \
  && [[ "$docker_line_sha2" == *"-t vividworks-platform-staff:sha-${SHA2}"* ]]; then
  pass_test "C3 docker build includes OCI revision label, compatibility label, and SHA tag"
else
  fail_test "C3 missing expected SHA labels/tag: $docker_line_sha2"
fi

# C4: Explicit SHA1 while HEAD is SHA2 must NOT substitute HEAD
rm -rf "$MOCK_RELEASES_DIR"/* "$MOCK_REMOTE_TMP"/*
if run_local_deploy "$TEMP_REPO" "$SHA1" >"$HARNESS_TMP/deploy-sha1.log" 2>&1; then
  rel_sha1="$(find "$MOCK_RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA1}.*" | head -n 1)"
  docker_line_sha1="$(tail -n 1 "$DOCKER_CALLS_LOG")"
  if [[ -n "$rel_sha1" && "$(cat "$rel_sha1/platform-staff/src/commit-marker.txt")" == "commit=one" ]] \
    && [[ "$docker_line_sha1" == *"-t vividworks-platform-staff:sha-${SHA1}"* ]] \
    && [[ "$docker_line_sha1" == *"--label org.opencontainers.image.revision=${SHA1}"* ]]; then
    pass_test "C4 explicit older SHA1 packaged/built without substituting HEAD ($SHA2)"
  else
    fail_test "C4 SHA1 build substituted or mismatched HEAD ($docker_line_sha1)"
  fi
else
  cat "$HARNESS_TMP/deploy-sha1.log"
  fail_test "C4 mocked deploy failed for explicit SHA1"
fi

echo "=== Group D: Mock Isolation ==="
if grep -q "51\.79\.159\.241" "$MOCK_AUDIT_LOG" || grep -q "FORBIDDEN_SSH_TARGET\|FORBIDDEN_SCP_TARGET" "$MOCK_AUDIT_LOG"; then
  fail_test "D1 real or forbidden SSH/SCP target contacted"
else
  pass_test "D1 zero real SSH/SCP connections attempted (mock-host.invalid only)"
fi

if grep -q "FORBIDDEN_DOCKER_CMD\|UNEXPECTED_EXTERNAL_CMD" "$MOCK_AUDIT_LOG"; then
  fail_test "D2 forbidden docker or unexpected external command invoked"
else
  pass_test "D2 zero forbidden docker subcommands or unexpected external commands"
fi

non_build_docker="$(grep '^DOCKER ' "$MOCK_AUDIT_LOG" | grep -v '^DOCKER subcmd=build ' || true)"
if [[ -z "$non_build_docker" ]]; then
  pass_test "D3 all docker invocations strictly limited to build (no rm/stop/run/restart/prune)"
else
  fail_test "D3 non-build docker call detected: $non_build_docker"
fi

leftover_local_tmp="$(find "$REAL_TMP_BASE" -mindepth 1 -maxdepth 1 | wc -l | awk '{print $1}')"
if [[ "$leftover_local_tmp" -eq 0 ]]; then
  pass_test "D4 local temporary packaging directories cleaned up by trap"
else
  fail_test "D4 leftover temp entries found in $REAL_TMP_BASE: $leftover_local_tmp"
fi

echo "=== Group E: Adversarial Quoting & Argument Integrity ==="
# E1: URL containing '&' and query string reaches docker build as one exact --build-arg value
QUERY_URL='https://api.example.invalid/platform?mode=admin&env=prod&k=1'
: >"$DOCKER_LAST_ARGV_FILE"
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  VITE_PLATFORM_STAFF_API_URL="$QUERY_URL" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$MOCK_REMOTE_TMP" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/e1.log" 2>&1; then
  if grep -Fxq "VITE_PLATFORM_STAFF_API_URL=${QUERY_URL}" "$DOCKER_LAST_ARGV_FILE"; then
    pass_test "E1 URL with '&' and query string arrived as one exact argument"
  else
    fail_test "E1 exact query URL missing in docker argv: $(cat "$DOCKER_LAST_ARGV_FILE")"
  fi
else
  cat "$HARNESS_TMP/e1.log"
  fail_test "E1 deploy failed with query string URL"
fi

# E2: Paths containing spaces (bin dir, staging dir, releases dir)
SPACE_BIN="$HARNESS_TMP/remote bin with spaces"
SPACE_TMP="$HARNESS_TMP/remote tmp with spaces"
SPACE_REL="$HARNESS_TMP/remote releases with spaces"
: >"$DOCKER_LAST_ARGV_FILE"
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$SPACE_BIN" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$SPACE_TMP" \
  PLATFORM_STAFF_RELEASES_DIR="$SPACE_REL" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/e2.log" 2>&1; then
  space_rel_created="$(find "$SPACE_REL" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA2}.*" | head -n 1)"
  last_docker_arg="$(tail -n 1 "$DOCKER_LAST_ARGV_FILE")"
  if [[ -n "$space_rel_created" && "$last_docker_arg" == "$space_rel_created" ]]; then
    pass_test "E2 spaced remote bin/staging/releases paths succeeded and preserved as single argv"
  else
    fail_test "E2 spaced release path mismatch (created='$space_rel_created' last_arg='$last_docker_arg')"
  fi
else
  cat "$HARNESS_TMP/e2.log"
  fail_test "E2 deploy failed with spaced remote paths"
fi

# E3: Adversarial URL with shell metacharacters, command substitution, backticks, single quotes, spaces
SENTINEL_SUB="$HARNESS_TMP/sentinel-sub"
SENTINEL_BT="$HARNESS_TMP/sentinel-bt"
SENTINEL_SEMI="$HARNESS_TMP/sentinel-semi"
rm -f "$SENTINEL_SUB" "$SENTINEL_BT" "$SENTINEL_SEMI"
ADV_URL="https://api.example.invalid/p?a=1&b=2;touch ${SENTINEL_SEMI};\$(touch ${SENTINEL_SUB});\`touch ${SENTINEL_BT}\`;x='q'"
: >"$DOCKER_LAST_ARGV_FILE"
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  VITE_PLATFORM_STAFF_API_URL="$ADV_URL" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$MOCK_REMOTE_TMP" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/e3.log" 2>&1; then
  if [[ ! -e "$SENTINEL_SUB" && ! -e "$SENTINEL_BT" && ! -e "$SENTINEL_SEMI" ]] \
    && grep -Fxq "VITE_PLATFORM_STAFF_API_URL=${ADV_URL}" "$DOCKER_LAST_ARGV_FILE"; then
    pass_test "E3 adversarial URL arrived verbatim as one arg with zero extra shell commands executed"
  else
    fail_test "E3 adversarial URL injection or arg splitting detected"
  fi
else
  cat "$HARNESS_TMP/e3.log"
  fail_test "E3 deploy failed unexpectedly on quoted adversarial URL"
fi

# E4: Adversarial PLATFORM_STAFF_IMAGE_REPO rejected by remote validate_args with zero injection or docker calls
SENTINEL_REPO="$HARNESS_TMP/sentinel-repo"
rm -f "$SENTINEL_REPO"
ADV_REPO="vividworks-platform-staff;touch ${SENTINEL_REPO}"
docker_calls_before="$(wc -l <"$DOCKER_CALLS_LOG")"
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_IMAGE_REPO="$ADV_REPO" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$MOCK_REMOTE_TMP" \
  PLATFORM_STAFF_RELEASES_DIR="$MOCK_RELEASES_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  fail_test "E4 adversarial image repo should have been rejected"
else
  docker_calls_after="$(wc -l <"$DOCKER_CALLS_LOG")"
  if [[ ! -e "$SENTINEL_REPO" && "$docker_calls_after" -eq "$docker_calls_before" ]]; then
    pass_test "E4 adversarial image repo safely quoted, rejected, and executed zero extra commands or docker builds"
  else
    fail_test "E4 sentinel created or docker called for adversarial image repo"
  fi
fi

echo "=== Group F: Remote Scoped Cleanup & Retention ==="
CLEANUP_REL_DIR="$HARNESS_TMP/cleanup-releases"
CLEANUP_STG_DIR="$HARNESS_TMP/cleanup-staging"
mkdir -p "$CLEANUP_REL_DIR/existing-other-release" "$CLEANUP_STG_DIR"
printf 'keep-other-release\n' >"$CLEANUP_REL_DIR/existing-other-release/keep.txt"
printf 'keep-unrelated-staging\n' >"$CLEANUP_STG_DIR/unrelated-file.txt"

# F1: Build failure cleans up ONLY current process release dir and staging archive
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  MOCK_DOCKER_FAIL="1" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$CLEANUP_STG_DIR" \
  PLATFORM_STAFF_RELEASES_DIR="$CLEANUP_REL_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/f1.log" 2>&1; then
  fail_test "F1 expected non-zero exit when docker build fails"
else
  f1_rel_left="$(find "$CLEANUP_REL_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA2}.*" | wc -l | awk '{print $1}')"
  f1_stg_left="$(find "$CLEANUP_STG_DIR" -mindepth 1 -maxdepth 1 -name "gosme-platform-staff-spa-${SHA2}-*.tar.gz" | wc -l | awk '{print $1}')"
  if [[ "$f1_rel_left" -eq 0 && "$f1_stg_left" -eq 0 \
    && -f "$CLEANUP_REL_DIR/existing-other-release/keep.txt" \
    && -f "$CLEANUP_STG_DIR/unrelated-file.txt" ]]; then
    pass_test "F1 build failure cleaned up only current release dir and staging archive (others preserved)"
  else
    fail_test "F1 scoped cleanup check failed (rel_left=$f1_rel_left stg_left=$f1_stg_left)"
  fi
fi

# F2: Extraction failure cleans up partial release dir and staging package copy
FAIL_TAR_WRAP="$HARNESS_TMP/fail-tar.sh"
cat >"$FAIL_TAR_WRAP" <<EOF
#!/usr/bin/env bash
set -euo pipefail
dest=""
prev=""
for arg in "\$@"; do
  if [[ "\$prev" == "-C" ]]; then dest="\$arg"; fi
  prev="\$arg"
done
if [[ -n "\$dest" && -d "\$dest" ]]; then
  printf 'partial-extract\n' >"\$dest/partial.txt"
fi
echo "simulated tar extract failure" >&2
exit 43
EOF
chmod +x "$FAIL_TAR_WRAP"

F2_PKG="$CLEANUP_STG_DIR/f2-extract-fail-package.tar.gz"
cp "$ARCH_SHA2" "$F2_PKG"
if run_isolated env \
  PLATFORM_STAFF_DOCKER_BIN="$MOCK_BIN/docker" \
  PLATFORM_STAFF_TAR_BIN="$FAIL_TAR_WRAP" \
  PLATFORM_STAFF_RELEASES_DIR="$CLEANUP_REL_DIR" \
  bash "$REMOTE_SCRIPT" \
    --expected-sha "$SHA2" \
    --package "$F2_PKG" \
    --archive-sha256 "$SUM_SHA2" \
    --cleanup-package >"$HARNESS_TMP/f2.log" 2>&1; then
  fail_test "F2 expected non-zero exit when extraction fails"
else
  f2_rel_left="$(find "$CLEANUP_REL_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA2}.*" | wc -l | awk '{print $1}')"
  if [[ "$f2_rel_left" -eq 0 && ! -e "$F2_PKG" \
    && -f "$CLEANUP_REL_DIR/existing-other-release/keep.txt" \
    && -f "$CLEANUP_STG_DIR/unrelated-file.txt" ]]; then
    pass_test "F2 extraction failure cleaned up partial release dir and staging package (others preserved)"
  else
    fail_test "F2 extraction failure cleanup mismatch (rel_left=$f2_rel_left pkg_exists=$([[ -e "$F2_PKG" ]] && echo yes || echo no))"
  fi
fi

# F3: Build success retains release dir, cleans up staging archive, and preserves unrelated files
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$CLEANUP_STG_DIR" \
  PLATFORM_STAFF_RELEASES_DIR="$CLEANUP_REL_DIR" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/f3.log" 2>&1; then
  f3_rel_dir="$(find "$CLEANUP_REL_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA2}.*" | head -n 1)"
  f3_stg_left="$(find "$CLEANUP_STG_DIR" -mindepth 1 -maxdepth 1 -name "gosme-platform-staff-spa-${SHA2}-*.tar.gz" | wc -l | awk '{print $1}')"
  if [[ -n "$f3_rel_dir" && -f "$f3_rel_dir/platform-staff/src/commit-marker.txt" \
    && "$f3_stg_left" -eq 0 \
    && -f "$CLEANUP_REL_DIR/existing-other-release/keep.txt" \
    && -f "$CLEANUP_STG_DIR/unrelated-file.txt" ]]; then
    pass_test "F3 build success retained release dir and cleaned up only staging archive (others preserved)"
  else
    fail_test "F3 success retention check failed (rel_dir='$f3_rel_dir' stg_left=$f3_stg_left)"
  fi
else
  cat "$HARNESS_TMP/f3.log"
  fail_test "F3 build success run failed"
fi

# Re-check no forbidden docker commands after Groups E and F
if grep -q "FORBIDDEN_DOCKER_CMD\|UNEXPECTED_EXTERNAL_CMD\|FORBIDDEN_SSH_TARGET\|FORBIDDEN_SCP_TARGET" "$MOCK_AUDIT_LOG"; then
  fail_test "D5 forbidden command or real target detected after Groups E/F"
else
  pass_test "D5 zero forbidden commands or real targets across all Groups A-F"
fi

echo "=== Group G: SPA-03 Cutover, Canary & Automatic Rollback ==="
# G1: Missing PLATFORM_STAFF_SSH_HOST fails closed (no preview default IP)
if run_isolated env \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  fail_test "G1 missing PLATFORM_STAFF_SSH_HOST should fail closed"
else
  pass_test "G1 missing PLATFORM_STAFF_SSH_HOST fails closed (no preview default IP)"
fi

# G2: Deploy mode rejects preview.vividworks.my, missing approval, and placeholder API URL
g2_fail=0
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="preview.vividworks.my" \
  PLATFORM_STAFF_GO_LIVE_APPROVAL="approved-by-owner" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/admin" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  g2_fail=1
  echo "  G2 unexpectedly accepted preview.vividworks.my"
fi
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="admin.vividworks.my" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/admin" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  g2_fail=1
  echo "  G2 unexpectedly accepted missing go-live approval"
fi
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="admin.vividworks.my" \
  PLATFORM_STAFF_GO_LIVE_APPROVAL="approved-by-owner" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/placeholder" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  bash "$LOCAL_SCRIPT" "$SHA2" >/dev/null 2>&1; then
  g2_fail=1
  echo "  G2 unexpectedly accepted placeholder API URL"
fi
if [[ "$g2_fail" -eq 0 ]]; then
  pass_test "G2 deploy mode rejects preview host, missing approval, and placeholder API URL"
else
  fail_test "G2 one or more deploy-mode safety guards failed"
fi

# Seed mock previous live container state (vividworks-platform-staff:20261221-v7)
G_APP_ROOT="$HARNESS_TMP/spa03-app-root"
G_REL_DIR="$G_APP_ROOT/releases"
G_STG_DIR="$HARNESS_TMP/spa03-staging"
G_OLD_REL="$G_REL_DIR/old-20261221"
mkdir -p "$G_OLD_REL" "$G_STG_DIR"

seed_prev_live_container() {
  : >"$MOCK_DOCKER_STATE_DIR/events.log"
  rm -f "$MOCK_DOCKER_STATE_DIR"/vividworks-platform-staff*.env
  cat >"$MOCK_DOCKER_STATE_DIR/vividworks-platform-staff.env" <<'SEED'
MOCK_C_IMAGE='vividworks-platform-staff:20261221-v7'
MOCK_C_IMAGE_ID='sha256:aec110d98106'
MOCK_C_SHA='339b424'
MOCK_C_RULE='Host(`admin.vividworks.my`)'
SEED
  ln -sfn "$G_OLD_REL" "$G_APP_ROOT/current"
}

# G3: Successful SPA-03 deploy (canary -> cutover -> health + config verify -> symlink update)
seed_prev_live_container
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="admin.vividworks.my" \
  PLATFORM_STAFF_GO_LIVE_APPROVAL="approved-by-owner" \
  PLATFORM_STAFF_CONTAINER_NAME="vividworks-platform-staff" \
  PLATFORM_STAFF_DOCKER_NETWORK="coolify" \
  PLATFORM_STAFF_HEALTH_RETRIES="2" \
  PLATFORM_STAFF_HEALTH_DELAY="0" \
  PLATFORM_STAFF_APP_ROOT="$G_APP_ROOT" \
  PLATFORM_STAFF_RELEASES_DIR="$G_REL_DIR" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$G_STG_DIR" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/admin" \
  MOCK_ALLOW_DEPLOY_OPS="1" \
  bash "$LOCAL_SCRIPT" "$SHA2" >"$HARNESS_TMP/g3.log" 2>&1; then
  # shellcheck disable=SC1091
  source "$MOCK_DOCKER_STATE_DIR/vividworks-platform-staff.env"
  canary_left="$(find "$MOCK_DOCKER_STATE_DIR" -name 'vividworks-platform-staff-canary-*.env' | wc -l | awk '{print $1}')"
  if [[ "$MOCK_C_IMAGE" == "vividworks-platform-staff:sha-${SHA2}" ]] \
    && [[ "$MOCK_C_SHA" == "$SHA2" ]] \
    && [[ "$MOCK_C_RULE" == 'Host(`admin.vividworks.my`)' ]] \
    && [[ "$canary_left" -eq 0 ]] \
    && [[ "$(readlink -f "$G_APP_ROOT/current")" == "$G_REL_DIR/sha-${SHA2}."* ]] \
    && grep -q "DEPLOY_STATUS=SUCCESS" "$HARNESS_TMP/g3.log"; then
    pass_test "G3 SPA-03 deploy ran canary, replaced live container, verified config, and updated current"
  else
    fail_test "G3 SPA-03 deploy state mismatch (img='$MOCK_C_IMAGE' sha='$MOCK_C_SHA' rule='$MOCK_C_RULE' canary_left=$canary_left)"
  fi
else
  cat "$HARNESS_TMP/g3.log"
  fail_test "G3 SPA-03 deploy failed unexpectedly"
fi

# G4: Canary failure aborts BEFORE touching live container
seed_prev_live_container
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="admin.vividworks.my" \
  PLATFORM_STAFF_GO_LIVE_APPROVAL="approved-by-owner" \
  PLATFORM_STAFF_CONTAINER_NAME="vividworks-platform-staff" \
  PLATFORM_STAFF_DOCKER_NETWORK="coolify" \
  PLATFORM_STAFF_HEALTH_RETRIES="2" \
  PLATFORM_STAFF_HEALTH_DELAY="0" \
  PLATFORM_STAFF_APP_ROOT="$G_APP_ROOT" \
  PLATFORM_STAFF_RELEASES_DIR="$G_REL_DIR" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$G_STG_DIR" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/admin" \
  MOCK_ALLOW_DEPLOY_OPS="1" \
  MOCK_CANARY_FAIL="1" \
  bash "$LOCAL_SCRIPT" "$SHA1" >"$HARNESS_TMP/g4.log" 2>&1; then
  fail_test "G4 expected non-zero exit when canary fails"
else
  # shellcheck disable=SC1091
  source "$MOCK_DOCKER_STATE_DIR/vividworks-platform-staff.env"
  canary_left="$(find "$MOCK_DOCKER_STATE_DIR" -name 'vividworks-platform-staff-canary-*.env' | wc -l | awk '{print $1}')"
  if [[ "$MOCK_C_IMAGE" == "vividworks-platform-staff:20261221-v7" ]] \
    && ! grep -q "DOCKER_RM vividworks-platform-staff$" "$MOCK_DOCKER_STATE_DIR/events.log" \
    && [[ "$canary_left" -eq 0 ]] \
    && [[ "$(readlink -f "$G_APP_ROOT/current")" == "$(readlink -f "$G_OLD_REL")" ]]; then
    pass_test "G4 canary failure aborted with zero live container cutover and cleaned up canary"
  else
    fail_test "G4 canary failure mutated live container or left canary behind"
  fi
fi

# G5: Post-cutover health failure triggers automatic rollback to previous image
seed_prev_live_container
if run_isolated env \
  PLATFORM_STAFF_SSH_HOST="mock-host.invalid" \
  PLATFORM_STAFF_SSH_USER="mock-user" \
  PLATFORM_STAFF_SSH_KEY="mock-key-value" \
  PLATFORM_STAFF_DEPLOY_MODE="deploy" \
  PLATFORM_STAFF_ROUTING_HOST="admin.vividworks.my" \
  PLATFORM_STAFF_GO_LIVE_APPROVAL="approved-by-owner" \
  PLATFORM_STAFF_CONTAINER_NAME="vividworks-platform-staff" \
  PLATFORM_STAFF_DOCKER_NETWORK="coolify" \
  PLATFORM_STAFF_HEALTH_RETRIES="2" \
  PLATFORM_STAFF_HEALTH_DELAY="0" \
  PLATFORM_STAFF_APP_ROOT="$G_APP_ROOT" \
  PLATFORM_STAFF_RELEASES_DIR="$G_REL_DIR" \
  PLATFORM_STAFF_REMOTE_BIN_DIR="$MOCK_REMOTE_HOME/bin" \
  PLATFORM_STAFF_REMOTE_STAGING_DIR="$G_STG_DIR" \
  PLATFORM_STAFF_SSH_KEY_WRITER="$MOCK_BIN/write-ssh-key.sh" \
  PLATFORM_STAFF_REPO_ROOT="$TEMP_REPO" \
  VITE_PLATFORM_STAFF_API_URL="/api/platform/admin" \
  MOCK_ALLOW_DEPLOY_OPS="1" \
  MOCK_LIVE_HEALTH_FAIL="1" \
  bash "$LOCAL_SCRIPT" "$SHA1" >"$HARNESS_TMP/g5.log" 2>&1; then
  fail_test "G5 expected non-zero exit when post-cutover health fails"
else
  # shellcheck disable=SC1091
  source "$MOCK_DOCKER_STATE_DIR/vividworks-platform-staff.env"
  g5_failed_rel="$(find "$G_REL_DIR" -mindepth 1 -maxdepth 1 -type d -name "sha-${SHA1}.*" | wc -l | awk '{print $1}')"
  if [[ "$MOCK_C_IMAGE" == "vividworks-platform-staff:20261221-v7" ]] \
    && grep -q "ROLLBACK_STATUS=SUCCESS restored_image=vividworks-platform-staff:20261221-v7" "$HARNESS_TMP/g5.log" \
    && [[ "$g5_failed_rel" -eq 0 ]] \
    && [[ "$(readlink -f "$G_APP_ROOT/current")" == "$(readlink -f "$G_OLD_REL")" ]]; then
    pass_test "G5 post-cutover health failure rolled back to 20261221-v7 and preserved current symlink"
  else
    cat "$HARNESS_TMP/g5.log"
    fail_test "G5 automatic rollback verification failed (img='$MOCK_C_IMAGE' failed_rel=$g5_failed_rel)"
  fi
fi

# G6: Zero forbidden docker/rmi/prune/cross-container calls across all Groups A-G
if grep -q "FORBIDDEN_DOCKER_CMD\|UNEXPECTED_EXTERNAL_CMD\|FORBIDDEN_SSH_TARGET\|FORBIDDEN_SCP_TARGET" "$MOCK_AUDIT_LOG"; then
  fail_test "G6 forbidden command or cross-container/real target detected"
else
  pass_test "G6 zero forbidden docker/rmi/prune/cross-container commands across Groups A-G"
fi

echo "=== summary pass=$pass fail=$fail skip=$skip ==="
[[ "$fail" -eq 0 ]]
