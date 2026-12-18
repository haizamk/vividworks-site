# GOSME ACC — K-Gate 3 planning (legacy retirement)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 18 December 2026 |
| **Status** | **SUPERSEDED** — execution: `GOSME-PHASE-K-K-GATE-3-EXECUTION-RECORD-v1.0.md` |
| **Prerequisite** | G1-5 production ACC **live**; K-Gate 2 sign-off **complete** |

---

## 1. Purpose

Define the **owner-gated** path to retire Laravel legacy L1/L2 (`LEGACY_BEARER_TOKEN` / operator bearer) and optional Express L1 on hosts where it could be re-enabled — **after** every approved consumer uses platform Sanctum + RBAC.

**This document does not authorize** token removal, route disable, or production env edits.

---

## 2. Entry criteria (proposed)

| ID | Criterion |
|----|-----------|
| G3-E1 | Production ACC smoke checklist **S1–S6** complete (owner) |
| G3-E2 | External consumer inventory reviewed; each in-scope consumer has cutover plan row |
| G3-E3 | Parallel verification recorded (legacy vs platform) per consumer on target env |
| G3-E4 | Hub dump gate immediately before any prod change that touches legacy flags |
| G3-E5 | Explicit owner message: **«Authorize K-Gate 3 execution»** (separate from ACC enablement) |

---

## 3. Workstreams (outline)

| Wave | Focus | Repo / ops |
|------|--------|------------|
| **G3-W0** | Inventory delta vs K-Gate 2 W2/W3 | Re-run preview + prod inventory scripts |
| **G3-W1** | Per-consumer cutover | `GOSME-PHASE-K-K3-CONSUMER-MIGRATION-ENGINEERING-CHECKLIST-v1.0.md` |
| **G3-W2** | Staging legacy disable **trial** (optional) | Coexistence off on staging only; rollback doc |
| **G3-W3** | Production legacy disable | Production API host `.env` token unset + route policy; maintenance window |
| **G3-W4** | Sign-off + monitoring | 48h soak scripts; incident runbook |

---

## 4. Explicit exclusions until Gate 3 execution

- Removing legacy marketing bearer token from production deploy paths without separate R-05 decision
- Disabling `api.vividworks.my` customer auth or tenant flows
- Hub schema rollback without owner + dump restore

---

## 5. Evidence to collect before execution authorization

| Artifact | Source |
|----------|--------|
| Consumer cutover table (dated) | Ops + inventory v1.0 |
| Parity logs | `gosme-k-gate2-w0-staging-inquiry-parity.sh`, PHPUnit parity tests |
| Prod/staging legacy probe history | W2/W3 inventory scripts |
| ACC production record | `GOSME-PHASE-K-G1-5-PRODUCTION-OPS-EXECUTION-RECORD-v1.0.md` |

---

## 6. Owner approval (execution — future)

**Authorization recorded:** owner message «authorize K-Gate 3 execution» (18 Dec 2026). Execution record v1.0.

| Owner | Khairul |
| Date | 18 December 2026 |
| Authorize K-Gate 3 execution | ☑ |

---

## 7. References

- `GOSME-PHASE-K-K-GATE-2-SIGNOFF-v1.0.md`
- `GOSME-PHASE-K-K3-CONSUMER-MIGRATION-ENGINEERING-CHECKLIST-v1.0.md`
- `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`