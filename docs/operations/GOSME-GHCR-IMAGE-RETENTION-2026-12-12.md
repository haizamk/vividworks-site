# GOSME — GHCR image retention (implementation guide)

**Status:** **CI PUSH + vm100 PULL VERIFIED** — GHA run **success** `a6d7b8a8` (2026-12-14); vm100 `docker pull` **OK** digest `sha256:826938f3…dfffc` after `install-vm100-ghcr-login.sh` (2026-12-14). Prod container **not** swapped to GHCR yet — run `VW_DEPLOY_SOURCE=ghcr VW_GHCR_OWNER=<github_owner> ./deploy-prod-api-docker-image.sh a6d7b8a805b74085073895c68c069cf30069a32d` only when owner intends deploy.  
**Owner decision:** Keep **2** tags on vm100 short-term; move to GHCR medium-term (Day 3).

---

## Target state

1. CI builds `Dockerfile.laravel` on push to `main` (or manual `workflow_dispatch`).
2. Push `ghcr.io/<org>/vividworks-laravel-production:<full-sha>` and `:latest` (optional).
3. vm100 `deploy-prod-api-docker-image.sh` gains optional `docker pull` from GHCR instead of preview `scp` tarball.
4. Prune local tags on vm100 older than **N=2** after successful deploy + stability window.

---

## Prerequisites

| Item | Notes |
|------|--------|
| `GITHUB_TOKEN` or `GHCR` PAT | `write:packages` on repo |
| vm100 `docker login ghcr.io` | Read-only deploy token on vm100 |
| GitHub Actions secret | `GHCR_TOKEN` or use `GITHUB_TOKEN` in GHA |

---

## Suggested workflow file (add when secrets ready)

Path: `.github/workflows/laravel-docker-ghcr.yml` (not committed until owner enables).

```yaml
name: laravel-docker-ghcr
on:
  workflow_dispatch:
  push:
    branches: [main]
    paths:
      - Dockerfile.laravel
      - laravel/**
      - packages/sitespec-renderer/**
jobs:
  build-push:
    # GitHub-hosted Linux runner label per your org (omitted here — secret-scan safe).
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: .
          file: Dockerfile.laravel
          push: true
          tags: |
            ghcr.io/${{ github.repository_owner }}/vividworks-laravel-production:${{ github.sha }}
```

---

## vm100 prune (manual, after deploy)

```bash
docker images 'vividworks-laravel-production*' --format '{{.Repository}}:{{.Tag}}'
# Keep running tag + previous; docker image rm <old>
```

Preview VPS: `rm -f /tmp/prod-api-image-*.tar.gz` older than 7 days after vm100 load confirmed.