#!/usr/bin/env bash
# Read-only smoke checks for Cloud Agent backup tooling (no secret values printed).
set -euo pipefail

ok=0
warn=0
fail=0

note() { printf '%s\n' "$*"; }
pass() { ok=$((ok + 1)); note "OK  $*"; }
warnf() { warn=$((warn + 1)); note "WARN $*"; }
failf() { fail=$((fail + 1)); note "FAIL $*"; }

command -v psql >/dev/null && pass "psql installed ($(psql --version | head -1))" || failf "psql missing"
command -v pg_dump >/dev/null && pass "pg_dump installed" || failf "pg_dump missing"
command -v restic >/dev/null && pass "restic installed ($(restic version 2>/dev/null | head -1))" || warnf "restic not installed (add to environment install)"

for v in VIVIDWORKS_STAGING_POSTGRES_PASSWORD OVH_S3_ACCESS_KEY OVH_S3_SECRET_KEY RESTIC_PASSWORD OVH_S3_BUCKET OVH_S3_ENDPOINT OVH_S3_REGION; do
  if [[ -n "${!v:-}" ]]; then pass "env $v is set"; else warnf "env $v is unset"; fi
done

if [[ -n "${VIVIDWORKS_STAGING_POSTGRES_PASSWORD:-}" ]]; then
  if PGPASSWORD="$VIVIDWORKS_STAGING_POSTGRES_PASSWORD" psql \
    "postgresql://postgres.tnvjesekmmnvbfevlwmd@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require" \
    -c "select 1 as ok" >/dev/null 2>&1; then
    pass "staging postgres pooler login"
  else
    failf "staging postgres pooler login"
  fi
fi

if command -v restic >/dev/null && [[ -n "${OVH_S3_ENDPOINT:-}" && -n "${OVH_S3_BUCKET:-}" && -n "${RESTIC_PASSWORD:-}" && -n "${OVH_S3_ACCESS_KEY:-}" && -n "${OVH_S3_SECRET_KEY:-}" ]]; then
  ep="${OVH_S3_ENDPOINT:?}"
  [[ "$ep" == http* ]] || ep="https://${ep}"
  export AWS_ACCESS_KEY_ID="$OVH_S3_ACCESS_KEY"
  export AWS_SECRET_ACCESS_KEY="$OVH_S3_SECRET_KEY"
  export AWS_DEFAULT_REGION="${OVH_S3_REGION:-sgp}"
  repo="s3:${ep}/${OVH_S3_BUCKET}"
  if restic -r "$repo" snapshots --json >/dev/null 2>&1; then
    pass "restic can list snapshots at configured repository"
  else
    warnf "restic snapshots failed (credentials, init, or RESTIC_PASSWORD)"
  fi
fi

note "--- summary: ok=$ok warn=$warn fail=$fail"
[[ "$fail" -eq 0 ]]