#!/usr/bin/env bash
# Publish → edge 200 → unpublish → edge 404 on vm100 (no SSH hop).
# Intended for vm100 cron / local ops. Fixture IDs match prod-gosme-docker-publish-smoke.sh.
set -euo pipefail

GEN="${GOSME_SMOKE_GENERATION_ID:-249469d8-635e-45bb-9dc1-ea611d0b7bcf}"
PROJECT="${GOSME_SMOKE_PROJECT_ID:-vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j}"
USER_ID="${GOSME_SMOKE_USER_ID:-01a2548f-c67d-71b4-81c7-ce3d1a21a821}"
SLUG="${GOSME_SMOKE_SLUG:-gosme-b3-smoke-$(date -u +%Y%m%d)}"
CONTAINER="${VW_PROD_LARAVEL_CONTAINER:-vividworks-laravel-production}"

log() { echo "[gosme-publish-smoke-vm100] $*"; }

log "health (public API)"
curl -fsS --max-time 15 "https://api.vividworks.my/api/health" >/dev/null

log "publish+activate slug=${SLUG} container=${CONTAINER}"
OUT="$(docker exec \
  -e SMOKE_USER_ID="$USER_ID" \
  -e SMOKE_GEN_ID="$GEN" \
  -e SMOKE_PROJECT_ID="$PROJECT" \
  -e SMOKE_SLUG="$SLUG" \
  "$CONTAINER" php artisan tinker --execute '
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
')"
OUT="$(echo "$OUT" | tail -1)"
echo "$OUT"
SITE_URL="$(echo "$OUT" | python3 -c "import json,sys; print(json.load(sys.stdin)['site_url'])")"

log "edge GET ${SITE_URL} (wait for KV)"
CODE=""
HDR="$(mktemp)"
trap 'rm -f "$HDR"' EXIT
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  CODE="$(curl -sS -o /tmp/gosme-smoke-body.html -w "%{http_code}" -D "$HDR" --max-time 15 "$SITE_URL")"
  log "attempt=${attempt} http_code=${CODE}"
  [[ "$CODE" == "200" ]] && break
  sleep 5
done
grep -i 'x-vividworks-delivery-env' "$HDR" || true
[[ "$CODE" == "200" ]] || { echo "b3_smoke_fail expected edge 200 slug=${SLUG}" >&2; exit 1; }

log "unpublish"
docker exec \
  -e SMOKE_USER_ID="$USER_ID" \
  -e SMOKE_PROJECT_ID="$PROJECT" \
  "$CONTAINER" php artisan tinker --execute '
$user = \App\Models\User::query()->findOrFail(getenv("SMOKE_USER_ID"));
app(\App\Support\SitePublish\SitePublicationActivator::class)->unpublish($user, getenv("SMOKE_PROJECT_ID"));
echo json_encode(["unpublished" => true]);
' >/dev/null

CODE2=""
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  CODE2="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 15 "$SITE_URL")"
  log "edge after unpublish attempt=${attempt} http_code=${CODE2}"
  [[ "$CODE2" == "404" ]] && break
  sleep 5
done
[[ "$CODE2" == "404" ]] || { echo "b3_smoke_fail expected 404 after unpublish slug=${SLUG}" >&2; exit 1; }

log "smoke_ok slug=${SLUG}"