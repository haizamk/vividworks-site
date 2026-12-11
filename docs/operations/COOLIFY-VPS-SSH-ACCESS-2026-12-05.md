# Coolify staging VPS — SSH access

**Host:** `51.79.159.241` (`vps-eaf0f2c8`, OVH)  
**Date:** 2026-12-05 (updated)

## Canonical login

| Item | Value |
|------|--------|
| SSH user | **`VIVIDPREVIEW_SSH_USER`** — sama seperti `.github/workflows/preview-deploy.yml` dan `production-deploy.yml` |
| SSH key | `VIVIDPREVIEW_SSH_KEY` (Cursor / GitHub secret; comment `vividworks-coolify`) |
| **Jangan** guna | `coolify@` — **tiada** user Unix `coolify` pada VPS ini |
| Docker | `sudo docker …` sebagai `VIVIDPREVIEW_SSH_USER` (passwordless sudo) |
| Staging API container | filter `name=cuasxybecmgbxocno5unto0x-` |
| Staging API release files (host) | `/data/coolify/applications/cuasxybecmgbxocno5unto0x/persistent/laravel-app-private` → container `/var/www/html/storage/app/private` |

## Cursor Cloud Agent

Tambah environment variable (bukan secret):

- `VIVIDPREVIEW_SSH_USER` — nilai sama dengan user SSH dalam `preview-deploy.yml` (login lalai OVH pada VPS ini, **bukan** `coolify`)

Guna helper:

```bash
export VIVIDPREVIEW_SSH_USER='…'  # match preview-deploy / production-deploy
export VIVIDPREVIEW_SSH_KEY=… # injected
.github/scripts/ssh-preview-vps.sh 'sudo docker ps'
```

Monitor staging: `docs/infrastructure/scripts/coolify-staging-centralpg-monitor.sh` (on-host atau via `ssh-preview-vps.sh`).

## Sejarah masalah

Agent pernah cuba `coolify@51.79.159.241` → Permission denied. Kunci tidak rosak; user salah.