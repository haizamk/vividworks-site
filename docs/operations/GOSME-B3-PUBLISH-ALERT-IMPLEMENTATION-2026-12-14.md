# GOSME B3 — publish-path alert implementation (Option 1)

**Implemented (UTC):** 2026-12-14  
**Owner:** Khairul (authorized post–48h soak **PASS**)  
**Approach:** vm100 **daily** synthetic publish E2E + existing **ops webhook** (`PROD_API_ALERT_WEBHOOK_URL` on host via `gosme-health-alert.env`)

---

## Components

| Artifact | Role |
|----------|------|
| `docs/infrastructure/scripts/prod-gosme-publish-smoke-vm100.sh` | Publish → edge 200 → unpublish → edge 404 (runs on vm100, no SSH hop) |
| `docs/infrastructure/scripts/prod-gosme-b3-publish-alert-wrapper.sh` | Sources webhook env; runs smoke; POST on failure |
| `docs/infrastructure/scripts/prod-gosme-b3-publish-alert-smoke.sh` | Manual run from repo (SSH smoke + webhook on fail) |
| `docs/infrastructure/scripts/install-vm100-b3-publish-alert-cron.sh` | Install `~/bin` scripts + crontab |

**Schedule:** `0 3 * * *` (**03:00 UTC** daily)  
**Log:** `~/logs/b3-publish-alert-smoke.log` on vm100  
**Slug:** `gosme-b3-smoke-YYYYMMDD` (I2 fixture user/gen/project — same as docker publish smoke)

---

## Verification (2026-12-14)

| Check | Result |
|-------|--------|
| Manual `prod-gosme-b3-publish-alert-smoke.sh` | **PASS** exit **0** — slug `gosme-b3-smoke-20261214`; edge **200** then **404** after unpublish (KV ~60s) |
| Webhook env present on vm100 | **yes** (`has_webhook=1`, value not read) |
| Cron installed | **yes** — `prod-gosme-b3-publish-alert-wrapper.sh` |
| Artifact | `/opt/cursor/artifacts/b3-first-smoke-run.log` |

### Controlled failure drill (2026-12-14T07:12:58Z)

| Step | Result |
|------|--------|
| Trigger | vm100 wrapper with invalid `GOSME_SMOKE_GENERATION_ID` (no customer publish) |
| Wrapper exit | **1** (expected) |
| Prod API after drill | **`ok:true`** (unchanged) |
| n8n **GOSME - Ops Webhook Alert** (`CIBkVa0ackHvsjxQ`) execution **732** | **VERIFIED** — started **07:12:58.833Z**; payload `text` contains `GOSME B3 publish-path smoke FAILED` + drill slug `gosme-b3-drill-fail-20261214T071258Z` |
| n8n execution status `error` | **By design** — workflow ends on **Stop and Error** (“Record alert”) for visibility in n8n failed-execution list |

Artifact: `/opt/cursor/artifacts/b3-failure-drill.log`

**Repeat drill (maintenance):**

```bash
# on vm100 — does not publish a real release
GOSME_SMOKE_GENERATION_ID=00000000-0000-0000-0000-000000000000 \
GOSME_SMOKE_SLUG=gosme-b3-drill-fail-$(date -u +%Y%m%dT%H%M%SZ) \
~/bin/prod-gosme-b3-publish-alert-wrapper.sh; echo exit=$?
```

**Still open:** Gmail/Telegram human notify (draft workflow); Laravel Option 2 coordinator webhook.

---

## Ops

```bash
# Manual synthetic (from repo / Cloud Agent)
./docs/infrastructure/scripts/prod-gosme-b3-publish-alert-smoke.sh

# Reinstall cron on vm100
./docs/infrastructure/scripts/install-vm100-b3-publish-alert-cron.sh
```

---

## Compliance

| Item | Met |
|------|-----|
| Mutates production (synthetic publish only) | **Yes** — authorized B3 |
| No new secrets in repo | **Yes** |
| Soak gate respected | **Yes** — after **PASS** |