# GOSME ACC — Phase K Scheduled Jobs & Deployed Automation Verification (E5)

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 16 December 2026 (inventory addendum **17 December 2026**) |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E5** scheduled jobs & deployed automation |
| **Related** | `GOSME-PHASE-K-MANUAL-SCRIPTS-OPERATOR-WORKFLOWS-VERIFICATION-v1.0.md` (E4), `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` |
| **E5 status** | **PARTIALLY VERIFIED — NOT COMPLETE** — **n8n** workflow graph **VERIFIED** (§15); **org/Origin** GitHub secret names **NOT VERIFIED**; Coolify **UI** schedules **NOT VERIFIED**; vm100 log lifetime gap remains |
| **Migration** | **Not authorized** |

### Classification labels

| Label | Meaning |
|-------|---------|
| **ACTIVE** | Confirmed scheduled or deployed invocation in inspected scope |
| **INACTIVE** | Inspected automation does not call L1/L2 / does not use `ADMIN_TOKEN` |
| **UNKNOWN** | Insufficient access or caller identity not established |
| **DOCUMENTATION ONLY** | Repo/metadata reference; runtime not confirmed |

**Evidence:** `[repo]` git · `[live]` read-only SSH/HTTP metadata (no legacy L1/L2 calls from this task)

### Primary verification timestamp (UTC)

| Window | Timestamp |
|--------|-----------|
| E5 SSH / Docker / log pass | **2026-12-16T15:05–15:12Z** |

---

## 1. Executive summary

| System | Inspected? | Legacy L1/L2 automation? |
|--------|------------|---------------------------|
| **Preview VPS** `51.79.159.241` | **Yes** (cron, Traefik logs, Coolify paths) | **No** cron; Traefik shows **few** L1/L2 lines in **current** log file (includes agent probes) |
| **vm100** production | **Partial** (crontab + script grep; nginx log **sudo blocked** on this pass) | **ACTIVE** cron for **health** and **B3 publish smoke** only — **INACTIVE** for L1/L2 |
| **n8n on Coolify (preview VPS)** | **No container found** | N/A — GOSME n8n lives on **`n8n.vividai.my`** per `[repo]` |
| **n8n deployed (`n8n.vividai.my`)** | **VERIFIED** (API inventory §15, **2026-12-17**) | **INACTIVE** for L1/L2 — health/webhook/design workflows only |
| **GitHub Actions** | Workflow YAML + run metadata | **INACTIVE** for L1/L2; secret **names** **NOT VERIFIED** |
| **Coolify metadata** | Application list + staging compose on disk | **No** post-deploy hooks found in compose YAML; env keys via UI/DB **NOT VERIFIED** |

**Conclusion:** No **confirmed** scheduled job or deployed workflow in inspected scope **successfully consumes** legacy L1/L2 with `ADMIN_TOKEN`. Staging Traefik logs show **reachable** L2 and occasional L1 traffic, but **caller identity** is mostly **UNKNOWN** (Cloudflare/client IPs, unauthenticated probes).

---

## 2. Hosts and systems inspected

| Host / system | Access method | Scope |
|---------------|---------------|--------|
| `51.79.159.241` | `VIVIDPREVIEW_SSH_*` | crontab spool, systemd timers, `coolify-proxy` Traefik logs, `/data/coolify/applications/*` |
| `vividworks-vm100` | `CURSOR_VM100_SSH_*` | Deploy-user crontab, `~/bin/*` script content (grep), partial nginx |
| GitHub `haizamk/vividworks-site` | Cursor GitHub MCP | 6 workflows, sample runs |
| `n8n.vividai.my` | — | **Not accessed** |
| Origin `khairul-haizam/vividworks-site` | — | **Not required** for E5 live pass |

---

## 3. E5-01 — Cron and scheduled jobs

### 3.1 Preview VPS (`51.79.159.241`)

| Check | Result | Classification |
|-------|--------|----------------|
| `/var/spool/cron/crontabs/*` | **Empty** (no user crontabs) | **INACTIVE** `[live]` |
| SSH user `crontab -l` | **Empty** | **INACTIVE** `[live]` |
| `/etc/cron.d` grep (inquir, ADMIN_TOKEN, grow-monthly) | **No matches** | **INACTIVE** `[live]` |
| systemd timers | Standard OS timers only (apt, logrotate, sysstat) | **INACTIVE** for GOSME legacy |

### 3.2 vm100 (`vividworks-vm100`)

| Schedule | Command (redacted) | Owner | L1/L2? | Classification |
|----------|-------------------|-------|--------|----------------|
| `*/5 * * * *` | `$HOME/bin/prod-api-health-watch-with-alert.sh` → `prod-api-health-watch.sh` | Deploy user crontab | **No** — `GET https://api.vividworks.my/api/health` only `[repo]` + live script grep | **ACTIVE** (health); **INACTIVE** (legacy) |
| `0 3 * * *` | `$HOME/bin/prod-gosme-b3-publish-alert-wrapper.sh` → publish smoke | Deploy user crontab | **No** L1/L2 in wrapper; posts webhook on failure `[repo]` | **ACTIVE** (B3 smoke); **INACTIVE** (legacy) |

| Check | Result |
|-------|--------|
| systemd timers (gosme/vivid) | **None** `[live]` |
| Script grep for `inquiries`, `grow-monthly`, `ADMIN_TOKEN` in health/B3 scripts | **No matches** `[live]` |

---

## 4. E5-02 — Deployed n8n

### 4.1 Coolify / preview VPS

| Check | Result | Classification |
|-------|--------|----------------|
| `docker ps` images matching `n8n` | **None** | **INACTIVE** on preview VPS |
| Suspected UUID containers (`gupd5tx…`, `5aqgnh…`) | POS / other apps — **not** n8n | **VERIFIED** `[live]` |

### 4.2 Canonical host `n8n.vividai.my` (`[repo]` README)

| Workflow (repo name) | Documented ID | Schedule / trigger | HTTP targets (repo TS) | L1/L2? |
|----------------------|---------------|--------------------|-------------------------|--------|
| GOSME - API Health Monitor | `hVb9F1OnXtmcyU57` | 5 min | `api.vividworks.my/api/health`, `api-staging.vividworks.my/api/health` | **No** |
| GOSME - API Health Error Handler | `os46ZHIchdv4uxzJ` | On error | (internal) | **No** |
| GOSME - Ops Webhook Alert | `CIBkVa0ackHvsjxQ` | Webhook | Forwards to `gosme-alert-notify` webhook | **No** |
| GOSME - Edge Delivery Watch | `4leorw9srUYJi5fN` | Daily 08:00 UTC | `https://demo-spae2e-demo.gosme.my/` | **No** |
| GOSME - Alert Notify | `SbKCCgc6OpKVaoo8` | Webhook (draft) | Email channel | **No** |

**Deployed state** (active flag, credential names, live node URLs): **NOT VERIFIED** — no n8n API, MCP, or UI access in this task.

**vm100 → n8n path:** Cron failures `POST` to `PROD_API_ALERT_WEBHOOK_URL` (documented pattern: `…/webhook/gosme-ops-alert`) — webhook **receiver**, not L1/L2 caller — **INACTIVE** for legacy endpoints.

---

## 5. E5-03 — GitHub Actions

### 5.1 Workflow definitions (`[repo]` + MCP list)

| Workflow | Path | `ADMIN_TOKEN` in YAML | Calls L1/L2 |
|----------|------|----------------------|-----------|
| Marketing verify | `marketing-verify.yml` | **Absent** | **No** |
| Deploy preview | `preview-deploy.yml` | **Absent** | **No** |
| Deploy marketing production | `production-deploy.yml` | **Absent** | **No** |
| Laravel API image (GHCR) | `laravel-docker-ghcr.yml` | **Absent** | **No** |
| Gosme worker verify | `gosme-worker-verify.yml` | **Absent** | **No** |
| Renderer verify | `renderer-verify.yml` | **Absent** | **No** |

### 5.2 Run metadata (sample)

| Workflow | Recent run (UTC) | Status | Legacy relevance |
|----------|------------------|--------|------------------|
| Marketing verify | 2026-12-15T13:14:46Z | success | **INACTIVE** |
| (others) | Not exhaustively sampled | — | **UNKNOWN** per-run logs without log download |

### 5.3 Secrets

| Item | Status |
|------|--------|
| Repository/org **secret names** (e.g. `ADMIN_TOKEN`) | **NOT VERIFIED** — API tool cannot list secrets |
| Workflow use of undocumented secrets | **UNKNOWN** |

**Classification:** **INACTIVE** in workflow **source**; **UNKNOWN** for encrypted secrets store.

---

## 6. E5-04 — Coolify (preview VPS)

| Item | Finding | Classification |
|------|---------|----------------|
| Coolify apps on disk | `cuasxybecmgbxocno5unto0x`, `6rsop9mwkmgnvccmmzd06z3r`, `gupd5txktpzj8am0ok2zjhj3`, `5aqgnhiz4qxpvs56kyik36el`, `wtresf9kmivsccafyvzmwmti` | **VERIFIED** `[live]` |
| Staging Laravel `docker-compose.yaml` | No literal `ADMIN_TOKEN` / `PLATFORM_ADMIN_ENABLED` in committed compose file on disk | **PARTIALLY VERIFIED** — live keys still via Coolify secret injection (E1) |
| `post_deploy` / scheduled task fields in compose | **Not found** in grep of application compose files | **INACTIVE** in on-disk compose |
| Coolify UI scheduled tasks | **NOT VERIFIED** |

---

## 7. E5-05 — Access log correlation

### 7.1 Preview VPS — host nginx (`/var/log/nginx/access.log`)

| Metric | Period | L1 count | L2 count | Classification |
|--------|--------|----------|----------|----------------|
| Host nginx | Current + `.1` (Dec 16 files) | **0** | **0** | **VERIFIED** `[live]` |

*Staging/API traffic is primarily on **Traefik**, not host nginx.*

### 7.2 Preview VPS — Traefik (`coolify-proxy` container `/traefik/access.log`)

| Metric | Period inspected | Count | Notes |
|--------|------------------|-------|-------|
| File size | ~**18 090** JSON lines (active file) | — | Rotated `.gz` siblings present |
| `GET /api/inquiries` (all hosts) | Current `access.log` | **5** | Includes `vividworks.my` (Express 404) and probes (`User-Agent: curl/8.5.0`, Cloudflare IPs) |
| `GET /api/inquiries` on **`api-staging.vividworks.my`** | Same file | **1** | **401**, `curl/8.5.0`, Dec 16 ~14:53Z (matches E1 unauthenticated probe window) |
| `PUT …/sandbox-catalog/grow-monthly` | Same file | **3** | Staging **401** and platform-staging **404** probes; **not** proof of tokenized operator use |

**Source identity:** Log provides **Cloudflare** `Cf-Connecting-Ip` / `ClientHost` — **no** end-operator identity. **Zero** entries does not prove zero historical use (rotation, other edges).

### 7.3 vm100 production nginx

| Metric | This E5 pass | Prior E3 pass (2026-12-16T14:58Z) |
|--------|--------------|-----------------------------------|
| `sudo` log read | **Denied** (password required) | **0** L1/L2 in `access.log` + `.1` + scanned `.gz` |

**Classification:** Production vm100 L1/L2 log correlation **PARTIALLY VERIFIED** (rely on E3 for counts; E5 could not re-read with sudo).

---

## 8. Consumer inventory (E5)

| ID | Consumer | Op. class. | Evidence | Owner known? | Migration note |
|----|----------|------------|----------|--------------|----------------|
| **E5-C01** | vm100 `prod-api-health-watch` cron | **ACTIVE** / **INACTIVE** L1/L2 | `[live]` crontab + `[repo]` script URL | Deploy user | None for legacy |
| **E5-C02** | vm100 B3 publish smoke cron | **ACTIVE** / **INACTIVE** L1/L2 | `[live]` crontab + `[repo]` wrapper | Deploy user | None for legacy |
| **E5-C03** | Preview VPS crontab | **INACTIVE** | Empty spool `[live]` | — | — |
| **E5-C04** | n8n GOSME health monitor (repo) | **DOCUMENTATION ONLY** deployed | `[repo]` TS + README IDs | Ops | Align with platform health later |
| **E5-C05** | n8n live on `n8n.vividai.my` | **UNKNOWN** | No runtime inspect | — | Owner export sanitized workflows |
| **E5-C06** | GitHub Actions CI | **INACTIVE** (YAML) | `[repo]` + MCP | GitHub | PHPUnit uses test token locally in jobs — **UNKNOWN** without job log scrape |
| **E5-C07** | Coolify scheduled hooks | **INACTIVE** (compose on disk) | `[live]` grep | — | UI may differ — **UNKNOWN** |
| **E5-C08** | Traefik L1/L2 hits (staging) | **UNKNOWN** caller | **3+1** lines current file | **No** | Monitor before token retirement |
| **E5-C09** | External curl to `vividworks.my` L1 | **UNKNOWN** | Traefik 404 lines | **No** | Express marketing; token absent |

---

## 9. Inventory cross-reference (R-rows)

| Row | E5 update |
|-----|-----------|
| **R-15** | **PARTIALLY VERIFIED:** vm100 crons **ACTIVE** but **not** L1/L2; preview **no** cron; n8n **not** on Coolify preview; **`n8n.vividai.my` deployed workflows NOT VERIFIED** — treat as **UNKNOWN** until owner export |
| **R-07** | Reinforced **INACTIVE** scheduled legacy on vm100 (health/B3 only) |
| **R-06** | Traefik shows **reachable** L2 on staging in current log window; **no** scheduled caller identified |

---

## 10. Access limitations and unverified areas

1. **n8n.vividai.my** — no read-only API/session; active/published workflow graph **NOT VERIFIED**.
2. **GitHub Actions secrets** — names and values **NOT VERIFIED**.
3. **vm100 nginx logs** — `sudo` password required on E5 pass (E3 counts used with caveat).
4. **Coolify UI** — scheduled tasks and injected env not exported.
5. **Cloudflare** — edge logs not inspected; Traefik sees CF client IPs only.
6. **Log retention** — partial file only; **cannot** infer lifetime usage.

---

## 11. E5 completion status

| Criterion | Met? |
|-----------|------|
| E5-01 cron/timers (preview + vm100) | **Yes** (preview complete; vm100 crontab complete) |
| E5-02 deployed n8n | **No** — host not on preview Coolify; remote n8n not accessed |
| E5-03 GitHub Actions metadata | **Partial** — workflows/runs yes; secrets no |
| E5-04 Coolify hooks/schedules | **Partial** — on-disk compose only |
| E5-05 access logs | **Partial** — Traefik yes; vm100 sudo blocked |

**E5:** **PARTIALLY VERIFIED — NOT COMPLETE**. **Do not** mark **VERIFIED**.

---

## 12. Recommended E6 next step

Gate-prep **E6** (Termius / operator workflows) plus closing E5 gaps:

1. Owner **sanitized n8n export** from `n8n.vividai.my` (workflow names, HTTP URLs, active flags; no credentials).
2. Owner list of **GitHub/org secret names** (not values) confirming absence of `ADMIN_TOKEN`.
3. Owner confirmation whether **Coolify UI** defines scheduled tasks for Laravel staging app.
4. **Termius / laptop** — acknowledge saved curls and env snippets (E4 **E4-24**).
5. Optional: **Cloudflare** HTTP filter reports for `/api/inquiries` and `sandbox-catalog/grow-monthly` over 90 days.

---

## 13. Operational integrity confirmation

- No scheduled scripts or n8n workflows were executed or triggered.
- No HTTP requests to L1/L2 were made in this task.
- No secret values read, printed, or exported.
- No configuration, workflow, Coolify, container, database, or deployment changes.
- No commit or push.
- Uncommitted/untracked work preserved.

---

## 14. E6 finalization addendum (read-only, 2026-12-17 UTC)

Pass scope: close **technically verifiable** E5 carry-over items for **E6 finalization**; **no** L1/L2 HTTP; **no** secret values.

| E5 gap (§10 / E6 §6) | Result | Classification |
|----------------------|--------|----------------|
| **n8n.vividai.my** deployed | `GET /healthz` → **200** (reachability only) | **PARTIALLY VERIFIED** — instance up; **workflow names/URLs/active NOT VERIFIED** |
| **GitHub secret names** | Repo workflows: **no** `ADMIN_TOKEN` in YAML `[repo]`; sample **`marketing-verify`** job log (run `49548548034`, 2025-12-15): **no** `ADMIN_TOKEN`, `/api/inquiries`, or `grow-monthly` strings | **PARTIALLY VERIFIED** — **org/environment secret name list still NOT VERIFIED** |
| **Coolify UI schedules** | Grep `/data/coolify/applications/*` trees: **no** `schedule` / `cron` / `post_deployment` fields in on-disk compose/metadata | **PARTIALLY VERIFIED** on-disk — **UI may differ — NOT VERIFIED** |
| **Staging Laravel env on disk** | Under `cuasxybecmgbxocno5unto0x/`, multiple `.env*` files contain **`ADMIN_TOKEN=` key** (values **not** read or logged) | **PARTIALLY VERIFIED** — confirms **key presence** for R-13; **operational use UNKNOWN** |
| **vm100 nginx L1/L2** | Deploy-user **sudo**: `zgrep` archives → **0** lines matching `/api/inquiries`; current `access.log` grep **not** reliable for deploy user | **PARTIALLY VERIFIED** — consistent with **E3** zero counts in reviewed window; **not** lifetime proof |
| **Traefik caller attribution** | Not re-opened (rotation); Dec 16 E5 counts stand | **UNRESOLVED** |

**E5 status after addendum:** **PARTIALLY VERIFIED — NOT COMPLETE** (unchanged). See `GOSME-PHASE-K-K-GATE-1-READINESS-REPORT-v1.0.md` §5.

---

## 15. n8n full workflow inventory (`n8n.vividai.my`) — 2026-12-17 UTC

**Method:** Read-only **n8n Public API** (`GET /api/v1/workflows`, `GET /api/v1/executions?limit=20`) with instance API key from Cursor environment. **No** workflow create/edit/delete; **no** credential values read; **no** workflow execution triggered beyond normal scheduled production traffic already running.

**Summary**

| Metric | Value |
|--------|--------|
| Total workflows | **14** |
| **Active** | **7** |
| **Inactive** | **7** |
| L1/L2 path references (`/api/inquiries`, `grow-monthly`, `sandbox-catalog`) | **0** |
| `ADMIN_TOKEN` / `VIVIDWORKS_ADMIN_TOKEN` in node parameters (string scan) | **0** |
| Confirmed **operational L1/L2 consumers** | **None** |
| Recent executions (sample **20**) | All **success** on active **`hVb9F1OnXtmcyU57`** GOSME API Health Monitor (~5 min cadence) |

**Inventory (sanitized)**

| ID | Name | Active | Trigger type | Primary HTTP destinations (method + host/path prefix) | L1/L2 or legacy token refs |
|----|------|--------|--------------|--------------------------------------------------------|----------------------------|
| `hVb9F1OnXtmcyU57` | GOSME - API Health Monitor | yes | Schedule | `GET api.vividworks.my/api/health`; `GET api-staging.vividworks.my/api/health` | **none** |
| `os46ZHIchdv4uxzJ` | GOSME - API Health Error Handler | yes | Error workflow | (none — sub-workflow) | **none** |
| `CIBkVa0ackHvsjxQ` | GOSME - Ops Webhook Alert | yes | Webhook `gosme-ops-alert` | `POST n8n.vividai.my/webhook/gosme-alert-notify` | **none** |
| `SbKCCgc6OpKVaoo8` | GOSME - Alert Notify (email) | yes | Webhook `gosme-alert-notify` | (email nodes — no VividWorks API URLs) | **none** |
| `4leorw9srUYJi5fN` | GOSME - Edge Delivery Watch | yes | Schedule (daily) | `GET demo-spae2e-demo.gosme.my/` | **none** |
| `fg1kGKB6ciYADxu9` | VividAI - Design Agent | yes | Webhook `vividai/design-agent` | `GET preview.vividai.my/.../catalog.json`; `POST openrouter.ai/...` | **none** |
| `EpoNrALDshpy2D0a` | My workflow | yes | Webhook `generate-website` | `preview.vividai.my`; `openrouter.ai` | **none** |
| `RZ2PJn0z8AVFCaZZ` | GOSME - API Health Monitor | no | Schedule | same health URLs as active monitor | **none** (duplicate) |
| `UMJxbhiloVD7U1gS` | GOSME - API Health Monitor | no | Schedule | same | **none** (duplicate) |
| `WSNe6kiEUaowlK8K` | GOSME - API Health Monitor | no | Schedule | same | **none** (duplicate) |
| `ufL9hGv4dKSkreYG` | GOSME - Edge Delivery Watch | no | Schedule | `GET demo-spae2e-demo.gosme.my/` | **none** (duplicate) |
| `sdbCW1olkS0QeMFf` | VividAI - Design Agent (Async) | no | Webhook `vividai/design-agent-async` | `POST api-staging.vividworks.my/api/ai/design-callback`; n8n webhook | **none** (platform callback, not L1/L2) |
| `1qYUZKux874l2yxL` | TEMP - Auth Probe | no | Webhook `vividai-auth-probe` | (no outbound HTTP) | **none** |
| `XGKiGRcXh1TIJPx2` | Ujian Pertama - Khairul | no | Manual | (no HTTP) | **none** |

**Classification:** All inspected workflows are **INACTIVE** for legacy **L1/L2** consumption. GOSME monitors are **ACTIVE** operational **health** checks only (**R-15** narrowed). VividAI workflows call **staging design callback** and third-party LLM APIs — **not** inquiries bearer routes.

**Repo alignment:** Canonical IDs in `docs/infrastructure/n8n/README.md` match live **`hVb9F1OnXtmcyU57`**, **`os46ZHIchdv4uxzJ`**, **`CIBkVa0ackHvsjxQ`**, **`4leorw9srUYJi5fN`**, **`SbKCCgc6OpKVaoo8`**.

**Workflow changes this task:** **None** (inventory only; owner authorizes future management per OQ-E6-5).

---

## 16. GitHub secret **names** verification (read-only) — 2026-12-17 UTC

**Method:** `gh secret list` / GitHub REST for **`haizamk/vividworks-site`** (public mirror; same workflow YAML as Origin when synced). **No** secret values retrieved.

| Store | Result |
|-------|--------|
| **Repository secrets** (`haizamk/vividworks-site`) | **VERIFIED** — names: `MARKETING_VITE_CONTACT_EMAIL`, `VIVIDPREVIEW_SSH_KEY` only. **No** `ADMIN_TOKEN`, **no** `VIVIDWORKS_ADMIN_TOKEN`, **no** L1/L2-related names. |
| **Repository environments** | **VERIFIED empty** — `environments: []` on mirror repo. |
| **Organization secrets** (`orgs/haizamk/actions/secrets`) | **NOT VERIFIED** — API **404** (insufficient scope or no org store). |
| **Origin** `khairul-haizam/vividworks-site` | **NOT VERIFIED** — Actions secrets API **404** from this agent token (may differ from mirror). |

**Owner OQ-E6-6:** **UNKNOWN** for organization and Origin canonical stores.

**E5 status after §15–§16:** **PARTIALLY VERIFIED — NOT COMPLETE** — n8n L1/L2 consumer question **closed INACTIVE**; GitHub **org/Origin** naming gap remains.