# Coolify staging VPS — SSH access (corrected)

**Host:** `51.79.159.241` (`vps-eaf0f2c8`, OVH)  
**Date:** 2026-12-05

## Finding

`coolify@51.79.159.241` returns **Permission denied** because there is **no Unix user `coolify`** on this VPS.

The same `VIVIDPREVIEW_SSH_KEY` (public comment `vividworks-coolify`) is installed for the **preview deploy SSH account** on `51.79.159.241` — the same account as in `.github/workflows/preview-deploy.yml` and `production-deploy.yml` (not `coolify`).

## Correct usage

| Item | Value |
|------|--------|
| SSH user | **Preview-deploy workflow user** (not `coolify`) |
| Key | `VIVIDPREVIEW_SSH_KEY` (Cursor env / GitHub `secrets.VIVIDPREVIEW_SSH_KEY`) |
| Coolify / Docker | `sudo docker …` on that account (passwordless sudo on this host) |
| Staging API container filter | `name=cuasxybecmgbxocno5unto0x-` |

Example from Cloud Agent pod:

```bash
SSH_KEY="$VIVIDPREVIEW_SSH_KEY" .github/scripts/write-ssh-key.sh /tmp/key
ssh -i /tmp/key "${PREVIEW_DEPLOY_SSH_USER}@51.79.159.241" 'sudo docker ps'
```

On-host monitor script: `docs/infrastructure/scripts/coolify-staging-centralpg-monitor.sh`

## Do not

- Create a `coolify` Unix user unless Coolify itself requires it (it does not on this VPS).
- Rotate keys unless the preview-deploy SSH account also fails.