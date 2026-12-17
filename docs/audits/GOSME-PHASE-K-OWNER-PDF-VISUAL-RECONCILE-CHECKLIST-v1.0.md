# GOSME ACC — Owner PDF visual reconcile checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Purpose** | Spot-check **image/scanned** signed PDFs against repository source markdown (**no OCR** in repo) |
| **Authority** | Signed PDFs in `docs/audits/evidence/` + manifest SHA-256; repo signature blocks stay **blank** |

---

## How to use

1. Open each PDF locally (not required in git UI).
2. Compare **meaning** to the source file and evidence record — not byte-for-byte text.
3. Mark **PASS** / **FAIL** / **N/A** in the owner column; note mismatches on a separate ticket (do not transcribe §6 signatures into markdown).
4. Full hashes: `GOSME-PHASE-K-OWNER-SIGNED-PDF-EVIDENCE-MANIFEST-v1.0.md` **v1.1**.

---

## Reconcile matrix

| ID | Signed PDF (`evidence/`) | Source markdown | Evidence record | Compare (minimum) | Owner ☐ |
|----|--------------------------|-----------------|-----------------|-------------------|---------|
| **VR-S6** | `GOSME-PHASE-K-S6-OWNER-DECISION-PACKAGE-v1.1-SIGNED.pdf` | `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.1.md` §A–§B | S6 evidence **v1.1** | OQ-5–OQ-9d table matches; dated signature present | |
| **VR-S6-ALT** | `…-SIGNED-UPLOAD2.pdf`, `…-UPLOAD3.pdf` | Same | Manifest | Optional duplicate scans vs **VR-S6** canonical | |
| **VR-S7-IDX** | `GOSME-PHASE-K-S7-SIGNOFF-READINESS-PACKAGE-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-S7-SIGNOFF-READINESS-PACKAGE-v1.0.md` | S7 readiness evidence | Index only — **does not** replace **VR-S7-SCOPE** | |
| **VR-S7-SCOPE** | `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md` §3–§5 intent; repo **§6 blank** | S7 scope evidence **v1.0** | Three §6 statements signed; K1–K5 scope boundary understood | |
| **VR-P1** | `GOSME-PHASE-K-G0-6-PHASE-J-RECONFIRMATION-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-G0-6-PHASE-J-RECONFIRMATION-v1.0.md` | Manifest | Phase J baseline attestation | |
| **VR-G1-1-M** | `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0-SIGNED.pdf` | Master **v3.0** (filename unchanged) | Manifest | §4 ACK-E*, §6 RR, §10.1–10.4 signature blocks | |
| **VR-G1-1-RR** | `GOSME-PHASE-K-RR-OWNER-REVIEW-WORKSHEET-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-RR-OWNER-REVIEW-WORKSHEET-v1.0.md` | Manifest | RR-01–RR-12 **ACCEPT RISK** + signatures | |
| **VR-G1-1-E6** | `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0.md` | Manifest | A1–A8 + attestation signature | |
| **VR-G1-2-4** | `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` | Manifest | Migration sequence §5.2 + rollback §7 acks | |
| **VR-G1-5** | `GOSME-PHASE-K-G1-5-STAGING-OPS-PLAN-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-G1-5-STAGING-OPS-PLAN-v1.0.md` §10 | Plan **v1.0** | Plan approval only — **not** execution authorization | |
| **VR-P5** | `GOSME-PHASE-K-P5-EXTERNAL-INVENTORY-REVIEW-ATTESTATION-v1.0-SIGNED.pdf` | `GOSME-PHASE-K-P5-EXTERNAL-INVENTORY-REVIEW-ATTESTATION-v1.0.md` | Manifest | P5 attestation ≠ G1-1 closure | |
| **VR-G1-6** | `GOSME-PHASE-K-G1-6-OWNER-DECISION-SIGNED.pdf` | `GOSME-PHASE-K-G1-6-OWNER-DECISION-BRIEF-v1.0.md` | G1-6 evidence **v1.1** | **Option A** — VM logs in lieu of Origin CI | |

---

## After reconcile

| Outcome | Action |
|---------|--------|
| All **PASS** | File checklist (PDF or owner-held); no gate re-open required if reconciliation already applied |
| Any **FAIL** | Do **not** assume signature validity; open correction (new PDF deposit + manifest addendum) |
| **VR-S7-SCOPE** missing | **K1–K5** scope not authorized — treat as blocker |

**Gate posture (repo):** `GOSME-PHASE-K-GATE-DOCUMENTATION-RECONCILIATION-v1.0.md` · **K-Gate 2+** / staging execution remain **NOT AUTHORIZED**.

---

## References

- `docs/audits/evidence/README.md`
- `GOSME-PHASE-K-COMPLETE-OWNER-SIGNOFF-INVENTORY-v1.0.md` **v1.1**
- `GOSME-PHASE-K-S7-INTERPRETATION-DISPOSITION-v1.0.md` (interpretation **not** binding)