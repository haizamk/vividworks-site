# VividWorks — Project Master Record

**Version:** 1.10  
**Status:** **ACCEPTED**  
**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` (`main` @ `327e9e0`)  
**Supersedes for status/milestones:** [v1.9 (ACCEPTED)](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) — **v1.9 remains immutable**  
**Index:** [`docs/governance/README.md`](./README.md)

### Owner acceptance

- **Owner decision:** ACCEPTED  
- **Acceptance date:** 9 December 2026 (Asia/Kuala_Lumpur)  
- This version is the **current accepted** Project Master Record.  
- [v1.9](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) remains an **immutable historical record**.

### Change summary (v1.10)

Records **I4.10** production track through **Gate 1** completion: **I4.10A** audit (BLOCKED baseline), **I4.10B** deploy/timeout runbook, **I4.10C** code deploy (**PASS WITH CONDITIONS**), and **I4.10C.1** host timeout alignment (**PASS**). States current production posture: I4 code deployed, timeouts aligned, **W1 forwarding OFF**, **no Gate 2/3**. Preserves all **I4.9** staging evidence from v1.9. Does **not** claim production W1 integration is live.

---

## 1. Project status (executive)

| Area | State (9 Dec 2026) |
|------|---------------------|
| Marketing production | Live — `https://vividworks.my` |
| Laravel staging API | `https://api-staging.vividworks.my` — W1 sync forwarding **enabled**; I4.9D **PASS** |
| Laravel production API | `https://api.vividworks.my` — **I4 Gate 1 complete**; **host timeouts aligned**; **W1 forwarding OFF** |
| Database | Central PostgreSQL (hub); Supabase disengaged for ops |
| Identity / onboarding | I1–I3 on `main`; staging and **production** I3 B1–B6 acceptance documented |
| F1 design invoke (staging) | **Synchronous W1 path verified** (I4.9D) |
| F1 design invoke (production) | **Not live** — forwarding env empty; **no** authorized production W1 test |
| **I4.10 Gates** | **Gate 1:** **complete** (code + timeouts). **Gate 2:** **not applied**. **Gate 3:** **not authorized** |

### Current production posture (explicit)

| Item | Value |
|------|--------|
| Production code Gate 1 | **Deployed** — commit `327e9e0a77205d97b24b00e53939060ca76245c1` |
| Host timeout alignment (I4.10C.1) | **PASS** |
| Production W1 forwarding | **OFF** |
| `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` | **EMPTY** |
| Service binding | **`UnknownDesignInvokeStub`** when forwarding off |
| W2 | **Inactive** |
| Gate 2 forwarding configuration | **Not applied** |
| Gate 3 production W1 test | **Not performed or authorized** |

**Do not** describe production W1 synchronous integration as operational or “live.”

---

## 2. Completed milestones — phase I4.9 (unchanged from v1.9)

| Phase | Description | Status |
|-------|-------------|--------|
| **I4.9A** | W1 timeout and integration readiness audit | **COMPLETE** |
| **I4.9B** | W1 OpenRouter HTTP node timeout **270000 ms** | **COMPLETE** |
| **I4.9C** | Laravel staging W1 forwarding configuration | **COMPLETE** |
| **I4.9D** | One controlled staging `POST /api/ai/design-generations` | **PASS** |

Supporting staging details, timeout chain, I4.9D parameters, outcomes, and evidence qualifications are **unchanged** — see [v1.9 §2–§6](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md).

---

## 3. Completed milestones — phase I4.10 (production)

| Phase | Description | Verdict | Notes |
|-------|-------------|---------|--------|
| **I4.10A** | Production readiness audit (read-only) | **BLOCKED** (baseline) | vm100 ≈ `774e68a`; no I4 classes; forwarding empty; PHP **30s**; nginx fastcgi timeout unset |
| **I4.10B** | Production deploy & timeout runbook | **COMPLETE** (planning) | Target commit `327e9e0`; Gates 1–3 separated |
| **I4.10C** | Production code deployment (Gate 1) | **PASS WITH CONDITIONS** | Deploy `327e9e0`; I3 B1–B6 **PASS**; health **200**; Laravel **360s**; forwarding **EMPTY** |
| **I4.10C.1** | Host timeout alignment (vm100) | **PASS** | Applied on vm100 with elevated privileges, 9 Dec 2026 MYT; PHP **540** / FPM **630** / nginx **720s** |

**Ops references:** [I4.10A](../operations/I4-10A-PRODUCTION-READINESS-AUDIT-2026-12-08.md), [I4.10B](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md), [I4.10C.1](../operations/I4-10C1-HOST-TIMEOUT-ALIGNMENT-2026-12-09.md), [I4.10B.1 Cloudflare](../operations/I4-10B-1-CLOUDFLARE-ORIGIN-TIMEOUT-VERIFICATION-2026-12-09.md).

### I4.10C — qualifications (Gate 1)

- **`.env` / FPM:** After deploy, PHP-FPM (`www-data`) could not read `.env` until **ACL** (`u:www-data:r`) or equivalent `chown`/`chgrp` — **operational note** for any future `.env` edit; runbook expects `deploy-user:www-data` and group read.
- **Backups:** Pre-deploy **application** backups under deploy-user `~/backups/vividworks-production/pre-i4-10c-gate1-20261208T160616Z/` (`.env`, `laravel-tree.tgz`, nginx/php snapshots). **Hub PostgreSQL** dump was taken per I4.10C procedure on vm100/hub path with recorded SHA256 — **not** reclassified here as stored on Central PG hub unless independently verified in hub ops docs.
- **Host timeouts at Gate 1:** Applied in **I4.10C.1** (not a Gate 1 blocker after C.1 **PASS**).
- **No** production W1 invocation, **no** OpenRouter call, **no** Gate 2/3.

### I4.10C.1 — qualifications

- Privileged-user backup: see the I4.10C.1 operational record for the backup location; apply log **`DONE`**.
- Apply script warned **expected prior I4.10C backup missing** from the privileged account's home-directory perspective — see [I4.10C.1 doc](../operations/I4-10C1-HOST-TIMEOUT-ALIGNMENT-2026-12-09.md).
- Deploy-user could not inspect the privileged-user backup directory; syntax test re-run was limited by permissions — privileged-user validation is authoritative. See the I4.10C.1 operational record for details.

---

## 4. Architecture and integration — W1 / W2

Unchanged from v1.9 — see [v1.9 §3](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md). **Production** does not enable W1 forwarding until **Gate 2**.

---

## 5. Timeout chain

### Staging (verified I4.9 — unchanged)

W1 OpenRouter **270 s** → Laravel **360 s** → PHP **540 s** → FPM **630 s** → nginx **720 s** → Traefik **810 s**.

### Production vm100 (after I4.10C.1)

| Layer | Timeout |
|-------|---------|
| W1 OpenRouter (n8n) | **270 s** (unchanged on W1; **no prod forward yet**) |
| Laravel (`VIVIDAI_DESIGN_AGENT_TIMEOUT`) | **360 s** |
| PHP `max_execution_time` | **540 s** |
| PHP-FPM `request_terminate_timeout` | **630 s** |
| nginx `fastcgi_read_timeout` | **720 s** |
| Traefik | **N/A** (vm100: Cloudflare → nginx) |
| Cloudflare proxy on `api.vividworks.my` | **DNS-only** per I4.10B.1 — re-orange-cloud without Enterprise read timeout **BLOCKS** long sync |

**Rule:** Minimum effective limit wins per hop. Forwarding **off** → no outbound W1 client use in production yet.

---

## 6. Laravel staging — W1 forwarding

Unchanged from v1.9 — see [v1.9 §4](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md).

---

## 7. Laravel production (vm100)

| Item | Value |
|------|--------|
| Host | `https://api.vividworks.my` |
| App path | `/var/www/vividworks-api` |
| Deploy model | Tar from `git archive` (not Coolify) |
| Deployed commit | `327e9e0a77205d97b24b00e53939060ca76245c1` |
| `VIVIDAI_DESIGN_AGENT_URL` | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_HEADER` | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** |
| Forwarding gate | **Disabled** → `UnknownDesignInvokeStub` |
| I3 production B1–B6 | **PASS** (I4.10C; B5 `unknown` with forwarding off) |
| Health | **HTTP 200** |

---

## 8. Operational boundaries

**I4.9 (staging):** Boundaries in v1.9 §7 remain in force for staging.

**I4.10 production (Gate 1 + C.1):**

- **Allowed (completed):** I4 code deploy `327e9e0`, I3 acceptance, Laravel timeout **360**, vm100 PHP/FPM/nginx timeouts, health checks.
- **Not done / not authorized:** Gate 2 forwarding env, Gate 3 live design-generation, W2 activation, DNS/Cloudflare changes for long-proxy without policy, repeated OpenRouter on production.
- **W2** remains **inactive**.

**Gate 2 / Gate 3:** Require **separate explicit owner authorization** in sequence — see [I4.10B §G](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md).

---

## 9. Outstanding work (selected)

| Item | Status |
|------|--------|
| **Gate 2** — production `VIVIDAI_DESIGN_AGENT_URL/HEADER/TOKEN` | **Not started** — assessment: [Gate 2 readiness](../operations/I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md) |
| **Gate 3** — one controlled production W1 test | **Not authorized** |
| `.env` ownership / FPM readability | Operational hygiene after edits |
| Confirm Gate 1 backup inventory (deploy-user + privileged-user) | Owner verification |
| W2 async product path | Inactive; future owner decision |
| Marketing SaaS / editor / renderer | Roadmap — see [`PROJECT-COMPLETION-ROADMAP-2026-11-30.md`](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md) |

---

## 10. Version history

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| 1.8 | ≤ 22 Nov 2026 | **DRAFT** | External; [lineage](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md) |
| 1.9 | 8 Dec 2026 | **ACCEPTED** | I4.9 complete; [immutable record](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) |
| **1.10** | **9 Dec 2026** | **ACCEPTED** | **This document** — I4.10 Gate 1 + C.1; production forwarding still off |

---

## 11. Related canonical documents

| Document | Role |
|----------|------|
| [v1.9 PMR](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) | I4.9 accepted baseline |
| [I4.10B runbook](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) | Production gates & deploy |
| [I4.10 Gate 2 readiness](../operations/I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md) | Pre-Gate 2 assessment |
| [I4-W1 staging runbook](../operations/I4-W1-STAGING-RUNBOOK.md) | Staging W1 ops pattern |
| [`I0-DECISION-RECORD-2026-11-27.md`](../foundation-identity/I0-DECISION-RECORD-2026-11-27.md) | Owner decisions |