# Staging Coolify repoint — canonical `vividworks-site` `main`

**Date:** 8 December 2026 (MYT)  
**Prerequisite:** Merged PR #43 (`c1679af`) — `Dockerfile.laravel` + `docker/**`  
**Production:** Not touched.

---

## Coolify application

| Field | Value |
|-------|--------|
| Name | `vividworks-laravel-staging-api` |
| UUID | `cuasxybecmgbxocno5unto0x` |
| FQDN | `https://api-staging.vividworks.my` |

---

## Configuration (verified via Coolify tinker)

| Setting | Before (stitch) | After |
|---------|-----------------|-------|
| `git_repository` | `haizamk/stitch-vividworks` | `haizamk/vividworks-site` |
| `git_branch` | `vividworks/development-stitch` | `main` |
| `base_directory` | `/laravel` | `/` |
| `dockerfile_location` | `/Dockerfile` | `/Dockerfile.laravel` |

---

## Deployment

| Item | Value |
|------|--------|
| Deployment UUID | `30nqb0yrvibdsoypla9swxfn` |
| Commit | `c1679af86a25accc3014e81835ffce63129a04e4` |
| Image tag | `cuasxybecmgbxocno5unto0x:c1679af86a25accc3014e81835ffce63129a04e4` |
| Prior image (stopped/orphan) | `cuasxybecmgbxocno5unto0x:b8fefc2` |

---

## Smoke

| Check | Result |
|-------|--------|
| `GET /api/health` | **200** `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `POST /api/ai/design-generations` (no auth, pre-I3) | **422** invalid payload (route still public until I3 deploy) |