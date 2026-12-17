# GOSME Phase K — Owner signed PDF evidence manifest

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 17 December 2026 |
| **Deposit batch** | Batches AM, PM (sign-off pack), **third** — S7 §6 + G1-6 |
| **Repository folder** | `docs/audits/evidence/` |

**Rules:** Markdown source files are **not** auto-filled from PDFs. Gate closure still requires gate criteria in authoritative docs (e.g. **G1-6** CI policy, **`IMPLEMENTATION-SCOPE-APPROVAL` §6**). PDFs are **scanned/image** (no reliable text extraction).

---

## Deposited artifacts

| Purpose | Canonical path | SHA-256 | Size | Pages | Deposit |
|---------|----------------|---------|------|-------|---------|
| **S6** OQ sign-off v1.1 (first batch) | `GOSME-PHASE-K-S6-OWNER-DECISION-PACKAGE-v1.1-SIGNED.pdf` | `4db15098857b0280ca601f56a21b8ab1e03db811e02fd783653f57579ceead5f` | 1,972,420 | 7 | 2026-12-17 AM |
| **S6** v1.1 (upload 2 — duplicate bytes) | `GOSME-PHASE-K-S6-OWNER-DECISION-PACKAGE-v1.1-SIGNED-UPLOAD2.pdf` | `d1bb99ef7a678f9ff644cd327822f29c7177152a7c727d807b9b782fcc198ff5` | 1,974,114 | 7 | 2026-12-17 PM |
| **S6** v1.1 (upload 3 — distinct scan) | `GOSME-PHASE-K-S6-OWNER-DECISION-PACKAGE-v1.1-SIGNED-UPLOAD3.pdf` | `71e185bc88fcfdef346b7ff6dcdd55cc1e5d8a13b2b1a44d648f50d513e5b9ce` | 1,940,689 | 7 | 2026-12-17 PM |
| **S7** readiness index | `GOSME-PHASE-K-S7-SIGNOFF-READINESS-PACKAGE-v1.0-SIGNED.pdf` | `96914f54b2c856ab3cd95d49c96dfca528435043627d2d4f59038c60b52fd9b4` | 717,496 | 3 | 2026-12-17 AM |
| **P1 / G0-6** Phase J reconfirm | `GOSME-PHASE-K-G0-6-PHASE-J-RECONFIRMATION-v1.0-SIGNED.pdf` | `0d3c38a667f87faeb8c93e1e7dbcbb71645def60073146f97128abb445a1b444` | 301,247 | 1 | 2026-12-17 PM |
| **Master** ACK / RR / R / G1-2–4 sign pages | `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0-SIGNED.pdf` | `250b91b0a132a09db6251ef46f23a8a0a5c742bdf411d41128dd1fdcf2cab411` | 9,934,020 | 47 | 2026-12-17 PM |
| **RR** worksheet v2.5 | `GOSME-PHASE-K-RR-OWNER-REVIEW-WORKSHEET-v1.0-SIGNED.pdf` | `fca6f912dbd5bfa39271324f1d42f644713d31155aa3a3aa1499590b0b0f0fc5` | 8,950,074 | 31 | 2026-12-17 PM |
| **E6** sheet v1.2 | `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0-SIGNED.pdf` | `010fdabb1c6800411c749504dc0e82434eca3e0d33456a4e5dbd331698a6c6e1` | 2,368,403 | 12 | 2026-12-17 PM |
| **P4 / G1-5** staging ops plan | `GOSME-PHASE-K-G1-5-STAGING-OPS-PLAN-v1.0-SIGNED.pdf` | `643591876f993f19f5acfc77d90efa666543b15b4f74f70f4e119ae58eba9241` | 1,539,022 | 6 | 2026-12-17 PM |
| **P5** inventory attestation | `GOSME-PHASE-K-P5-EXTERNAL-INVENTORY-REVIEW-ATTESTATION-v1.0-SIGNED.pdf` | `3d85110a4144382b5805c3ebaa0035933fda0947c4608deab992d2dc75bd2996` | 571,178 | 2 | 2026-12-17 PM |
| Gate preparation (migration/rollback ack) | `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0-SIGNED.pdf` | `81929f9fe811d5531f19508903c1784eec99286016c6aee22b6fa0c4d3ff270a` | 6,079,964 | 24 | 2026-12-17 PM |
| **S7 / G0-5** scope §6 (authoritative) | `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0-SIGNED.pdf` | `7c286ce4cad062df534a706597bdab6a8662c99f8c2342fcca605c9eb265c7ec` | 1,431,606 | 6 | 2026-12-17 PM+ |
| **G1-6** owner decision brief | `GOSME-PHASE-K-G1-6-OWNER-DECISION-SIGNED.pdf` | `cb1d7347dc1260c882eb4aaf7d23f77356b1152aa1aff8e52ca677329a1a3339` | 1,586,230 | 6 | 2026-12-17 PM+ |

**Evidence records:** `GOSME-PHASE-K-S7-IMPLEMENTATION-SCOPE-EVIDENCE-RECORD-v1.0.md`, `GOSME-PHASE-K-G1-6-OWNER-DECISION-EVIDENCE-RECORD-v1.0.md`

---

## Not deposited / still outstanding

| Artifact | Notes |
|----------|--------|
| **G1-6 option** | **Option A** recorded — `GOSME-PHASE-K-G1-6-OWNER-DECISION-EVIDENCE-RECORD-v1.0.md` **v1.1** |
| Staging **execution** authorization | Separate ops ticket |
| **K-Gate 3 / 4** | Future signed records |

---

## S6 canonical choice

Three distinct S6 scans exist (`4db15098…`, `d1bb99ef…`, `71e185bc…`). **Primary** cross-reference remains the first deposited file (`…-SIGNED.pdf`). Owner may designate **UPLOAD2** or **UPLOAD3** as superseding via ticket; do not delete prior files without owner instruction.

---

## Gate status (after `GOSME-PHASE-K-GATE-DOCUMENTATION-RECONCILIATION-v1.0`)

| Item | Status |
|------|--------|
| **K-Gate 0** | **COMPLETE** |
| **K-Gate 1** | **COMPLETE** (**UNKNOWN** preserved) |
| **K1–K5 scope** | **AUTHORIZED** (S7 §6 PDF) |
| **K-Gate 2 / migration** | **NOT REACHED** |
| **Staging execution** | **NOT AUTHORIZED** |