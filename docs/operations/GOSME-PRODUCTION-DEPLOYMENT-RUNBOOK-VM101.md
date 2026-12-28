# GOSME Production Deployment Runbook (`ag-vm101`)

> **Authoritative DNS & Host Topology (Verified Live — 2026-12-28)**  
> This runbook supersedes older references that pointed `gosme.my` or `app.gosme.my` to `ag-coolify` (`51.79.159.241`).

---

## 1. Authoritative Production Host Topology

| Domain | Public IP / Proxy | SSH Alias | Runtime Path / Stack | Deploy Mechanism |
|---|---|---|---|---|
| `api.vividworks.my` | `15.235.169.58` (DNS-only) | `ag-vm100` | `~/vividworks-api-docker/` (`vividworks-laravel-production`) | `deploy-prod-api-docker-image.sh` (GHCR image) |
| `gosme.my` | `51.79.170.224` (DNS-only) | `ag-vm101` | `/opt/gosme-hosting/` (`gosme-marketing` behind `caddy`) | `gosme-saas-apex-deploy-remote.sh` |
| `app.gosme.my` | `51.79.170.224` (DNS-only) | `ag-vm101` | `/opt/gosme-hosting/` (`gosme-studio` behind `caddy`) | `gosme-studio-app-deploy-remote.sh` |
| `admin.vividworks.my` | Cloudflare -> `51.79.159.241` | `ag-coolify` | Standalone `vividworks-platform-staff` | `deploy-prod-platform-staff-spa.sh` |
| `preview.vividworks.my` | Cloudflare -> `51.79.159.241` | `ag-coolify` | Standalone `vividpreview-site` | GitHub Actions `preview-deploy.yml` |

**Important:** `ag-vm101` (`/opt/gosme-hosting/docker-compose.yml`) serves both `gosme.my` and `app.gosme.my` behind `gosme-hosting-caddy-1` (`caddy:2-alpine`). All GOSME deploy scripts target `--no-deps` on the single application service and **never** touch, restart, or recreate `caddy`.

---

## 2. Mandatory Deployment Order

1. **Step A — Laravel Production API (`api.vividworks.my` on `ag-vm100`) FIRST**
   ```bash
   VW_DEPLOY_SOURCE=ghcr VW_GHCR_OWNER=haizamk \
     ./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh <FULL_MAIN_SHA>
   curl -fsS https://api.vividworks.my/api/health
   ```
2. **Step B — GOSME Marketing & Gallery (`gosme.my` on `ag-vm101`) SECOND**
   ```bash
   # Preview commands first (no SSH/SCP):
   ./docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh <FULL_MAIN_SHA> --dry-run

   # Deploy clean git archive (excludes untracked local files):
   ./docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh <FULL_MAIN_SHA>
   ```
3. **Step C — GOSME Studio & Auth (`app.gosme.my` on `ag-vm101`) THIRD**
   ```bash
   # Preview commands first (no SSH/SCP):
   ./docs/infrastructure/scripts/gosme-studio-app-deploy-remote.sh <FULL_MAIN_SHA> --dry-run

   # Deploy clean git archive (excludes untracked local files):
   ./docs/infrastructure/scripts/gosme-studio-app-deploy-remote.sh <FULL_MAIN_SHA>
   ```

---

## 3. Built-In Safety Protections

- **Fail-closed host guard:** Remote wrappers refuse deploying `gosme.my` or `app.gosme.my` if the target resolves to `ag-coolify` or `51.79.159.241`.
- **Clean packaging:** Remote wrappers use `git archive --format=tar.gz` from the exact verified commit SHA — never raw working-tree `tar`.
- **Automatic rollback tagging:** Remote scripts explicitly tag the currently running image (`gosme-marketing:rollback-<id>-<timestamp>` / `gosme-studio:rollback-<id>-<timestamp>`) **before** building or replacing `:latest`.
- **Caddy isolation:** Cutover runs strictly `docker compose up -d --no-deps <service>`.
- **Safe quoting & cleanup:** Remote SSH arguments are escaped with `printf '%q'`, and temporary build directories / `/tmp/` archives are cleaned up on exit.

---

## 4. Instant Rollback Commands (RTO < 2 Minutes)

```bash
# Roll back gosme.my to a preserved rollback tag printed during deploy:
./docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh --rollback gosme-marketing:rollback-<id>-<timestamp>

# Roll back app.gosme.my to a preserved rollback tag printed during deploy:
./docs/infrastructure/scripts/gosme-studio-app-deploy-remote.sh --rollback gosme-studio:rollback-<id>-<timestamp>
```

---

## 5. Verification

```bash
curl -sSI https://gosme.my/ | head -n 10
curl -sSI https://gosme.my/templates/sajian-signature-desktop.png | grep -iE '^(HTTP|content-type)'
curl -sSI https://app.gosme.my/login | head -n 10
GOSME_SAAS_HOST=https://gosme.my ./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh
GOSME_SAAS_HOST=https://app.gosme.my ./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh
```

---

## 6. Offline Harness Test

```bash
bash docs/infrastructure/scripts/test-gosme-vm101-deploy-harness.sh
```
