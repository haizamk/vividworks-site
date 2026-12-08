# VividWorks — Project Master Record

**Version:** 1.9  
**Status:** **ACCEPTED** (canonical in-repository master record)  
**Date:** 8 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` (`main` @ `327e9e0` at I4.9 completion)  
**Supersedes for status/milestones:** [v1.8 lineage (external DRAFT)](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md)  
**Index:** [`docs/governance/README.md`](./README.md)

### Change summary (v1.9)

Records completion of **I4.9** (W1 sync integration on **staging only**): timeout alignment audit, W1 OpenRouter ceiling to 270s, Laravel staging forwarding configuration, Traefik `writeTimeout=810` (I4.8), and **one controlled** staging design-generation test (**I4.9D — PASS**). States **I4.10 NOT STARTED**. No production changes during I4.9.

---

## 1. Project status (executive)

| Area | State (8 Dec 2026) |
|------|---------------------|
| Marketing production | Live — `https://vividworks.my` |
| Laravel staging API | `https://api-staging.vividworks.my` — health OK; **W1 sync forwarding enabled** |
| Laravel production API | `https://api.vividworks.my` — **not** configured for live W1 sync in I4.9; **not** exercised in I4.9D |
| Database | Central PostgreSQL (hub); Supabase disengaged for ops |
| Identity / onboarding | I1–I3 on `main`; staging I3 acceptance complete (B1–B6) |
| F1 design invoke (staging) | **Synchronous W1 path verified** (one authorized live test) |
| F1 design invoke (production) | Still **not** authorized for live W1 integration testing |
| **I4.10** | **NOT STARTED** — requires separate owner authorization |

---

## 2. Completed milestones — phase I4.9

| Phase | Description | Status |
|-------|-------------|--------|
| **I4.9A** | W1 timeout and integration readiness audit | **COMPLETE** |
| **I4.9B** | W1 OpenRouter HTTP node timeout updated to **270000 ms**; Route Model `REQUEST_TIMEOUT_MS` **270000** | **COMPLETE** |
| **I4.9C** | Laravel staging W1 forwarding configuration (`VIVIDAI_DESIGN_AGENT_*`) | **COMPLETE** |
| **I4.9D** | One controlled staging `POST /api/ai/design-generations` | **PASS** |

**Related I4 work (context, not re-opened in this version):**

- **I4.7** — Staging timeout stack in Laravel API image (`327e9e0`).
- **I4.8** — Coolify Traefik `writeTimeout=810` on preview ingress.
- **I4 code path** — Synchronous W1 invoke wiring on `main` (PR #49).

Supporting ops docs: [`docs/operations/I4-W1-STAGING-RUNBOOK.md`](../operations/I4-W1-STAGING-RUNBOOK.md), [`docs/operations/I4-8B-TRAEFIK-WRITETIMEOUT-IMPLEMENTATION-RUNBOOK-2026-12-08.md`](../operations/I4-8B-TRAEFIK-WRITETIMEOUT-IMPLEMENTATION-RUNBOOK-2026-12-08.md).

---

## 3. Architecture and integration — W1 / W2

| Item | Value |
|------|--------|
| **W1 name** | VividAI - Design Agent |
| **W1 workflow ID** | `fg1kGKB6ciYADxu9` |
| **W1 active** | **Yes** |
| **W1 webhook** | `https://n8n.vividai.my/webhook/vividai/design-agent` (unchanged production n8n URL) |
| **W1 OpenRouter node timeout** | **270000 ms** (270 s) |
| **Route Model `REQUEST_TIMEOUT_MS`** | **270000** |
| **W2 name** | VividAI - Design Agent (Async) |
| **W2 workflow ID** | `sdbCW1olkS0QeMFf` |
| **W2 active** | **No** (must remain inactive for I4 sync path) |

**I4.9 scope boundary:** No W1 or W2 **workflow structure** changes during **I4.9D**. I4.9B changed **timeout constants** only on W1 (published active version `ac500736-33d2-44c6-8d83-e95906f30218` per I4.9B execution record).

---

## 4. Laravel staging — W1 forwarding

| Item | Value |
|------|--------|
| Coolify application name | `vividworks-laravel-staging-api` |
| Coolify UUID | `cuasxybecmgbxocno5unto0x` |
| Host | `https://api-staging.vividworks.my` |
| Image at I4.9C/D | `cuasxybecmgbxocno5unto0x:327e9e0a77205d97b24b00e53939060ca76245c1` |
| Forwarding URL host | `n8n.vividai.my` |
| Forwarding path | `/webhook/vividai/design-agent` |
| Header name | `X-VividAI-Key` |
| `VIVIDAI_DESIGN_AGENT_URL` | **SET** |
| `VIVIDAI_DESIGN_AGENT_HEADER` | **SET** |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | **SET** (value **not** recorded here) |
| Forwarding gate | **Enabled** (`DesignAgentInvokeConfiguration::isForwardingEnabled()` → true after I4.9C redeploy) |

**I4.9C redeploy (restart-only):** Coolify deployment `tCQcDoScM8kuK73S9TdVNnC1H`.

---

## 5. Timeout chain (staging, verified for I4.9)

Aligns outbound Laravel client, application runtimes, ingress, and W1 OpenRouter ceiling.

| Layer | Timeout |
|-------|---------|
| W1 OpenRouter | **270 s** |
| Laravel (`VIVIDAI_DESIGN_AGENT_TIMEOUT` / client) | **360 s** |
| PHP `max_execution_time` | **540 s** |
| PHP-FPM `request_terminate_timeout` | **630 s** |
| nginx `fastcgi_read_timeout` | **720 s** |
| Traefik `writeTimeout` | **810 s** |

**Rule:** The **minimum** effective limit wins for each hop. Laravel **360 s** is the design-generation HTTP client ceiling used for I4.9D pass/fail timing.

---

## 6. I4.9D — controlled staging design-generation test

**Authorization:** One request only; staging only; one billable OpenRouter path through W1 permitted. **No retry.**

### 6.1 Test parameters (non-secret)

| Field | Value |
|-------|--------|
| Endpoint | `POST https://api-staging.vividworks.my/api/ai/design-generations` |
| `request_id` | `i4-9d-20261208T152323Z` |
| `project_id` | Existing onboarded project `vw_i3b_01m99z1brg927p18j7hqkm37z6` (no new user/project created) |
| `package` | `free` |
| `design_mode` | `from_scratch` |
| `page_count` | `1` |
| `language` | `ms` |
| Authentication | Bearer (one-off Sanctum token; **revoked after test**) |

Full request JSON, Bearer material, and W1 credential are **not** reproduced in this record.

### 6.2 Outcome

| Check | Result |
|-------|--------|
| POST count | **Exactly one** |
| HTTP response | **200** |
| Generation status | `completed` |
| Delivery classification | `sync_completed` |
| `request_id` alignment | **PASS** |
| `project_id` alignment | **PASS** |
| SiteSpec on `generations` row | **Present**; `schema_version` **1.1** |
| Canonical structural validation | **PASS** |
| Canonical semantic validation | **PASS** |
| Wall-clock duration | **~21 s** (within 360 s Laravel ceiling) |
| Generation attempt HTTP status | **200** |
| Attempt error code | `null` |
| Outbox delivery classification | `sync_completed` |

**Evidence artifact (agent run, no secrets):** `/opt/cursor/artifacts/i4-9d/summary.json` (not committed to git).

### 6.3 Evidence qualification

**Directly observed:**

- Laravel API HTTP **200**.
- Generation **`completed`**; delivery **`sync_completed`**.
- SiteSpec **present** on the generations row.
- Canonical **structural** and **semantic** validation **passed** (validator invoked on staging with `stdClass` payload per `SiteSpecStructuralValidator` contract).
- `request_id` and `project_id` **matched** submitted values.
- Wall-clock duration **approximately 21 seconds**.
- Attempt HTTP status **200**; error code **null**; outbox **`sync_completed`**.

**Inferred — not independently inspected:**

- **W1 internal execution success** is inferred from Laravel accepting a synchronous W1 response with **`status: ok`** (required for `sync_completed` on the sync invoke path).
- **OpenRouter success** is inferred from the completed synchronous result, valid SiteSpec persistence, and absence of attempt error within the **270 s** W1 node ceiling.
- **n8n execution list** was empty when queried after the test because W1 is configured with **`saveDataSuccessExecution: none`** — no retained execution payload for third-party verification.

Do **not** describe W1 execution payload contents or OpenRouter usage metrics as independently verified in this record.

---

## 7. Operational boundaries (I4.9)

- **Staging only** for I4.9 configuration and I4.9D live test.
- **Production** was **not** changed, **not** deployed for I4.9, and **not** tested with a live design-generation request.
- **W2** remains **inactive**.
- **No** second design-generation request, **no** retry, **no** separate W1 webhook invocation, **no** W2 activation.
- **No** DNS, Traefik (beyond prior authorized I4.8), Coolify env, or database changes during **I4.9D** test execution.
- **I4.9D** is a **one-off controlled test** — **not** authorization for ongoing live traffic or repeated OpenRouter calls on staging.
- **I4.10 has NOT started** and requires **separate owner authorization**.

---

## 8. Outstanding work (selected)

| Item | Status |
|------|--------|
| **I4.10** | **NOT STARTED** |
| Production W1 forwarding (`VIVIDAI_DESIGN_AGENT_*` on vm100) | Not in scope for I4.9 |
| Production I3 deploy parity (`main` vs vm100 image drift) | See [`CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-08-PM.md`](../operations/CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-08-PM.md) |
| W2 async product path | Inactive; future owner decision |
| Marketing SaaS integration / editor / renderer | Roadmap phases — see [`PROJECT-COMPLETION-ROADMAP-2026-11-30.md`](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md) |

---

## 9. Version history

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| 1.8 | ≤ 22 Nov 2026 | **DRAFT** | External; see [lineage doc](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md) |
| **1.9** | **8 Dec 2026** | **ACCEPTED** | **This document** — I4.9 complete; I4.9D PASS |

---

## 10. Related canonical documents

| Document | Role |
|----------|------|
| [`I0-DECISION-RECORD-2026-11-27.md`](../foundation-identity/I0-DECISION-RECORD-2026-11-27.md) | Owner decisions (identity) |
| [`FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md`](../foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md) | Identity architecture |
| [`WORKFLOW-FREE-PLAN-TO-WEBSITE.md`](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md) | W1/W2 product flow |
| [`I4-W1-STAGING-RUNBOOK.md`](../operations/I4-W1-STAGING-RUNBOOK.md) | Staging W1 operations |
| [`I4-W1-INTEGRATION-READINESS-2026-12-08.md`](../operations/I4-W1-INTEGRATION-READINESS-2026-12-08.md) | Pre-I4.9 readiness audit (historical) |