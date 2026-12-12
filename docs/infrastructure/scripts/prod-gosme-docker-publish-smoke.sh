#!/usr/bin/env bash
# Post–Phase B: publish + edge verify + unpublish via production Docker container.
#
# Requires CURSOR_VM100_SSH_*.
set -euo pipefail

VW_SITE="$(cd "$(dirname "$0")/../../.." && pwd)"
GEN="${GOSME_SMOKE_GENERATION_ID:-249469d8-635e-45bb-9dc1-ea611d0b7bcf}"
PROJECT="${GOSME_SMOKE_PROJECT_ID:-vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j}"
USER_ID="${GOSME_SMOKE_USER_ID:-01a2548f-c67d-71b4-81c7-ce3d1a21a821}"
SLUG="${GOSME_SMOKE_SLUG:-gosme-docker-e2e-$(date -u +%Y%m%d)}"
CONTAINER="${VW_PROD_LARAVEL_CONTAINER:-vividworks-laravel-production}"

VM_KEY="$(mktemp)"
trap 'rm -f "$VM_KEY"' EXIT
SSH_KEY="${CURSOR_VM100_SSH_KEY:?}" "$VW_SITE/.github/scripts/write-ssh-key.sh" "$VM_KEY"
TARGET="${CURSOR_VM100_SSH_USER:?}@${CURSOR_VM100_SSH_HOST:?}"

log() { echo "[gosme-docker-smoke] $*"; }

log "health (public API)"
curl -fsS "https://api.vividworks.my/api/health"
echo

log "publish+activate slug=${SLUG} (container ${CONTAINER})"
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

log "edge GET ${SITE_URL} (wait for KV)"
CODE=""
HDR="$(mktemp)"
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  CODE="$(curl -sS -o /tmp/gosme-smoke-body.html -w "%{http_code}" -D "$HDR" "$SITE_URL")"
  log "attempt=${attempt} http_code=${CODE}"
  [[ "$CODE" == "200" ]] && break
  sleep 5
done
grep -i 'x-vividworks-delivery-env' "$HDR" || true
head -c 120 /tmp/gosme-smoke-body.html
echo
[[ "$CODE" == "200" ]] || { echo "expected edge 200 (KV propagation)" >&2; exit 1; }

log "unpublish"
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
$activator = app(\App\Support\SitePublish\SitePublicationActivator::class);
$activator->unpublish($user, getenv("SMOKE_PROJECT_ID"));
echo json_encode(["unpublished" => true]);
'
REMOTE

CODE2=""
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  CODE2="$(curl -sS -o /dev/null -w "%{http_code}" "$SITE_URL")"
  log "edge after unpublish attempt=${attempt} http_code=${CODE2}"
  [[ "$CODE2" == "404" ]] && break
  sleep 5
done
[[ "$CODE2" == "404" ]] || { echo "expected 404 after unpublish (KV propagation)" >&2; exit 1; }

log "smoke complete"