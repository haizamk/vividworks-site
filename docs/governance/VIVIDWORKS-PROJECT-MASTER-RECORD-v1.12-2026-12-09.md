# VividWorks — Project Master Record

**Version:** 1.12  
**Status:** **ACCEPTED**  
**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` (`main` governance through PMR #55 merge `50d4ba6`; app deploy on vm100 unchanged at Gate 1 commit)  
**Supersedes for live operational posture:** [v1.11 (ACCEPTED)](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) posture tables — **v1.11 remains immutable** for Gate 3 milestone acceptance  
**Index:** [`docs/governance/README.md`](./README.md)

### Owner acceptance

- **Owner decision:** **ACCEPTED**  
- **Acceptance date:** 9 December 2026 (Asia/Kuala_Lumpur)  
- This version is the **current accepted** Project Master Record for **live production operational posture** and post–Gate 3 reconciliation milestones.  
- Owner export (PDF, owner-held): `VividWorks_Project_Master_Record_v1.12_ACCEPTED_2026-12-09.pdf` — not stored in git (pre-commit secret scan policy; same pattern as v1.11).  
- [v1.11](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) remains **immutable** for I4.10 Gates 1–3 and I4.17/I4.18 acceptance-era narrative.

### Relationship to v1.11

| Record | Role |
|--------|------|
| [PMR v1.11](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) | **ACCEPTED** — immutable summary of I4.10 Gates 1–3, I4.17 acceptance, I4.18 token revocation **as of acceptance** (forwarding **ON** at I4.17 checkpoint). **Do not edit.** |
| **PMR v1.12 (this document)** | **ACCEPTED** record for **current production operational posture** and post–acceptance milestones (rollback, assurance, Sanctum hygiene). **Does not** change Gate 3 **PASS** verdict or I4.17 evidence. |

Formal Gate 3 acceptance remains [I4.17 post-Gate 3 production acceptance](../operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md).

### Change summary (v1.12)

Records **post–Gate 3 operational reconciliation**: Phase 1 [production assurance report](../operations/VIVIDWORKS-POST-GATE3-PRODUCTION-ASSURANCE-REPORT.md) (PR #53), **Gate 2 rollback** [I4.26](../operations/I4.26-GATE2-ROLLBACK-OPERATIONAL-RECORD.md) (PR #54), **live** forwarding **OFF**, and **I4.27** production Sanctum hygiene (**11 → 0** gate/E2E tokens, 9 Dec 2026). [PMR v1.11](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) posture tables remain the **historical** I4.17 checkpoint.

---

## 1. Project status — live operational posture (9 Dec 2026)

| Area | State (**live** — takes precedence over v1.11 posture tables) |
|------|------------------------------------------------------------------|
| Laravel production API | `https://api.vividworks.my` — I4 code deployed (Gate 1 commit unchanged); host timeouts aligned |
| **Production W1 forwarding** | **OFF** — `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` **EMPTY** |
| Service binding | **`UnknownDesignInvokeStub`** |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** s (retained) |
| Gate 3 controlled test | **PASS** (historical) — [I4.17](../operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md) — **not invalidated** by rollback |
| Gate 2 rollback | **Executed** 9 Dec 2026 — see [I4.26](../operations/I4.26-GATE2-ROLLBACK-OPERATIONAL-RECORD.md) |
| Staging W1 | Unchanged from v1.11 — forwarding **enabled** on staging; I4.9D **PASS** |

### Distinctions (required)

| Layer | Meaning |
|-------|---------|
| **Gate 3 acceptance (historical)** | One authorized production sync **PASS** while forwarding was **ON** — recorded in I4.17 / PMR v1.11. |
| **Gate 2 rollback (operational)** | Post-acceptance return to **OFF** forward posture to avoid unattended W1 / OpenRouter invokes. |
| **Current production policy** | **No** Laravel→W1 forward until separate owner **Gate 2 re-enable** authorization. |
| **Authenticated design-generation while OFF** | May return HTTP **200** with `delivery_classification=unknown` — **no** outbound W1 call (see assurance report). |

---

## 2. Completed milestones — post–Gate 3 documentation & assurance

| ID | Description | Status | Origin `main` evidence |
|----|-------------|--------|-------------------------|
| **I4 assurance Phase 1** | Read-only post–Gate 3 reconciliation report | **COMPLETE** | [Assurance report](../operations/VIVIDWORKS-POST-GATE3-PRODUCTION-ASSURANCE-REPORT.md) — PR **#53** → `63296ef` |
| **I4.26** | Gate 2 rollback operational record | **COMPLETE** | [I4.26](../operations/I4.26-GATE2-ROLLBACK-OPERATIONAL-RECORD.md) — PR **#54** → `40e07e8` |
| **GitHub mirror** | `haizamk/vividworks-site` `main` aligned to Origin | **COMPLETE** (9 Dec 2026) | `github/main` through `50d4ba6` |
| **I4.27** | Production Sanctum token hygiene | **COMPLETE** | [I4.27](../operations/I4.27-PRODUCTION-SANCTUM-TOKEN-HYGIENE-2026-12-09.md) — **0** active tokens after maintenance |

---

## 3. Current production posture (live baseline)

| Item | Value |
|------|--------|
| Deployed application commit (Gate 1) | `327e9e0a77205d97b24b00e53939060ca76245c1` — **unchanged** by rollback |
| Governance docs on `main` | Through **`40e07e86a468ad8096444beba918bd6bbb549e38`** |
| Production W1 forwarding | **OFF** |
| Forward env trio | **EMPTY** |
| Bound stub | **`UnknownDesignInvokeStub`** |
| Laravel timeout env | **360** s |
| Rollback `.env` backup suffix | `pre-gate2-rollback-20261209T023218Z` (see I4.26) |
| Gate 3 test Sanctum device | **Revoked** (I4.18) |
| Production Sanctum tokens (active) | **0** after [I4.27](../operations/I4.27-PRODUCTION-SANCTUM-TOKEN-HYGIENE-2026-12-09.md) (was **11** gate/E2E rows) |
| Health at last verification | **HTTP 200** |
| Unauthenticated `POST /api/ai/design-generations` | **HTTP 401** at last verification |

Secret values are **never** recorded in PMR or linked ops docs.

---

## 4. Unchanged from v1.11 (by reference)

The following remain as documented in **ACCEPTED** [v1.11](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) and must not be reinterpreted:

- I4.9 staging completion and I4.10 Gate 1–3 **PASS** outcomes  
- Gate 3 identifiers (`request_id` `i4-3prod-20261209T012058Z`, generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf`)  
- I4.18 Gate 3 token deletion (**12 → 11** tokens)  
- W2 **inactive** at Gate 3 era  
- OpenRouter invoice reconciliation **NOT VERIFIED**

---

## 5. Operational boundaries — W1 / W2 (production, post-rollback)

| Item | State |
|------|--------|
| W1 workflow (n8n) | **Active** — Laravel forward path **disabled** while env trio empty |
| W2 workflow | **Inactive** |
| Production forwarding | **OFF** (live) |
| New authenticated design-generation | **Does not** forward to W1 via `HttpDesignInvokeStub` while **OFF** |
| Re-enable forwarding | **Gate 2** procedure — separate owner authorization |

---

## 6. Outstanding work (selected — updated)

| Item | Status |
|------|--------|
| PMR v1.12 **ACCEPTED** | **COMPLETE** (9 Dec 2026) |
| Sanctum token hygiene | **COMPLETE** — [I4.27](../operations/I4.27-PRODUCTION-SANCTUM-TOKEN-HYGIENE-2026-12-09.md) |
| OpenRouter invoice / dashboard reconciliation | **NOT VERIFIED** (portal) — app evidence in [I4.29](../operations/I4.29-GATE3-OPENROUTER-RECONCILIATION-2026-12-09.md) |
| W2 async product path | **Inactive** — position [I4.31](../operations/I4.31-W2-ASYNC-PRODUCT-POSITION-2026-12-09.md) |
| Gate 2 re-enable | Policy [I4.28](../operations/I4.28-GATE-2-REENABLE-POLICY-2026-12-09.md) — **not scheduled** |
| vm100 code vs governance | [I4.30](../operations/I4.30-PRODUCTION-DEPLOY-POSTURE-2026-12-09.md) |
| Additional production design-generation tests | **Not authorized** except explicit owner gates |
| Gate 2 re-enable window | **Not scheduled** |

---

## 7. Version history

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| 1.11 | 9 Dec 2026 | **ACCEPTED** | Gate 1–3, I4.17/I4.18 — [immutable](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) |
| **1.12** | **9 Dec 2026** | **ACCEPTED** | **This document** — post–Gate 3 rollback, live **OFF**, I4.27 hygiene |

---

## 8. Related canonical documents

| Document | Role |
|----------|------|
| [PMR v1.11](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) | **ACCEPTED** Gate 3 era milestones |
| [I4.17](../operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md) | Controlled production test acceptance |
| [I4.26](../operations/I4.26-GATE2-ROLLBACK-OPERATIONAL-RECORD.md) | Rollback operational record |
| [Assurance report Phase 1](../operations/VIVIDWORKS-POST-GATE3-PRODUCTION-ASSURANCE-REPORT.md) | Read-only assurance |
| [I4.10B runbook](../operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) | Gates, rollback §F.2 |
| [I4.27 Sanctum hygiene](../operations/I4.27-PRODUCTION-SANCTUM-TOKEN-HYGIENE-2026-12-09.md) | Token policy & maintenance |