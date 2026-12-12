# vm100 production API — `Dockerfile.laravel` cutover

**Status (2026-12-12):** **Phase B cutover complete.**  
`https://api.vividworks.my/api/*` is served by container **`vividworks-laravel-production`** (`127.0.0.1:18080`). Host nginx terminates TLS and `proxy_pass`es `/api/` to the container.

| Item | Value |
|------|--------|
| Host | `vividworks-vm100` (production API VM) |
| Compose | `~/vividworks-api-docker/docker-compose.yml` |
| Image | `vividworks-laravel-production:d73deba243c156cd821086804a9d252350bd5431` (update on deploy) |
| Nginx site | `/etc/nginx/sites-available/vividworks-api` (`location ^~ /api/` → `18080`) |
| Ops log | `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md` §7 |

Legacy tarball tree at `/var/www/vividworks-api` remains on disk for rollback reference; it is **not** used for `/api/*` after cutover.

### Production API deploy (one command)

From repo checkout with `CURSOR_VM100_SSH_*` + `VIVIDPREVIEW_SSH_*`:

```bash
./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$(git rev-parse HEAD)"
```

Then verify: `curl -fsS https://api.vividworks.my/api/health`

---

## Phase A — Image parity without full cutover (optional / superseded)

If not running Phase B, sync renderer + Node from a built image into `~/vw-laravel-parity/`:

```bash
COMMIT="$(git rev-parse HEAD)"
export VW_PROD_API_PARITY_DIR="$HOME/vw-laravel-parity"
export VW_PROD_API_RENDERER_SUBDIR=sitespec-renderer
export VW_PROD_API_NODE_SUBDIR=node-from-image
./docs/infrastructure/scripts/sync-prod-api-sitespec-from-laravel-image.sh "$COMMIT"
```

See `docs/infrastructure/VM100-SITESPEC-RENDERER-2026-12-12.md`.

---

## Phase B — Full container (executed 2026-12-12)

### B.1 Sudo host prep

```bash
cd ~/phase-b   # or repo deploy/prod-api-laravel-docker/
bash ./phase-b-sudo-host-prep.sh
```

Installs `docker.io` + compose (plugin / v2 / legacy per apt), docker group, nginx backup, snippet under `/etc/nginx/snippets/`.

Remote helper (interactive sudo): `./docs/infrastructure/scripts/prod-api-sudo.sh`

### B.2 Load image, compose up

```bash
# image tarball from preview build: docker save | load
bash ~/phase-b/phase-b-compose-bootstrap.sh <commit-sha>
```

Creates `~/vividworks-api-docker/`, copies production `.env`, starts container on **`127.0.0.1:18080`**.

### B.3 Nginx cutover (sudo)

```bash
bash ~/phase-b/apply-nginx-docker-proxy.sh
```

Patches `vividworks-api`, `nginx -t`, reload, curls public health.

### B.4 Verify

```bash
curl -fsS https://api.vividworks.my/api/health
curl -fsS http://127.0.0.1:18080/api/health
docker ps --filter name=vividworks-laravel-production
docker logs --tail 20 vividworks-laravel-production
```

### Rollback

1. `sudo cp /etc/nginx/sites-available/vividworks-api.pre-proxy-<stamp> /etc/nginx/sites-available/vividworks-api`
2. `sudo nginx -t && sudo systemctl reload nginx`
3. `cd ~/vividworks-api-docker && docker compose down`

---

## Phase C — Deploys (image-only, canonical)

From a machine with repo checkout and Cloud Agent / ops SSH secrets:

```bash
# Builds on preview VPS, saves image, loads on vm100, compose up + renderer path patch
./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh [COMMIT_SHA]
```

Post-cutover smoke (publish → `https://{slug}.gosme.my/` → unpublish):

```bash
./docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh
```

**Important:** Host `.env` copied into compose must be patched for **container** SiteSpec paths (`patch-compose-env-container-paths.sh` — run automatically by the deploy script and `phase-b-compose-bootstrap.sh`). Without this, publish render fails inside the container.

Manual checklist (if not using the script):

1. Build `vividworks-laravel-production:<commit>` (preview VPS or CI).
2. `docker load` on vm100 (or registry pull when configured).
3. Copy `.env`, run `patch-compose-env-container-paths.sh`, set `VIVIDWORKS_LARAVEL_IMAGE`.
4. `docker compose up -d` + smoke `/api/health`.

Optional: seed GOSME private storage into volume:

```bash
docker run --rm \
  -v vividworks-api-docker_laravel-app-private:/data \
  -v /var/www/vividworks-api/storage/app/private:/src:ro \
  alpine sh -c 'cp -a /src/. /data/'
```

---

## Files

| File | Purpose |
|------|---------|
| `docker-compose.production.yml` | Production compose (localhost port, env file, private storage volume) |
| `nginx-host-proxy.snippet` | Reference for `location ^~ /api/` proxy block |
| `phase-b-sudo-host-prep.sh` | Sudo: Docker install, nginx backup, snippet install |
| `phase-b-compose-bootstrap.sh` | Non-sudo: compose dir, `.env`, `docker compose up` |
| `apply-nginx-docker-proxy.sh` | Sudo: patch nginx + reload + curl health |
| `patch-compose-env-container-paths.sh` | Fix `SITE_SPEC_RENDERER_*` after copying host `.env` |
| `../../docs/infrastructure/scripts/deploy-prod-api-docker-image.sh` | Phase C: build, transfer, load, compose up |
| `../../docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh` | E2E publish smoke through running container |
| `../../docs/infrastructure/scripts/prod-api-sudo.sh` | From laptop: `ssh -t` + remote `sudo` |