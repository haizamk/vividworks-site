#!/usr/bin/env bash
# Offline mocked harness tests for ag-vm101 GOSME marketing & studio deploy scripts.
# Performs ZERO real SSH, SCP, Docker, or network calls.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
VW_SITE="$(cd "${SCRIPT_DIR}/../../.." && pwd)"

MKT_LOCAL="${SCRIPT_DIR}/gosme-saas-apex-deploy.sh"
MKT_REMOTE="${SCRIPT_DIR}/gosme-saas-apex-deploy-remote.sh"
STU_LOCAL="${SCRIPT_DIR}/gosme-studio-app-deploy.sh"
STU_REMOTE="${SCRIPT_DIR}/gosme-studio-app-deploy-remote.sh"
VERIFY_SH="${SCRIPT_DIR}/gosme-saas-prod-build-verify.sh"

TMP_ROOT="$(mktemp -d)"
trap 'rm -rf "$TMP_ROOT"' EXIT
MOCK_BIN="${TMP_ROOT}/bin"
MOCK_LOG="${TMP_ROOT}/calls.log"
MOCK_HOSTING="${TMP_ROOT}/opt gosme hosting"
FAKE_TAR="${TMP_ROOT}/fake-src.tar.gz"
mkdir -p "$MOCK_BIN" "$MOCK_HOSTING"
touch "$MOCK_LOG" "${MOCK_HOSTING}/docker-compose.yml"
mkdir -p "${TMP_ROOT}/src"
echo "ok" > "${TMP_ROOT}/src/hello.txt"
tar -czf "$FAKE_TAR" -C "${TMP_ROOT}/src" .

cat > "${MOCK_BIN}/docker" <<'MOCK'
#!/usr/bin/env bash
echo "DOCKER $*" >> "$MOCK_LOG"
if [[ "$1" == "inspect" ]]; then
  echo "sha256:abcdef0123456789fedcba"
  exit 0
fi
if [[ "$1" == "image" && "$2" == "inspect" ]]; then
  exit 0
fi
exit 0
MOCK

cat > "${MOCK_BIN}/ssh" <<'MOCK'
#!/usr/bin/env bash
echo "SSH $*" >> "$MOCK_LOG"
exit 0
MOCK

cat > "${MOCK_BIN}/scp" <<'MOCK'
#!/usr/bin/env bash
echo "SCP $*" >> "$MOCK_LOG"
exit 0
MOCK

cat > "${MOCK_BIN}/curl" <<'MOCK'
#!/usr/bin/env bash
echo "CURL $*" >> "$MOCK_LOG"
echo "200"
exit 0
MOCK

chmod +x "${MOCK_BIN}/docker" "${MOCK_BIN}/ssh" "${MOCK_BIN}/scp" "${MOCK_BIN}/curl"

export PATH="${MOCK_BIN}:${PATH}"
export MOCK_LOG

PASS=0
FAIL=0

pass() { PASS=$((PASS + 1)); echo "PASS: $1"; }
fail() { FAIL=$((FAIL + 1)); echo "FAIL: $1" >&2; }
reset_log() { : > "$MOCK_LOG"; }

# 1. Syntax check
if bash -n "$MKT_LOCAL" "$MKT_REMOTE" "$STU_LOCAL" "$STU_REMOTE" "$VERIFY_SH"; then
  pass "bash -n passes for all 5 GOSME scripts"
else
  fail "bash -n failed"
fi

# 2. Fail-closed host guard rejects ag-coolify and 51.79.159.241
for bad_host in "ag-coolify" "ubuntu@51.79.159.241"; do
  reset_log
  if GOSME_VM101_SSH_TARGET="$bad_host" bash "$MKT_REMOTE" --dry-run >/dev/null 2>&1; then
    fail "marketing remote should reject ${bad_host}"
  else
    pass "marketing remote rejects ${bad_host}"
  fi
  if GOSME_VM101_SSH_TARGET="$bad_host" bash "$STU_REMOTE" --dry-run >/dev/null 2>&1; then
    fail "studio remote should reject ${bad_host}"
  else
    pass "studio remote rejects ${bad_host}"
  fi
done

# 3. Rejects invalid commit SHA
if bash "$MKT_REMOTE" "not-a-sha" --dry-run >/dev/null 2>&1; then
  fail "marketing remote should reject invalid commit SHA"
else
  pass "marketing remote rejects invalid commit SHA"
fi
if bash "$STU_LOCAL" "bad;sha" "$FAKE_TAR" >/dev/null 2>&1; then
  fail "studio local should reject invalid commit SHA"
else
  pass "studio local rejects invalid commit SHA"
fi

# 4. Dry-run executes 0 ssh/scp calls and targets ag-vm101
HEAD_SHA="$(git -C "$VW_SITE" rev-parse HEAD)"
reset_log
out="$(bash "$MKT_REMOTE" "$HEAD_SHA" --dry-run)"
if [[ "$out" == *"target=ag-vm101"* ]] && ! grep -qE '^(SSH|SCP) ' "$MOCK_LOG"; then
  pass "marketing --dry-run targets ag-vm101 with zero ssh/scp calls"
else
  fail "marketing --dry-run unexpected output or calls: $out"
fi

reset_log
out="$(bash "$STU_REMOTE" "$HEAD_SHA" --dry-run)"
if [[ "$out" == *"target=ag-vm101"* ]] && ! grep -qE '^(SSH|SCP) ' "$MOCK_LOG"; then
  pass "studio --dry-run targets ag-vm101 with zero ssh/scp calls"
else
  fail "studio --dry-run unexpected output or calls: $out"
fi

# 5. Safe quoting when GOSME_HOSTING_DIR contains spaces
reset_log
out="$(GOSME_HOSTING_DIR="/opt/gosme hosting dir" bash "$MKT_REMOTE" "$HEAD_SHA" --dry-run)"
if [[ "$out" == *'GOSME_HOSTING_DIR=/opt/gosme\ hosting\ dir'* ]]; then
  pass "remote SSH command escapes spaces in GOSME_HOSTING_DIR"
else
  fail "remote SSH command did not escape spaces: $out"
fi

# 6. Local marketing deploy: tags rollback BEFORE build, exact build args, --no-deps gosme-marketing, no caddy
reset_log
GOSME_HOSTING_DIR="$MOCK_HOSTING" GOSME_SKIP_HTTP_VERIFY=1 bash "$MKT_LOCAL" "$HEAD_SHA" "$FAKE_TAR" >/dev/null
tag_line="$(grep -n '^DOCKER tag .* gosme-marketing:rollback-' "$MOCK_LOG" | head -n 1 | cut -d: -f1 || true)"
build_line="$(grep -n '^DOCKER build ' "$MOCK_LOG" | head -n 1 | cut -d: -f1 || true)"
if [[ -n "$tag_line" && -n "$build_line" && "$tag_line" -lt "$build_line" ]]; then
  pass "marketing tags rollback image BEFORE docker build"
else
  fail "marketing did not tag rollback before docker build"
fi
if grep -q 'VITE_APP_SURFACE=gosme_marketing' "$MOCK_LOG" && grep -q 'VITE_GRAPES_SPIKE_ENABLED=false' "$MOCK_LOG"; then
  pass "marketing passes exact VITE_APP_SURFACE and VITE_GRAPES_SPIKE_ENABLED=false"
else
  fail "marketing missing expected build args"
fi
if grep -q 'DOCKER compose up -d --no-deps gosme-marketing' "$MOCK_LOG" && ! grep -q 'caddy' "$MOCK_LOG"; then
  pass "marketing cuts over only gosme-marketing (--no-deps) without touching caddy"
else
  fail "marketing compose cutover violated isolation"
fi

# 7. Local studio deploy: tags rollback BEFORE build, exact build args, --no-deps gosme-studio, no caddy
reset_log
GOSME_HOSTING_DIR="$MOCK_HOSTING" GOSME_SKIP_HTTP_VERIFY=1 bash "$STU_LOCAL" "$HEAD_SHA" "$FAKE_TAR" >/dev/null
tag_line="$(grep -n '^DOCKER tag .* gosme-studio:rollback-' "$MOCK_LOG" | head -n 1 | cut -d: -f1 || true)"
build_line="$(grep -n '^DOCKER build ' "$MOCK_LOG" | head -n 1 | cut -d: -f1 || true)"
if [[ -n "$tag_line" && -n "$build_line" && "$tag_line" -lt "$build_line" ]]; then
  pass "studio tags rollback image BEFORE docker build"
else
  fail "studio did not tag rollback before docker build"
fi
if grep -q 'VITE_APP_SURFACE=gosme_studio' "$MOCK_LOG" && grep -q 'VITE_GRAPES_SPIKE_ENABLED=true' "$MOCK_LOG"; then
  pass "studio passes exact VITE_APP_SURFACE and VITE_GRAPES_SPIKE_ENABLED=true"
else
  fail "studio missing expected build args"
fi
if grep -q 'DOCKER compose up -d --no-deps gosme-studio' "$MOCK_LOG" && ! grep -q 'caddy' "$MOCK_LOG"; then
  pass "studio cuts over only gosme-studio (--no-deps) without touching caddy"
else
  fail "studio compose cutover violated isolation"
fi

# 8. Rollback mode re-tags rollback image to :latest and runs --no-deps
reset_log
GOSME_HOSTING_DIR="$MOCK_HOSTING" GOSME_SKIP_HTTP_VERIFY=1 bash "$MKT_LOCAL" --rollback "gosme-marketing:rollback-3c3e28a" >/dev/null
if grep -q '^DOCKER tag gosme-marketing:rollback-3c3e28a gosme-marketing:latest$' "$MOCK_LOG" \
  && grep -q '^DOCKER compose up -d --no-deps gosme-marketing$' "$MOCK_LOG" \
  && ! grep -q 'caddy' "$MOCK_LOG"; then
  pass "marketing --rollback re-tags and recreates only gosme-marketing"
else
  fail "marketing --rollback behaved unexpectedly"
fi

reset_log
GOSME_HOSTING_DIR="$MOCK_HOSTING" GOSME_SKIP_HTTP_VERIFY=1 bash "$STU_LOCAL" --rollback "gosme-studio:rollback-12d275d" >/dev/null
if grep -q '^DOCKER tag gosme-studio:rollback-12d275d gosme-studio:latest$' "$MOCK_LOG" \
  && grep -q '^DOCKER compose up -d --no-deps gosme-studio$' "$MOCK_LOG" \
  && ! grep -q 'caddy' "$MOCK_LOG"; then
  pass "studio --rollback re-tags and recreates only gosme-studio"
else
  fail "studio --rollback behaved unexpectedly"
fi

echo "=== summary pass=${PASS} fail=${FAIL} ==="
((FAIL == 0))
