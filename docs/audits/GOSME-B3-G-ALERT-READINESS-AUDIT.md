# GOSME B3 — G-ALERT publish-failure alert readiness audit

**Audit date (UTC):** 2026-12-12  
**Task:** Cursor Task 1 — **READ-ONLY** (no implementation)  
**Auditor:** Cursor Cloud Agent  
**Scope:** Production publish path, existing monitoring, B3 options (scheduled smoke vs event-driven vs OD-13)  
**Related governance:** B3 / **G-ALERT** publish slice, **OPS-PILOT-1** §(3), **OD-13**, `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md`

---

## Approved brand and domain architecture (owner official — 2026-12-12)

This audit assumes the following **authoritative** split (no DNS/Worker/config changes implied by this section):

| Brand | Role | Hostnames |
|-------|------|-----------|
| **GOSME** (`gosme.my`) | Customer-facing SaaS product and published customer sites | Production sites: `{slug}.gosme.my` · Staging sites: `demo-{slug}.gosme.my` |
| **VividWorks** (`vividworks.my`) | Parent company / technology brand; control-plane API | Production API: `api.vividworks.my` · Staging API: `api-staging.vividworks.my` |

**Do not** reintroduce **`*.staging.gosme.my`** as customer browse. **48h production soak:** preserve current working architecture; B3 implementation must not alter domain or edge bindings during soak.

Governance register: **GOSME-BRAND-DOMAIN-ARCH** (see `docs/governance/GOSME-OWNER-DECISIONS-2026-12-12.md`).

---

## 1. Executive summary

Production **GOSME publish and edge delivery are technically live**, but **automated publish-failure paging (B3) is not implemented**. Today’s monitoring covers **API health**, a **duplicate vm100 cron → n8n ops webhook**, **daily HTTP check of one static staging edge URL** (`demo-spae2e-demo.gosme.my`), and **on-demand** publish E2E shell scripts. None of these continuously prove that a **full publish → R2/KV → customer browse** cycle succeeds for production.

The Laravel control plane can return **HTTP 201** with `received: true` while **R2 mirror and/or KV sync fail silently** when `SITE_PUBLISH_R2_STRICT` and `SITE_PUBLISH_KV_STRICT` are false (defaults). Therefore B3 detection must include **edge verification** and/or **explicit delivery checks**, not API status alone.

**Recommendation (for a later, separately authorized implementation):** adopt **Option 1** in a **low-risk form** — **scheduled synthetic publish E2E** using the **existing fixture + dedicated smoke slug**, invoked from **vm100 cron** (same operational pattern as `prod-api-health-watch.sh`), alerting via **existing `PROD_API_ALERT_WEBHOOK_URL` → n8n ops webhook**, with **conservative retry windows** for KV (~60s) and **mandatory unpublish cleanup**. Do **not** start scheduled prod publishes during the active **48h soak** without explicit owner authorization. **Option 2** (event-driven) has **no production-ready signal today** without application changes. **Option 3 (OD-13)** remains a valid **interim** owner decision but leaves **material blind spots** documented in §4 and §6.

---

## 2. Existing monitoring architecture

```mermaid
flowchart TB
  subgraph external [External observers]
    N8N_H[ n8n API Health Monitor every 5m ]
    N8N_E[ n8n Edge Delivery Watch daily ]
    N8N_W[ n8n Ops Webhook Alert POST ]
    N8N_EH[ n8n API Health Error Handler ]
    UK[ Uptime Kuma preview 127.0.0.1:3001 ]
  end
  subgraph vm100 [vm100 production API host]
    CRON[ cron every 5m prod-api-health-watch-with-alert.sh ]
    API[ Docker Laravel api /api/health ]
  end
  subgraph edge [Cloudflare edge]
    W[ Worker gosme-site-delivery ]
    KV[ KV slug index ]
    R2[ R2 releases ]
  end
  N8N_H --> API
  N8N_H -->|on error| N8N_EH
  CRON --> API
  CRON -->|on fail POST| N8N_W
  N8N_E -->|GET static demo slug| W
  UK -.->|NOT VERIFIED UI monitors| API
  API -.->|publish path not monitored| KV
  W --> KV
  W --> R2
```

**Repository-documented components**

| Layer | Artifact |
|--------|----------|
| Health shell | `docs/infrastructure/scripts/prod-api-health-watch.sh` |
| vm100 install | `docs/infrastructure/scripts/install-vm100-health-alert-webhook.sh` |
| Publish smoke (manual) | `docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh`, `prod-gosme-pilot-e2e.sh` |
| n8n sources | `docs/infrastructure/n8n/*.workflow.ts`, `docs/infrastructure/n8n/README.md` |
| Runbooks | `docs/operations/GOSME-G-ALERT-RUNBOOK-2026-12-12.md` |

**vm100 cron (read-only SSH, 2026-12-12 audit):** crontab entry runs `~/bin/prod-api-health-watch-with-alert.sh` every 5 minutes; files present: `~/bin/prod-api-health-watch.sh`, wrapper script, `~/bin/gosme-health-alert.env` (webhook URL stored on host — **value not inspected or recorded**).

**n8n live state:** Workflow IDs and paths are documented in repo README; **this audit did not call the n8n API** to confirm active/published versions (marked **NOT VERIFIED** for live n8n execution graph beyond repo sources and prior agent-run evidence cited in ops docs).

---

## 3. Current verified capabilities

| Capability | Evidence | Notes |
|------------|----------|--------|
| Prod/staging `/api/health` polling | `gosme-api-health-monitor.workflow.ts`; G-ALERT runbook | Does not exercise publish |
| Failed n8n health run escalation | Repo workflow + runbook `errorWorkflow` → Error Handler ID | **NOT VERIFIED** live link this audit turn |
| vm100 cron health + webhook on failure | `prod-api-health-watch.sh` lines 11–24; SSH crontab | Webhook on non-200 **and** body not `ok` |
| Ops webhook accepts POST | Documented + owner curl test (ops report) | GET returns 404 (expected) |
| Daily edge GET one static URL | `gosme-edge-delivery-watch.workflow.ts` | **Not** publish-path synthetic |
| Manual publish E2E scripts | `prod-gosme-docker-publish-smoke.sh`, `prod-gosme-pilot-e2e.sh` | Fixture I2 IDs documented in scripts |
| KV timing evidence | Day 4 / follow-up pilot reports | Publish edge ~0–5s; unpublish 404 ~56s (12×5s polls) |
| Uptime Kuma container on preview | `install-uptime-kuma-preview.sh`, `GOSME-UPTIME-KUMA-2026-12-12.md` | **UI monitors NOT VERIFIED** |
| Gmail n8n notify | `gosme-alert-notify.workflow.ts`, workflow ID in README | **DRAFT** — requires Gmail OAuth |

---

## 4. Missing publish-path alert capabilities

| Gap | Impact |
|-----|--------|
| No scheduled **publish → activate → edge 200 → unpublish → edge 404** probe | R2/KV/Worker regressions undetected until customer report or manual script |
| No alert on `site_publish.r2_mirror_failed` / `site_publish.kv_sync_failed` logs | Silent delivery drift while API returns success |
| No distinction between **customer slug** failure and **platform** failure in monitoring | Synthetic slug required for B3 |
| Edge watch only hits **pre-existing** `demo-spae2e-demo` | Does not validate publish API, R2 upload, or KV write after publish |
| **OPS-PILOT-1** full criterion (3): synthetic publish failure produces alert with test evidence | **NOT MET** per roadmap §OPS-PILOT-1 |

---

## 5. Production publish path (audit A)

### 5.1 Request flow

| Step | Component | Location |
|------|-----------|----------|
| 1 | HTTP `POST /api/generations/{generationId}/publish` (+ optional `slug`) | `laravel/routes/api.php` → `PublishGenerationController` |
| 2 | Authorize + render SiteSpec → disk release | `SiteReleasePublisher::publish` |
| 3 | R2 mirror (best-effort) | `SitePublishDeliveryCoordinator::afterReleaseCreated` |
| 4 | If slug provided: activate publication + KV sync | `SitePublicationActivator::activate` → `afterPublicationChanged` |
| 5 | Edge delivery | Worker `workers/gosme-site-delivery/src/index.ts` |

### 5.2 Failure modes and observability

| Failure point | Symptom / API behavior | Observable today? | Notification today? |
|---------------|------------------------|-------------------|---------------------|
| **API / auth / validation** | 4xx/5xx; `received: false` + `error_code` | Health only (indirect) | API health monitors only |
| **No SiteSpec** | 422 `no_sitespec` | Same | Same |
| **Renderer failure** | 422 `render_failed` | Same; logs in container | No dedicated alert |
| **Disk release collision / manifest** | 422 `release_collision` / `invalid_manifest` | Same | No |
| **R2 mirror failure** | **Still 201** if release row created; `Log::warning('site_publish.r2_mirror_failed')` unless `r2.strict` | Container logs; not monitored | **None** |
| **KV sync failure on activate** | **Still 201** with `publication` unless strict; warning `site_publish.kv_sync_failed` | Logs | **None** |
| **Slug activate validation error** | **201** with `publication_error` key; release exists without public site | API response body only | **None** |
| **Worker: missing KV index** | Edge 404 JSON | Edge watch **only** if broken slug is the watched URL | Daily edge workflow |
| **Worker: R2 object missing** | Edge 404 “Fail tidak dijumpai” | Same | Same |
| **KV eventual consistency** | Delay up to ~60s before 200/404 | Scripts poll up to 20×5s | N/A (timing, not failure) |
| **Customer browse after “successful” publish** | 200 delayed or never | **Not** inferred from publish HTTP 201 | **None** |

**Critical code references**

- Publish orchestration: `SiteReleasePublisher::publish` — render, disk copy, `afterReleaseCreated`, success result (`laravel/app/Support/SiteRender/SiteReleasePublisher.php`).
- Best-effort delivery: `SitePublishDeliveryCoordinator` — R2/KV try/catch, warn + optional strict throw (`laravel/app/Support/SitePublish/Cloudflare/SitePublishDeliveryCoordinator.php`).
- HTTP semantics: `PublishGenerationController` — 201 with `received: true` even when slug activation fails in catch (`laravel/app/Http/Controllers/Api/PublishGenerationController.php` lines 28–81).
- Strict flags default false: `laravel/config/site-publishing.php` (`SITE_PUBLISH_R2_STRICT`, `SITE_PUBLISH_KV_STRICT`).
- Worker resolution: KV → R2 GET (`workers/gosme-site-delivery/src/index.ts`).

---

## 6. Failure-point matrix

| Failure point | Existing detection | Existing notification | Evidence | Remaining gap |
|---------------|-------------------|----------------------|----------|---------------|
| API down | n8n + vm100 cron health | Webhook + n8n error | Scripts, runbook | Does not cover publish-specific failures |
| Render fail on publish | None automated | None | Controller returns 422 | B3 |
| R2 mirror fail (non-strict) | None | None | Coordinator logs warning | **Silent customer impact** if KV OK but R2 stale (edge uses R2) |
| KV sync fail (non-strict) | None | None | Coordinator logs warning | Edge 404 while API “succeeded” |
| Publish 201 + bad slug | None | None | `publication_error` in JSON | Ops must inspect response |
| Edge stale after unpublish | None automated | None | Pilot ~56s | False positive risk if alert too aggressive |
| Real customer publish fail | Customer report / manual scripts | None | G-ALERT §4 | B3 |
| Long-lived demo slug down | Daily n8n edge GET | n8n workflow error | `gosme-edge-delivery-watch.workflow.ts` | Not equivalent to publish-path |

---

## 7. Option comparison (no implementation)

### Option 1 — Scheduled n8n / synthetic publish smoke

| Criterion | Assessment |
|-----------|------------|
| Detect publish-path failures? | **Yes**, if script/API path includes **edge GET 200** after activate and optional unpublish cleanup |
| Dedicated fixture/slug? | **Yes** — scripts already use I2 fixture; use reserved `gosme-alert-smoke-*` or date-stamped slug; avoid customer slugs |
| Prove browse availability? | **Only with edge HTTP check**; API 201 insufficient |
| KV consistency | Use **≥60–100s** max wait publish; unpublish 404 tolerate **≤60–75s** (pilot evidence); avoid alerting before retry budget exhausted |
| False alerts | Unpublish step can see transient **200** after unpublish (pilot: 11×200 then 404); alert on **final** failed state only; dedupe via single cron slot |
| n8n-only implementation | **Hard:** publish today uses `docker exec` + tinker in scripts; n8n would need **SSH to vm100** or **Sanctum token** to `POST .../publish` — both are sensitive and mutate prod |
| Safest variant (later) | **vm100 cron** runs wrapper script (clone of `prod-gosme-docker-publish-smoke.sh`) → on exit 1 POST existing ops webhook — **parallel to health-watch** |
| Operational risk | **Mutates prod** every run (release rows, R2 objects, KV); must unpublish + accept soak constraints |
| Maintenance | Low if reusing existing scripts; schedule weekly/daily off-peak |

### Option 2 — Event-driven publish failure notification

| Criterion | Assessment |
|-----------|------------|
| Existing reliable failure signal? | **No first-class event/webhook** in repo; only `Log::warning` for R2/KV |
| Forward to n8n webhook without changing outcome? | **Requires new code** (e.g. after coordinator failure, POST ops webhook) or **log shipper** parsing Laravel logs — not read-only available today |
| Notification endpoint down? | Publish would still complete (unless designed fail-open); original failure could be **duplicated or lost** without queue/retry |
| Independent delivery failure? | Alert delivery can fail while publish fails — needs idempotent logging + retry |
| Implementation scope | **Medium–high** (app change + secrets handling) |
| Reliability for silent R2/KV | **Good** if instrumented at coordinator — catches cases edge smoke misses on customer-only paths |

### Option 3 — OD-13 waiver (partial OPS-PILOT alerting)

| Criterion | Assessment |
|-----------|------------|
| Coverage retained | API health, vm100 webhook, daily static edge URL, manual runbooks, Uptime Kuma **after** owner configures |
| Undetected scenarios | Non-strict R2/KV failures; customer publish success false positives; Worker/R2 drift; regression in renderer publish path |
| Owner must accept | **OPS-PILOT-1 partial — alerting NOT VERIFIED**; **PILOT-SIGNOFF** must **not** claim publish alerting verified (roadmap §OPS-PILOT-1, §PILOT-SIGNOFF) |
| Governance | Written **OD-13** in `GOSME-OWNER-DECISIONS` / I0 — currently **DECISION REQUIRED** |

| Option | Reliability | Scope | Ops risk | Maintenance |
|--------|-------------|-------|----------|-------------|
| **1 Scheduled synthetic E2E** | High for **fixture path** | Reuse scripts + cron/webhook | **Prod mutations** each run | Low |
| **2 Event-driven** | High if coded at coordinator | App + alerting wire | Low ongoing | Medium |
| **3 OD-13** | N/A (explicit gap acceptance) | Docs only | None | None |

---

## 8. Recommended implementation approach (later authorization only)

**Primary:** **Option 1 via vm100 scheduled wrapper** (not pure n8n publish unless SSH credential approved), because it reuses proven scripts, existing webhook path, and does not require Laravel deploy to close B3.

**Secondary (follow-on):** **Option 2** at `SitePublishDeliveryCoordinator` — structured log + optional non-blocking webhook when R2/KV fail in production — to catch **customer** publishes without daily synthetic slug churn.

**Interim:** **Option 3** only if owner explicitly accepts documented blind spots **during 48h soak** and until post-soak implementation window.

**Do not implement during soak without owner sign-off** on scheduled prod publish mutations.

---

## 9. Dependencies and prerequisites

| Prerequisite | Purpose |
|--------------|---------|
| Owner authorization for **scheduled prod publish** (separate from soak) | Avoid B3 implementation violating soak constraints |
| Fixed fixture IDs (existing I2 smoke user/gen/project in scripts) | Non-customer synthetic path |
| Reserved slug naming policy | e.g. `gosme-b3-smoke-YYYYMMDD` |
| `PROD_API_ALERT_WEBHOOK_URL` on vm100 (already installed pattern) | Alert routing without new secrets in repo |
| Gmail OAuth on n8n (optional) | Human-readable notify beyond webhook execution errors |
| **OPS-PILOT-1** test evidence artifact | Store redacted JSON report from one intentional drill + one success run |
| OD-13 written record | Only if waiving Option 1/2 |

---

## 10. Risks and safeguards

| Risk | Safeguard |
|------|-----------|
| Scheduled publish during **48h soak** | Defer cron until soak PASS or owner exception |
| KV latency false positives | Final state after full retry budget; tune thresholds from pilot JSON |
| Unpublish leaves slug live | Script must **always** unpublish in `trap`/finally; fail alert if cleanup fails |
| Duplicate alerts (cron + n8n) | Single owner per path; dedupe message text in webhook body |
| n8n SSH / long-lived Sanctum token | Prefer vm100 local script over n8n holding vm100 credentials |
| Leaking secrets in reports | Webhook URLs named in docs only; env on vm100 not copied |
| Customer slug collision | Use dedicated project fixture + reserved slug prefix |

---

## 11. Proposed implementation steps (separate authorized task)

1. Owner decision: **Option 1 vs OD-13** (and timing after soak).
2. Add `prod-gosme-b3-publish-alert-smoke.sh` — thin wrapper: fixed env slug prefix, calls existing smoke/pilot logic, exits non-zero on any step failure, POST webhook via `PROD_API_ALERT_WEBHOOK_URL` (mirror health-watch).
3. Document schedule (e.g. weekly Sunday 03:00 UTC) in G-ALERT runbook — **do not enable** until soak complete unless excepted.
4. vm100: install cron entry parallel to health-watch (separate log file).
5. Run **one** authorized manual execution; attach redacted JSON to ops evidence; confirm n8n execution + webhook.
6. Optional: publish n8n workflow that only **formats** webhook payloads (no publish SSH).
7. Optional Phase 2: Laravel coordinator hook (Option 2) + hub-approved deploy.
8. Update `GOSME-5DAY-PRODUCTION-READINESS-REPORT` B3 row and OPS-PILOT-1 checklist.

---

## 12. Documentation inconsistencies noted

| Location | Issue |
|----------|--------|
| `GOSME-G-ALERT-RUNBOOK-2026-12-12.md` §2 | **Duplicate Uptime Kuma rows** — one says **INSTALLED**, another **NOT STARTED** (monitors UI) |
| `GOSME-5DAY-PRODUCTION-READINESS-REPORT` (pre-audit) | Matrix still listed **G-RTO PROPOSED** in older revision; governance now **APPROVED** — ensure readers use latest `79bc825+` |
| `CHATGPT-HANDOFF` §6 P1 ops | Still lists “wire alert on health-watch exit” as open — **partially done** (webhook installed); publish pager still open |
| Edge Delivery Watch | Documented as delivery monitor; **not** a substitute for B3 publish-path acceptance |

---

## 13. READ-ONLY compliance confirmation

| Constraint | Compliance |
|------------|------------|
| No production infrastructure / app / CF / DB changes | **Yes** — no deploy, restart, publish, unpublish |
| No n8n workflow create/modify/delete | **Yes** |
| No credentials in this report | **Yes** |
| 48h soak uninterrupted | **Yes** |
| Repository changes | **This audit file only** — **not committed** per task instructions |

**Git status at audit end:** working tree may contain untracked/uncommitted `docs/audits/GOSME-B3-G-ALERT-READINESS-AUDIT.md` only (no push performed).

---

## 14. Owner decisions required (unresolved)

1. **B3 path:** Option **1** (scheduled synthetic E2E), **2** (event-driven, code change), or **3** (**OD-13** waiver)?
2. **Timing:** Start scheduled prod publish probes **after 48h soak PASS** (recommended) or explicit exception during soak?
3. **Schedule frequency:** Daily vs weekly (balance detection vs prod mutation / R2 churn)?
4. **Alert channel:** Ops webhook only vs require Gmail/Telegram before B3 considered “done”?
5. **OPS-PILOT-1:** Target **full** acceptance with drill evidence, or **partial + OD-13** for PILOT-SIGNOFF?