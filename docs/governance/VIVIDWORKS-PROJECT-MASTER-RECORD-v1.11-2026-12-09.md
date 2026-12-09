# VividWorks — Project Master Record

**Version:** 1.11  
**Status:** **ACCEPTED**  
**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` (`main` @ `327e9e0` code on vm100; governance docs may be ahead on agent branches)  
**Supersedes for status/milestones:** [v1.10 (ACCEPTED)](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) — **v1.10 remains immutable historical record**  
**Index:** [`docs/governance/README.md`](./README.md)

### Owner acceptance

- **Owner decision:** **ACCEPTED**  
- **Acceptance date:** 9 December 2026 (Asia/Kuala_Lumpur)  
- This version is the **current accepted** Project Master Record for **project status and milestone tracking**.  
- Owner export (PDF, owner-held): `VividWorks_Project_Master_Record_v1.11_ACCEPTED_2026-12-09.pdf` — not stored in git (pre-commit secret scan on embedded PDF content).  
- [v1.9](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) and [v1.10](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) remain **immutable historical records** — do not edit them.

### Change summary (v1.11)

Records **I4.10** through **I4.18**: **Gate 1** (unchanged from v1.10), **Gate 2** production W1 forwarding (**PASS**), **Gate 3** one controlled production sync request (**PASS**), **I4.17** post-Gate 3 acceptance verification (**PASS**), and **I4.18** Gate 3 Sanctum token revocation plus local commit of the I4.17 acceptance document (**PASS**). Updates **last recorded** production posture (forwarding **ON**, `HttpDesignInvokeStub`, W1 **active**). **Does not** claim unrestricted production product readiness from a single controlled request.

---

## 1. Project status (executive)

| Area | State (9 Dec 2026 — last recorded verification) |
|------|--------------------------------------------------|
| Marketing production | Live — `https://vividworks.my` |
| Laravel staging API | `https://api-staging.vividworks.my` — W1 sync forwarding **enabled**; I4.9D **PASS** |
| Laravel production API | `https://api.vividworks.my` — **I4 code deployed**; **host timeouts aligned**; **W1 forwarding configured (Gate 2)**; **one controlled Gate 3 sync test PASS** |
| Database | Central PostgreSQL (hub); Supabase disengaged for ops |
| Identity / onboarding | I1–I3 on `main`; staging and **production** I3 B1–B6 acceptance documented |
| F1 design invoke (staging) | **Synchronous W1 path verified** (I4.9D) |
| F1 design invoke (production) | **One controlled sync path verified** (I4.16 / I4.17) — **not** general product readiness |
| **I4.10 Gates** | **Gate 1:** **PASS WITH CONDITIONS** (deploy + C.1 timeouts). **Gate 2:** **PASS** (forwarding applied). **Gate 3:** **PASS** (exactly one authorized POST). |
| **I4.17 / I4.18** | **I4.17:** post-Gate 3 acceptance verification **PASS**. **I4.18:** Gate 3 test token revoked; I4.17 acceptance doc committed locally (**not pushed**). |

### Distinctions (required)

| Layer | Meaning |
|-------|---------|
| **Production code deployment** | I4 Laravel on vm100 at commit `327e9e0a77205d97b24b00e53939060ca76245c1` (Gate 1). |
| **Production forwarding configuration** | Gate 2: `VIVIDAI_DESIGN_AGENT_*` **SET**; outbound W1 client **enabled** in configuration. |
| **Controlled production integration test** | Gate 3: **one** owner-authorized `POST /api/ai/design-generations` with recorded **PASS** — not permission for unlimited production traffic. |
| **General product readiness** | **Not established** by Gate 3 alone (load, repeat reliability, visual quality, operational policy). |

### Current production posture (last recorded checkpoint — not a fresh I4.19 live audit)

| Item | Value |
|------|--------|
| Production deployed commit | `327e9e0a77205d97b24b00e53939060ca76245c1` |
| Laravel `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** seconds |
| PHP `max_execution_time` | **540** seconds |
| PHP-FPM `request_terminate_timeout` | **630** seconds |
| nginx `fastcgi_read_timeout` | **720** seconds |
| Production W1 forwarding | **ON** (at I4.14 / I4.17 verification) |
| `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` | **SET** — values **never** recorded in PMR |
| Service binding (when forwarding on) | **`HttpDesignInvokeStub`** |
| W1 workflow `fg1kGKB6ciYADxu9` | **Active** |
| W2 workflow `sdbCW1olkS0QeMFf` | **Inactive** |
| Production health | **HTTP 200** at recorded verification |
| Gate 3 controlled request | **One** request — **PASS** (see §3.4) |

**Do not** describe a single successful controlled request as proof of unrestricted production product readiness.

---

## 2. Completed milestones — phase I4.9 (unchanged from v1.9 / v1.10)

| Phase | Description | Status |
|-------|-------------|--------|
| **I4.9A** | W1 timeout and integration readiness audit | **COMPLETE** |
| **I4.9B** | W1 OpenRouter HTTP node timeout **270000 ms** | **COMPLETE** |
| **I4.9C** | Laravel staging W1 forwarding configuration | **COMPLETE** |
| **I4.9D** | One controlled staging `POST /api/ai/design-generations` | **PASS** |

Supporting staging details remain in [v1.9 §2–§6](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md).

---

## 3. Completed milestones — phase I4.10–I4.18 (production)

### 3.1 I4.10 — Gate 1 (unchanged substance from v1.10)

| Phase | Description | Verdict | Notes |
|-------|-------------|---------|--------|
| **I4.10A** | Production readiness audit (read-only) | **BLOCKED** (baseline) | Pre-Gate 1 vm100 state |
| **I4.10B** | Production deploy & timeout runbook | **COMPLETE** (planning) | Gates 1–3 separated |
| **I4.10C** | Production code deployment (Gate 1) | **PASS WITH CONDITIONS** | Deploy `327e9e0`; I3 B1–B6 **PASS**; forwarding **EMPTY** at Gate 1 close |
| **I4.10C.1** | Host timeout alignment (vm100) | **PASS** | PHP **540** / FPM **630** / nginx **720s** |

**Ops references:** [I4.10A](../operations/I4-10A-PRODUCTION-READINESS-AUDIT-2026-12-08.md), [I4.10B](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md), [I4.10C.1](../operations/I4-10C1-HOST-TIMEOUT-ALIGNMENT-2026-12-09.md), [I4.10B.1 Cloudflare](../operations/I4-10B-1-CLOUDFLARE-ORIGIN-TIMEOUT-VERIFICATION-2026-12-09.md), [Gate 2 readiness](../operations/I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md).

Gate 1 qualifications in [v1.10 §3](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) remain applicable; v1.10 text is **not** duplicated here.

### 3.2 Gate 2 — production forwarding (I4.14)

| Item | Record |
|------|--------|
| Authorization | Owner — Gate 2 execution |
| Verdict | **PASS** |
| Configuration | `VIVIDAI_DESIGN_AGENT_URL`, `HEADER`, `TOKEN` applied on vm100; PHP-FPM reload |
| Binding | **`HttpDesignInvokeStub`** (forwarding **ON**) |
| Health | **HTTP 200** after change |
| Scope | **Configuration only** — not Gate 3 live model call |

### 3.3 Gate 3 preparation (I4.15)

Read-only readiness for Gate 3 — **READY WITH CONDITIONS**; recommended production E2E project documented in agent run (not a separate ops file on `main` at draft time).

### 3.4 Gate 3 — controlled production W1 sync (I4.16)

| Item | Value |
|------|--------|
| Authorization | Owner — **exactly one** production `POST /api/ai/design-generations` |
| Project | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` |
| `request_id` | `i4-3prod-20261209T012058Z` |
| `generation_id` | `249469d8-635e-45bb-9dc1-ea611d0b7bcf` |
| HTTP status | **200** |
| `delivery_classification` | **`sync_completed`** |
| Generation `status` | **`completed`** |
| SiteSpec `schema_version` | **1.1** persisted |
| Generation rows for `request_id` | **Exactly one** |
| Duration | **~15.841 s** (~09:21 MYT window) |
| Retry / second POST | **None** |
| **Verdict** | **PASS** for this **controlled** request |

**Not claimed:** Visual website or rendered-site quality.

Formal acceptance record: [I4.17 post-Gate 3 production acceptance](../operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md).

### 3.5 I4.17 — post-Gate 3 verification

| Item | Verdict |
|------|---------|
| Artifact + read-only vm100 DB re-check | **PASS** |
| SiteSpec structural validation (`SiteSpecStructuralValidator`) | **PASS** (0 violations) |
| Database persistence (generation, attempt, outbox, audit) | **Confirmed** |
| Rendered-site visual QA | **Not claimed** |
| Production forwarding at checkpoint | **ON** |

### 3.6 I4.18 — token revocation and acceptance documentation

| Item | Record |
|------|--------|
| Sanctum device name | `i4-gate3-prod-20261209T012106Z` |
| Action | **Exactly one** matching `personal_access_tokens` row **deleted** |
| Token count | **12 → 11**; **no** other tokens revoked |
| I4.17 acceptance document | Committed locally — SHA **`2fd8022`**, message `docs(operations): record I4.17 Gate 3 production acceptance`, branch `cursor/i4-18-gate3-acceptance-2289` — **not pushed** at I4.18 close |

---

## 4. Architecture and integration — W1 / W2

Staging architecture unchanged — [v1.9 §3](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md).

**Production (after Gate 2):** Laravel may invoke **W1** via `HttpDesignInvokeStub` when forwarding env is **SET**. **W2** async webhook product path remains **inactive**.

---

## 5. Timeout chain

### Staging (verified I4.9 — unchanged)

W1 OpenRouter **270 s** → Laravel **360 s** → PHP **540 s** → FPM **630 s** → nginx **720 s** → Traefik **810 s**.

### Production vm100 (after I4.10C.1; W1 reachable after Gate 2)

| Layer | Timeout |
|-------|---------|
| W1 OpenRouter (n8n) | **270 s** |
| Laravel (`VIVIDAI_DESIGN_AGENT_TIMEOUT`) | **360 s** |
| PHP `max_execution_time` | **540 s** |
| PHP-FPM `request_terminate_timeout` | **630 s** |
| nginx `fastcgi_read_timeout` | **720 s** |
| Traefik | **N/A** (vm100: Cloudflare → nginx) |
| Cloudflare proxy on `api.vividworks.my` | **DNS-only** per I4.10B.1 |

**Rule:** Minimum effective limit wins per hop.

---

## 6. Laravel staging — W1 forwarding

Unchanged from v1.9 — see [v1.9 §4](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md).

---

## 7. Laravel production (vm100) — last recorded checkpoint

| Item | Value |
|------|--------|
| Host | `https://api.vividworks.my` |
| App path | `/var/www/vividworks-api` |
| Deploy model | Tar from `git archive` (not Coolify) |
| Deployed commit | `327e9e0a77205d97b24b00e53939060ca76245c1` |
| `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` | **SET** (Gate 2) — **not disclosed** in governance docs |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** |
| Forwarding gate | **Enabled** (Gate 2) → **`HttpDesignInvokeStub`** |
| I3 production B1–B6 | **PASS** (I4.10C; B5 behavior depends on forwarding state) |
| Health | **HTTP 200** (at verification) |

---

## 8. Evidence qualifications and limitations

### 8.1 n8n execution retention

W1 successful execution retention is configured as **`saveDataSuccessExecution: none`** (and error/manual retention similarly limited). **Absence** of an n8n execution row **must not** be interpreted as proof that W1 did not run.

For Gate 3, the successful sync path was independently evidenced through Laravel HTTP response, database persistence, outbox **`sync_completed`**, audit events (including **`sync_invoke_completed`**), and generation **`revision_metadata`**.

### 8.2 OpenRouter usage (application-persisted)

From generation metadata for the Gate 3 `request_id` (provider-reported through W1 — **not** OpenRouter dashboard export):

| Field | Value |
|-------|--------|
| Model | `google/gemini-3.8-flash` |
| Input tokens | **642** |
| Output tokens | **1594** |
| Total tokens | **2236** |
| Recorded cost | **USD 0.006459** |
| Provider reported | **Google AI Studio** |

**OpenRouter dashboard or invoice reconciliation:** **NOT VERIFIED**.

### 8.3 Product readiness

A **single** controlled request does **not** establish unrestricted production readiness, load capacity, visual quality, or repeated-use reliability.

### 8.4 Historical generations

Prior ambiguous smoke generations (for example `invoking` / `unknown` states) remain **historical audit records**. This documentation task does **not** alter or delete them.

---

## 9. Operational boundaries — W1 / W2 (production)

| Item | State |
|------|--------|
| W1 workflow | **Active** |
| W2 workflow | **Inactive** |
| Production forwarding | **ON** at latest recorded verification (I4.17 checkpoint) |
| New authenticated design-generation | **May** trigger W1 and a **paid** model call while forwarding remains **ON** |
| Gate 3 authorization scope | **Exactly one** controlled request — **not** unlimited future production calls |
| Forwarding operational policy | **Pending** owner decision (keep **ON** vs roll back to Gate 1-style **OFF**) |

**Governance-only tasks** (for example I4.19 documentation preparation) **do not** change forwarding, workflows, or production configuration.

---

## 10. Outstanding work (selected)

| Item | Status |
|------|--------|
| Production forwarding **operational policy** (ON vs OFF) | **Pending** owner decision |
| OpenRouter invoice / dashboard reconciliation | **NOT VERIFIED** |
| W2 async product path | **Inactive** — separate owner decision |
| Additional production design-generation tests | **Not authorized** except explicit owner gates |
| `.env` ownership / FPM readability | Operational hygiene (see v1.10 Gate 1 notes) |
| Marketing SaaS / editor / renderer | Roadmap — see [`PROJECT-COMPLETION-ROADMAP-2026-11-30.md`](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md) |

---

## 11. Version history

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| 1.8 | ≤ 22 Nov 2026 | **DRAFT** | External; [lineage](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md) |
| 1.9 | 8 Dec 2026 | **ACCEPTED** | I4.9 complete; [immutable record](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) |
| 1.10 | 9 Dec 2026 | **ACCEPTED** | I4.10 Gate 1 + C.1; forwarding off at acceptance — [immutable record](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) |
| **1.11** | **9 Dec 2026** | **ACCEPTED** | **This document** — I4.10 Gate 1–3, I4.17 acceptance, I4.18 token revocation / local doc commit |

---

## 12. Related canonical documents

| Document | Role |
|----------|------|
| [v1.10 PMR](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) | Prior **accepted** record (Gate 1 era; immutable) |
| [v1.9 PMR](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) | I4.9 accepted baseline |
| [I4.17 Gate 3 production acceptance](../operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md) | Formal controlled-test acceptance |
| [I4.10B runbook](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) | Production gates & deploy |
| [I4.10 Gate 2 readiness](../operations/I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md) | Pre-Gate 2 assessment |
| [I4-W1 staging runbook](../operations/I4-W1-STAGING-RUNBOOK.md) | Staging W1 ops pattern |
| [`I0-DECISION-RECORD-2026-11-27.md`](../foundation-identity/I0-DECISION-RECORD-2026-11-27.md) | Owner decisions |