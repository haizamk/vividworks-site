# VividWorks governance documentation

## Project Master Record (canonical)

| Version | Path | Status | Date |
|---------|------|--------|------|
| **1.12** | [`VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md`](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md) | **ACCEPTED** (live production posture; canonical for ops) | 9 December 2026 (MYT) |
| **1.11** | [`VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md`](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) | **ACCEPTED** (Gate 3 era milestones; immutable) | 9 December 2026 (MYT) |
| 1.10 | [`VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md`](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) | **ACCEPTED** (previous; immutable history) | 9 December 2026 (MYT) |
| 1.9 | [`VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md`](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.9-2026-12-08.md) | **ACCEPTED** (immutable history) | 8 December 2026 (MYT) |
| 1.8 | [`VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md`](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.8-LINEAGE.md) | **DRAFT** (external only; not stored in git) | Referenced 22 November 2026 |

**Owner exports (PDF, owner-held; not in git):** v1.11 — `VividWorks_Project_Master_Record_v1.11_ACCEPTED_2026-12-09.pdf`; v1.12 — `VividWorks_Project_Master_Record_v1.12_ACCEPTED_2026-12-09.pdf`.

**Precedence:** **v1.12** is the **current ACCEPTED** record for **live production operational posture** and post–Gate 3 reconciliation. **v1.11** remains **immutable** for I4.10 Gates 1–3 and I4.17/I4.18 acceptance-era milestones — do not edit. **v1.9** and **v1.10** are immutable historical records. **I4 closeout index:** [I4-CLOSEOUT-INDEX](../operations/I4-CLOSEOUT-INDEX-2026-12-09.md) (I4.17, I4.26–I4.31, assurance). Governance does not replace domain-specific canonical docs (for example [`docs/foundation-identity/I0-DECISION-RECORD-2026-11-27.md`](../foundation-identity/I0-DECISION-RECORD-2026-11-27.md), [`FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md`](../foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md)).

**Secrets:** Master records must never contain authentication tokens, callback secrets, W1 header values, or other credentials.

## Owner decisions (product / domain)

| Date | Document | Topic |
|------|----------|--------|
| 10 Dec 2026 | [`OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md`](./OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md) | Customer published URL pattern `*.gosme.my`; preview vs publish; OD-6/OD-7 partial |
| 12 Dec 2026 | [`GOSME-OWNER-DECISIONS-2026-12-12.md`](./GOSME-OWNER-DECISIONS-2026-12-12.md) | `demo-{slug}` staging browse; **OD-8 = N**; Grapes spike-only; no `*.staging.gosme.my` |
| 14 Dec 2026 | [`GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md`](./GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md) | **OD-3** Starter RM0 quota table + Laravel config |

## Architecture baselines (planning)

| Version | Document | Status |
|---------|----------|--------|
| 1.0 | [`PLAN-3-TECHNICAL-ARCHITECTURE-BASELINE-v1.0-2026-12-10.md`](../architecture/PLAN-3-TECHNICAL-ARCHITECTURE-BASELINE-v1.0-2026-12-10.md) | **Planning approved** — implementation not started (Plan 3 e-commerce tier) |