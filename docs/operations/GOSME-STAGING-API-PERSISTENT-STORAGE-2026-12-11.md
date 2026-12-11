# Staging API — persistent Laravel release storage (Coolify)

**Date (UTC):** 2026-12-11  
**Application:** `vividworks-laravel-staging-api` (Coolify id **4**, uuid `cuasxybecmgbxocno5unto0x`)  
**Host:** preview VPS `51.79.159.241`

## Problem

`site_releases` files live on the Laravel **`local`** disk under `storage/app/private/releases/`. The staging API container had **no volume**; `docker compose up --force-recreate` wiped on-disk releases while Postgres rows remained.

## Solution

Host bind mount + Coolify `local_persistent_volumes` row:

| Field | Value |
|-------|--------|
| Coolify volume name | `cuasxybecmgbxocno5unto0x-laravel-app-private` |
| Container path | `/var/www/html/storage/app/private` |
| Host path | `/data/coolify/applications/cuasxybecmgbxocno5unto0x/persistent/laravel-app-private` |
| Ownership | `33:33` (`www-data` in container) |

`docker-compose.yaml` under the application directory includes:

```yaml
volumes:
  - '/data/coolify/applications/cuasxybecmgbxocno5unto0x/persistent/laravel-app-private:/var/www/html/storage/app/private'
```

## Verification (2026-12-11)

- Four `manifest.json` files under `releases/` survived **two** consecutive `force-recreate` runs.
- `https://spae2e-demo.gosme.my/` → **200** after recreate.
- `GET https://api-staging.vividworks.my/api/health` → **200**.

## After Coolify UI redeploy

Coolify should regenerate compose from `local_persistent_volumes` (id **1**). Confirm the bind mount is still present in `/data/coolify/applications/cuasxybecmgbxocno5unto0x/docker-compose.yaml` and that `*.gosme.my` Traefik backend still points at the **current** container name if Coolify changes it.

## Backup

Back up the host directory (includes `releases/` and `renders/`). Postgres `site_releases` metadata is separate (Central PG staging).