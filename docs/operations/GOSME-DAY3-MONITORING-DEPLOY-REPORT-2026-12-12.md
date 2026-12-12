# GOSME — Day 3: Monitoring & deployment reliability

**Date (UTC):** 2026-12-12  
**Repo commit (report baseline):** `e298aaa` (prior); Day 3 changes on branch `main` after this doc  
**Production mutation during Day 3:** **No** vm100/nginx/Docker/DB/Cloudflare changes. **n8n workflow published** on existing `n8n.vividai.my` instance.

---

## 1. Objectives (Day 3)

| Objective | Status |
|-----------|--------|
| External health-failure alerting (n8n / Uptime Kuma) | **PARTIAL — VERIFIED** (n8n); Uptime Kuma **NOT STARTED** |
| Docker image retention + GHCR review | **DECISION RECORDED** |
| Validate deploy / rollback procedures | **VERIFIED** (read-only + script) |
| Avoid unnecessary production changes | **MET** |

---

## 2. External alerting (G-ALERT — API health slice)

### 2.1 n8n monitor (implemented)

| Item | Value |
|------|--------|
| **Workflow** | [GOSME - API Health Monitor](https://n8n.vividai.my/workflow/hVb9F1OnXtmcyU57) |
| **Workflow ID** | `hVb9F1OnXtmcyU57` |
| **Schedule** | Every **5** minutes |
| **Checks** | `GET https://api.vividworks.my/api/health` and `GET https://api-staging.vividworks.my/api/health` (`ok === true`) |
| **Failure signal** | **Stop and Error** node → failed execution (visible in n8n history; hook for Error Trigger / email when owner adds credentials) |
| **Manual test** | Execution **#146** — **success** @ `2026-12-12T06:59:16Z` |
| **Source in repo** | `docs/infrastructure/n8n/gosme-api-health-monitor.workflow.ts` |

**Classification:** **PARTIAL** for full **OPS-PILOT-1 G-ALERT** (publish-pipeline / mirror / KV failures not covered). **VERIFIED** for **external** API health polling independent of vm100 cron.

### 2.2 vm100 cron (unchanged runtime)

| Item | Value |
|------|--------|
| Script | `docs/infrastructure/scripts/prod-api-health-watch.sh` |
| Cron | `*/5` on vm100 (Day 2 evidence) |
| Day 3 code change | Optional `PROD_API_ALERT_WEBHOOK_URL` POST on failure (**not deployed** to vm100 in Day 3) |

### 2.3 Uptime Kuma

No Uptime Kuma URL or credentials in repo or agent environment. **NOT STARTED** — recommended owner adds HTTP monitor mirroring the same two URLs (duplicate of n8n is acceptable for redundancy).

### 2.4 Publish-pipeline alerting

**NOT STARTED** — would require synthetic publish failure test or Worker/KV metrics (out of Day 3 scope; Day 5 **G-RTO** / full **G-ALERT**).

---

## 3. Docker image retention & GHCR

### 3.1 Current state (vm100, read-only)

| Image tag | Approx. age at audit | Notes |
|-----------|---------------------|--------|
| `vividworks-laravel-production:00352a9…` | Running (healthy) | Live |
| `vividworks-laravel-production:d73deba…` | Previous build | Rollback candidate |

`docker system df`: ~**676 MB** images, **~675 MB** reclaimable if old tags pruned.

Preview VPS likely retains `/tmp/prod-api-image-<commit>.tar.gz` from Phase C transfers — **NOT VERIFIED** in Day 3 (no preview SSH in this pass).

### 3.2 Owner decision (recorded)

| Option | Recommendation |
|--------|----------------|
| **Short term** | Keep **last 2** `vividworks-laravel-production:<commit>` tags on vm100; prune older tags after each successful deploy + 48h stability |
| **Medium term** | Push images to **GHCR** `ghcr.io/<owner>/vividworks-laravel-production:<sha>`; vm100 `docker pull` instead of `scp` tarballs |
| **Tarballs** | Delete preview `/tmp/prod-api-image-*.tar.gz` older than **7 days** after load confirmed |

**Status:** **DECISION RECORDED** — **GHCR automation NOT IMPLEMENTED** (needs `GITHUB_TOKEN` workflow + vm100 registry auth).

---

## 4. Deploy & rollback validation

### 4.1 Read-only evidence (vm100)

- Nginx backups: `vividworks-api.pre-docker-api-20261212T051539Z`, `.pre-proxy-20261212T054924Z` — **present**
- Compose dir: `~/vividworks-api-docker/` with `docker-compose.yml` + `.env` — **present**
- Live proxy: `proxy_pass http://127.0.0.1:18080` — **present**
- Rollback steps: `deploy/prod-api-laravel-docker/README.md` §Rollback — **documented**, not executed

### 4.2 Scripted check

```bash
./docs/infrastructure/scripts/validate-gosme-deploy-readiness.sh
```

Runs public health curls + optional SSH host checks. **Executed Day 3** — exit **0** (evidence in agent log).

### 4.3 Deploy path (not re-run)

Canonical: `./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh [COMMIT]` — validated by prior Phase C smoke; **no live deploy** in Day 3.

---

## 5. Findings summary

| ID | Finding | Class |
|----|---------|--------|
| D3-01 | n8n health monitor **published** + manual run **success** | **VERIFIED** |
| D3-02 | vm100 cron health unchanged | **STABLE** |
| D3-03 | GHCR / prune policy documented | **PARTIAL** (decision only) |
| D3-04 | Rollback artifacts on vm100 | **VERIFIED** |
| D3-05 | Uptime Kuma | **NOT STARTED** |
| D3-06 | Publish-failure pager | **NOT STARTED** |
| D3-07 | n8n email/Slack on failure | **NOT STARTED** (no creds; use Error Trigger workflow when ready) |

---

## 6. Recommended next steps (not done in Day 3)

1. Add n8n **Error Trigger** child workflow → Gmail/Telegram when owner attaches credential.
2. Optionally set `PROD_API_ALERT_WEBHOOK_URL` on vm100 to n8n webhook (maintenance window).
3. Implement GHCR push in CI + `docker pull` on vm100 (reduces preview tarball retention risk).
4. Day 5: complete **G-RTO** + full **G-ALERT** for publish path.

---

## 7. Confirmation

**No** production API redeploy, container restart, nginx edit, database write, or Cloudflare change was performed in Day 3.