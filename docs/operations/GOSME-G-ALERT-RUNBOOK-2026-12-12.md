# GOSME — G-ALERT runbook (operations)

**Date (UTC):** 2026-12-12  
**Last updated (UTC):** 2026-12-14 — B3 vm100 daily publish-path smoke  
**Status:** **PARTIAL — OPERATIONAL** (API health + webhook + edge daily watch + **B3 scheduled synthetic publish** on vm100)  
**Scope:** Production + staging **control plane** and **edge delivery** for `*.gosme.my`  
**Related:** OPS-PILOT-1 `G-ALERT`, Day 3 report `GOSME-DAY3-MONITORING-DEPLOY-REPORT-2026-12-12.md`

---

## 1. What is monitored today

| Signal | Mechanism | Interval | On failure |
|--------|-----------|----------|------------|
| Prod API `https://api.vividworks.my/api/health` | n8n [GOSME - API Health Monitor](https://n8n.vividai.my/workflow/hVb9F1OnXtmcyU57) | 5 min | Workflow **error** → [Error Handler](https://n8n.vividai.my/workflow/os46ZHIchdv4uxzJ) |
| Staging API `https://api-staging.vividworks.my/api/health` | Same n8n workflow | 5 min | Same |
| Prod API (duplicate) | vm100 cron → `~/bin/prod-api-health-watch-with-alert.sh` | 5 min | Exit **1** + POST to ops webhook on failure |
| Edge delivery `demo-spae2e-demo.gosme.my` | n8n [Edge Delivery Watch](https://n8n.vividai.my/workflow/4leorw9srUYJi5fN) | Daily 08:00 UTC | Workflow **error** if non-2xx |
| Publish/unpublish E2E (synthetic) | **vm100 cron** `prod-gosme-b3-publish-alert-wrapper.sh` | **Daily 03:00 UTC** | Exit **1** + POST ops webhook on failure; log `~/logs/b3-publish-alert-smoke.log` |
| Publish/unpublish E2E | **Manual scripts** | On demand | `prod-gosme-b3-publish-alert-smoke.sh`, `prod-gosme-docker-publish-smoke.sh`, `prod-gosme-pilot-e2e.sh` |

**Success criteria:** HTTP **200** and JSON `"ok":true` (API); edge pilot scripts expect **200** after publish, **404** after unpublish (allow **≤60 s** KV propagation — see Day 4).

---

## 2. Alert routing (current vs target)

| Channel | Status | Action |
|---------|--------|--------|
| n8n failed execution | **LIVE** | Health monitor + Error Handler + Webhook alert workflows |
| Ops webhook | **LIVE** | `POST https://n8n.vividai.my/webhook/gosme-ops-alert` JSON `{"text":"..."}` |
| n8n → Gmail | **DRAFT** | Workflow `SbKCCgc6OpKVaoo8` — OAuth then publish (`GOSME-N8N-GMAIL-TELEGRAM-ALERTS.md`) |
| n8n → Telegram | **NOT STARTED** | Bot token in n8n; same doc |
| Uptime Kuma (preview) | **INSTALLED** | `127.0.0.1:3001`; owner configures monitors |
| vm100 cron log | **LIVE** | `~/logs/api-health-watch.log` |
| Uptime Kuma | **NOT STARTED** | Optional duplicate HTTP monitors |
| Pager / on-call roster | **NOT STARTED** | Owner decision |

**Repo source (n8n):** `docs/infrastructure/n8n/gosme-api-health-monitor.workflow.ts`

---

## 3. Response playbook — API health down

1. **Confirm** from external network:  
   `curl -fsS https://api.vividworks.my/api/health`  
   `curl -fsS https://api-staging.vividworks.my/api/health`
2. **vm100 container:**  
   `docker ps --filter name=vividworks-laravel-production`  
   `curl -fsS http://127.0.0.1:18080/api/health`
3. **Logs:**  
   `docker logs --tail 100 vividworks-laravel-production`  
   (Host nginx error log requires sudo — see Day 2 stability report.)
4. **If container unhealthy:** follow **G-RTO** §3 (API stack) — do **not** migrate DB or change KV bindings without hub dump gate.
5. **Record** incident start/end in ops log; link hub dump if DB touched.

---

## 4. Response playbook — publish / edge failure

**B3 automated:** vm100 daily synthetic smoke (fixture I2 + `gosme-b3-smoke-YYYYMMDD` slug). Webhook text prefix `GOSME B3 publish-path smoke FAILED`. **Success run:** 2026-12-14 (`gosme-b3-smoke-20261214`). **Failure drill:** 2026-12-14 — n8n execution **732** on Ops Webhook Alert (intentional invalid generation id; see B3 implementation doc).

Also triggered by customer report, failed pilot script, or failed manual smoke:

| Symptom | First checks |
|---------|----------------|
| Publish API 5xx | Container logs; Central PG connectivity; `SITE_PUBLISH_R2_ENABLED`; R2 token in `.env` (names only in docs) |
| Publish OK, edge **404** | Wait **up to 60 s** (KV); verify Worker route `*.gosme.my/*`; KV key `pub:gosme.my:{slug}` |
| Edge **200** after unpublish | KV propagation — wait **≤60 s**; re-check publication row `active_release_id` |
| Wrong content on slug | `POST …/publication/rollback` — see **G-RTO** §4 |

**Synthetic check (maintenance window):**

```bash
./docs/infrastructure/scripts/prod-gosme-b3-publish-alert-smoke.sh
./docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh
# or Day 4 pilot:
GOSME_PILOT_SLUG=gosme-pilot-<label> ./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```

**Install / reinstall vm100 cron:** `./docs/infrastructure/scripts/install-vm100-b3-publish-alert-cron.sh` (requires `gosme-health-alert.env` on host).

---

## 5. Gaps (OPS-PILOT-1 full acceptance)

| Gap | Owner action |
|-----|----------------|
| Publish-failure paging (B3) | **LIVE** — vm100 daily synthetic smoke + webhook; Gmail/Telegram optional; Option 2 coordinator hook still open |
| Uptime Kuma redundancy | Optional |
| Worker/R2/KV metrics in CF dashboard | Manual watch until automated |

---

## 6. References

- `docs/infrastructure/scripts/prod-api-health-watch.sh`
- `docs/infrastructure/scripts/prod-gosme-b3-publish-alert-smoke.sh`
- `docs/infrastructure/scripts/install-vm100-b3-publish-alert-cron.sh`
- `docs/operations/GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md`
- `docs/operations/GOSME-G-RTO-RUNBOOK-2026-12-12.md`