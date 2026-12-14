#!/usr/bin/env bash
# Day 4 — authorized production pilot E2E (non-smoke slug).
# Uses existing I2 prod E2E fixture generation (no new customer PII).
#
# Usage:
#   GOSME_PILOT_SLUG=gosme-pilot-khairul-dec12 ./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
#   GOSME_PILOT_KEEP_PUBLISHED=1 GOSME_PILOT_SLUG=vividworks ...  # skip unpublish (customer sign-off / live site)
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
GEN="${GOSME_PILOT_GENERATION_ID:-249469d8-635e-45bb-9dc1-ea611d0b7bcf}"
PROJECT="${GOSME_PILOT_PROJECT_ID:-vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j}"
USER_ID="${GOSME_PILOT_USER_ID:-01a2548f-c67d-71b4-81c7-ce3d1a21a821}"
SLUG="${GOSME_PILOT_SLUG:-gosme-pilot-khairul-dec12}"
CONTAINER="${VW_PROD_LARAVEL_CONTAINER:-vividworks-laravel-production}"
REPORT="${GOSME_PILOT_REPORT:-/tmp/gosme-pilot-e2e-report.json}"
KEEP_PUBLISHED="${GOSME_PILOT_KEEP_PUBLISHED:-0}"
PILOT_NOTE="${GOSME_PILOT_NOTE:-I2 prod E2E user/generation; owner-authorized pilot}"

VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

log() { echo "[gosme-pilot] $(date -u +%H:%M:%S) $*"; }

publish_started="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
publish_ms_start=$(date +%s%3N)

log "slug=${SLUG} health"
curl -fsS "https://api.vividworks.my/api/health" >/dev/null

log "publish+activate in container"
OUT="$(ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" \
  SMOKE_USER_ID="$USER_ID" \
  SMOKE_GEN_ID="$GEN" \
  SMOKE_PROJECT_ID="$PROJECT" \
  SMOKE_SLUG="$SLUG" \
  SMOKE_CONTAINER="$CONTAINER" \
  'bash -s' <<'REMOTE'
set -euo pipefail
docker exec \
  -e SMOKE_USER_ID="$SMOKE_USER_ID" \
  -e SMOKE_GEN_ID="$SMOKE_GEN_ID" \
  -e SMOKE_PROJECT_ID="$SMOKE_PROJECT_ID" \
  -e SMOKE_SLUG="$SMOKE_SLUG" \
  "$SMOKE_CONTAINER" php artisan tinker --execute '
$user = \App\Models\User::query()->findOrFail(getenv("SMOKE_USER_ID"));
$publisher = app(\App\Support\SiteRender\SiteReleasePublisher::class);
$activator = app(\App\Support\SitePublish\SitePublicationActivator::class);
$result = $publisher->publish($user, getenv("SMOKE_GEN_ID"));
if (! $result->success || $result->release === null) {
    throw new \RuntimeException($result->errorCode . ": " . $result->errorMessage);
}
$release = $result->release;
$pub = $activator->activate($user, getenv("SMOKE_PROJECT_ID"), getenv("SMOKE_SLUG"), $release);
echo json_encode([
    "release_id" => $release->id,
    "slug" => $pub->slug,
    "site_url" => $pub->publicBaseUrl() . "/",
], JSON_UNESCAPED_SLASHES);
'
REMOTE
)"
OUT="$(echo "$OUT" | tail -1)"
echo "$OUT"
SITE_URL="$(echo "$OUT" | python3 -c "import json,sys; print(json.load(sys.stdin)['site_url'])")"
RELEASE_ID="$(echo "$OUT" | python3 -c "import json,sys; print(json.load(sys.stdin)['release_id'])")"
publish_ms_end=$(date +%s%3N)
publish_control_ms=$((publish_ms_end - publish_ms_start))

log "edge GET ${SITE_URL}"
edge_publish_ms_start=$(date +%s%3N)
PUBLISH_HTTP=""
PUBLISH_ATTEMPTS=0
HDR="$(mktemp)"
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
  PUBLISH_ATTEMPTS=$attempt
  PUBLISH_HTTP="$(curl -sS -o /tmp/gosme-pilot-body.html -w "%{http_code}" -D "$HDR" "$SITE_URL")"
  log "publish_edge attempt=${attempt} http=${PUBLISH_HTTP}"
  [[ "$PUBLISH_HTTP" == "200" ]] && break
  sleep 5
done
edge_publish_ms_end=$(date +%s%3N)
kv_publish_sec=$(( (edge_publish_ms_end - edge_publish_ms_start) / 1000 ))
DELIVERY_ENV="$(grep -i 'x-vividworks-delivery-env' "$HDR" | tr -d '\r' || true)"

[[ "$PUBLISH_HTTP" == "200" ]] || { echo "pilot failed: edge not 200" >&2; exit 1; }

unpublish_control_ms=0
UNPUBLISH_HTTP=""
UNPUBLISH_ATTEMPTS=0
kv_unpublish_sec=0

if [[ "$KEEP_PUBLISHED" == "1" ]]; then
  log "keep_published=1 — skipping unpublish; site remains live at ${SITE_URL}"
  UNPUBLISH_HTTP="skipped"
else
  log "unpublish"
  unpublish_ms_start=$(date +%s%3N)
  ssh -i "$VM_KEY" -o BatchMode=yes "$TARGET" \
    SMOKE_USER_ID="$USER_ID" \
    SMOKE_PROJECT_ID="$PROJECT" \
    SMOKE_CONTAINER="$CONTAINER" \
    'bash -s' <<'REMOTE'
set -euo pipefail
docker exec \
  -e SMOKE_USER_ID="$SMOKE_USER_ID" \
  -e SMOKE_PROJECT_ID="$SMOKE_PROJECT_ID" \
  "$SMOKE_CONTAINER" php artisan tinker --execute '
$user = \App\Models\User::query()->findOrFail(getenv("SMOKE_USER_ID"));
app(\App\Support\SitePublish\SitePublicationActivator::class)->unpublish($user, getenv("SMOKE_PROJECT_ID"));
echo "ok";
'
REMOTE
  unpublish_ms_end=$(date +%s%3N)
  unpublish_control_ms=$((unpublish_ms_end - unpublish_ms_start))

  edge_unpub_ms_start=$(date +%s%3N)
  for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    UNPUBLISH_ATTEMPTS=$attempt
    UNPUBLISH_HTTP="$(curl -sS -o /dev/null -w "%{http_code}" "$SITE_URL")"
    log "unpublish_edge attempt=${attempt} http=${UNPUBLISH_HTTP}"
    [[ "$UNPUBLISH_HTTP" == "404" ]] && break
    sleep 5
  done
  edge_unpub_ms_end=$(date +%s%3N)
  kv_unpublish_sec=$(( (edge_unpub_ms_end - edge_unpub_ms_start) / 1000 ))

  [[ "$UNPUBLISH_HTTP" == "404" ]] || { echo "pilot failed: edge not 404 after unpublish" >&2; exit 1; }
fi

python3 - "$REPORT" <<PY
import json, sys
report = {
  "pilot_slug": "${SLUG}",
  "site_url": "${SITE_URL}",
  "release_id": "${RELEASE_ID}",
  "generation_id": "${GEN}",
  "project_id": "${PROJECT}",
  "publish_started_utc": "${publish_started}",
  "publish_control_plane_ms": ${publish_control_ms},
  "edge_publish_http": ${PUBLISH_HTTP},
  "edge_publish_attempts": ${PUBLISH_ATTEMPTS},
  "kv_publish_propagation_sec": ${kv_publish_sec},
  "delivery_env_header": """${DELIVERY_ENV}""".strip(),
  "unpublish_control_plane_ms": ${unpublish_control_ms},
  "edge_unpublish_http": """${UNPUBLISH_HTTP}""",
  "edge_unpublish_attempts": ${UNPUBLISH_ATTEMPTS},
  "kv_unpublish_propagation_sec": ${kv_unpublish_sec},
  "keep_published": ${KEEP_PUBLISHED},
  "pilot_note": """${PILOT_NOTE}""",
}
path = sys.argv[1]
with open(path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print(path)
PY

log "pilot complete — report ${REPORT}"
cat "$REPORT"