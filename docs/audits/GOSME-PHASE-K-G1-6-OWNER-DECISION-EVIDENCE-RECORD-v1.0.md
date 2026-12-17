# GOSME ACC — G1-6 Owner Decision Evidence Record

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Brief source** | `GOSME-PHASE-K-G1-6-OWNER-DECISION-BRIEF-v1.0.md` |

---

## 1. Deposited signed PDF

| Field | Value |
|-------|--------|
| **Repository path** | `docs/audits/evidence/GOSME-PHASE-K-G1-6-OWNER-DECISION-SIGNED.pdf` |
| **SHA-256** | `cb1d7347dc1260c882eb4aaf7d23f77356b1152aa1aff8e52ca677329a1a3339` |
| **Size** | 1,586,230 bytes |
| **Pages** | 6 |
| **Text extraction** | **None** (scanned/image) |

---

## 2. Owner decision — **Option A**

| Field | Value |
|-------|--------|
| **Selected option** | **A** — Accept Cursor Cloud Agent VM test logs on **`main` @ `d88ad81ec0c000010c9d2b622d8fc8b535510a9e`** as G1-6 engineering evidence, in lieu of Origin integration CI for PR **#103** |
| **Provenance** | Owner message **2026-12-17** (`Option A`); signed brief PDF `GOSME-PHASE-K-G1-6-OWNER-DECISION-SIGNED.pdf` |
| **Engineering evidence** | `npm test` **60/60**; Platform PHPUnit **118/0** fail; full PHPUnit **353/0** fail — logs `/opt/cursor/artifacts/stage-a-*.log`; detail `GOSME-PHASE-K-P3-INTEGRATION-CI-EVIDENCE-v1.0.md` §4 |
| **Origin / mirror CI on `d88ad81`** | **NOT VERIFIED** — **preserved** (not waived; owner accepted VM in lieu for G1-6 only) |

---

## 3. Gate impact (Option A — no auto-closure)

| Item | Status |
|------|--------|
| **G1-6 owner policy** | **Option A RECORDED** (this record **v1.1**) |
| **G1-6** gate matrix rows (K-Gate report / Master §8) | **Reconciled** — `GOSME-PHASE-K-GATE-DOCUMENTATION-RECONCILIATION-v1.0.md`; K-Gate report **v1.8**, Master **v3.0** |
| **P3** “PR / CI green” (Impl. scope §2) | **NOT VERIFIED** on Origin; **VM CONFIRMED** per owner acceptance |
| **K-Gate 1** overall | **COMPLETE** (reconciliation **v1.0**) |
| **K-Gate 2** | Unaffected — Option A does **not** remove CI backfill if later required by separate decision |
| **K1–K5 / staging execution** | **NOT started** / **NOT AUTHORIZED** for ops |

---

## Document control

| Version | Date | Summary |
|---------|------|---------|
| **1.1** | 2026-12-17 | Owner **Option A** recorded; PDF + chat provenance. |
| **1.0** | 2026-12-17 | PDF deposited; option pending. |