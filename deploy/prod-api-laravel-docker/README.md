# vm100 production API — `Dockerfile.laravel` cutover

**Today:** `api.vividworks.my` is **host nginx + PHP 8.4-FPM** with a tarball tree at `/var/www/vividworks-api` (see I4.10B). **Docker is not installed** on vm100; deploy user has **sudo** but not passwordless.

**Target:** Same runtime as Coolify staging — image built from `Dockerfile.laravel` (nginx + FPM + `/opt/sitespec-renderer` + Node 22).

## Phase A — Image parity without Docker on vm100 (automated)

Sync renderer + Node **from a built image** (preview VPS) into `~/vw-laravel-parity/` on vm100:

```bash
COMMIT="$(git rev-parse HEAD)"
export VW_PROD_API_PARITY_DIR="$HOME/vw-laravel-parity"
export VW_PROD_API_RENDERER_SUBDIR=sitespec-renderer
export VW_PROD_API_NODE_SUBDIR=node-from-image
./docs/infrastructure/scripts/sync-prod-api-sitespec-from-laravel-image.sh "$COMMIT"
```

Updates `SITE_SPEC_RENDERER_*` in `/var/www/vividworks-api/.env` to match container paths under `VW_PROD_API_PARITY_DIR`.

See also `docs/infrastructure/VM100-SITESPEC-RENDERER-2026-12-12.md`.

## Phase B — Full container on vm100 (one-time host prep)

Requires operator with **sudo password** on vm100.

**Sudo helper scripts** (interactive `ssh -t`; prompts for password on the host):

```bash
# Full Phase B sudo block: Docker install, docker group, nginx backup, snippet install
./docs/infrastructure/scripts/prod-api-sudo.sh

# Ad hoc single remote sudo (examples)
./docs/infrastructure/scripts/prod-api-sudo.sh -- nginx -t
./docs/infrastructure/scripts/prod-api-sudo.sh -- systemctl reload nginx
```

Or on the VM directly: `bash deploy/prod-api-laravel-docker/phase-b-sudo-host-prep.sh`

Manual checklist:

1. Install Docker Engine (`docker.io`) and a compose package (`docker-compose-plugin`, `docker-compose-v2`, or `docker-compose` — script picks what apt has).
2. Copy `docker-compose.production.yml` + production `.env` to e.g. `/home/<deploy>/vividworks-api-docker/`.
3. Build or pull image `vividworks-laravel-production:<commit>` (same build as preview VPS).
4. `docker compose up -d` — container binds **`127.0.0.1:18080:80`**.
5. Point host nginx at the container (see `nginx-host-proxy.snippet`).
6. Mount persistent volume for `storage/app/private` (GOSME release artifacts) before cutover.

Rollback: restore host nginx `fastcgi_pass` to php-fpm and stop the compose stack.

## Phase C — Code deploy via image (optional)

Instead of `git archive` overlay on `/var/www/vividworks-api`, export `/var/www/html` from the image (`docker cp`) or run only the container (Phase B). Coolify already does this for staging.

## Files

| File | Purpose |
|------|---------|
| `docker-compose.production.yml` | Production compose (localhost port, env file, private storage volume) |
| `nginx-host-proxy.snippet` | Replace PHP-FPM `location ^~ /api/` with `proxy_pass` to container |
| `phase-b-sudo-host-prep.sh` | Sudo: Docker install, nginx backup, install snippet under `/etc/nginx/snippets/` |
| `../../docs/infrastructure/scripts/prod-api-sudo.sh` | From laptop/agent: `ssh -t` + remote `sudo` |