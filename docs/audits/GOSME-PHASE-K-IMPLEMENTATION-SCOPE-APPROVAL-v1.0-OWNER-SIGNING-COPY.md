# GOSME ACC — Phase K Implementation Scope Approval

**AUTHORITATIVE TEXT** — matches `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md` **v1.0** (unchanged meaning).  
**Purpose of this copy:** print or export to PDF for **Owner §6 signature** only.  
**Status:** **AWAITING OWNER SIGNATURE — NOT AUTHORIZED UNTIL SIGNED**

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Baseline** | Master Design Record v1.2 §14 |

---

## 1. Purpose

This document is the **explicit approval boundary** for Phase K **implementation** work beyond repository analysis. Signing approves the **scope described below** — not automatic production cutover, migration execution, or token retirement.

**Until signed:** Phase K implementation remains **NOT AUTHORIZED**.

---

## 2. Preconditions (must be true before implementation starts)

| # | Precondition | Evidence | Owner ☐ |
|---|--------------|----------|---------|
| P1 | Phase J accepted | **VERIFIED — APPROVED FOR OWNER REVIEW** | |
| P2 | K-Gate 0 decisions recorded | OQ policy recorded; S6 PDF deposited | |
| P3 | ACC merged or integration branch agreed | `main` @ `d88ad81` — CI policy **G1-6 owner decision pending** | |
| P4 | Staging migrate + bootstrap plan approved (separate ops gate) | G1-5 plan PDF deposited — execution separate | |
| P5 | External consumer inventory reviewed | P5 attestation PDF deposited | |

---

## 3. In-scope implementation (when authorized)

Aligned with Master Design Record v1.2 §14 — **K1 through K5**:

| Workstream | Authorized activities (after signature) |
|------------|----------------------------------------|
| **K1** | Security/access review remediation PRs; matrix conformance fixes if gaps found |
| **K2** | Auth hardening per OQ-6 **C** (no 2FA in Phase K); no allowlist (OQ-5 deferred) |
| **K3** | Consumer migration **per approved plan**; coexistence period; **no** token removal until K-Gate 3 |
| **K4** | Policy per OQ-9 when implemented; **deletion jobs** only after separate engineering authorization |
| **K5** | Staging verification, browser role-matrix, final report |

---

## 4. Out of scope unless separately authorized

| Item | Notes |
|------|--------|
| Production `LEGACY_BEARER_TOKEN` removal | K-Gate 3 explicit approval |
| Disabling legacy routes | K-Gate 3 |
| `PLATFORM_STAFF_API_ENABLED=true` on production | Separate ops authorization |
| Production platform superuser bootstrap | Phase E execution gate |
| Shared DB migrate on production | Owner-run |
| platform staff SPA production deploy + DNS | Phase I deploy gate |
| Staff email domain allowlist | OQ-5 **DEFERRED** |

---

## 5. Gate sequence (implementation phase)

1. **K-Gate 0** — This document signed + OQs recorded.  
2. **K-Gate 1** — Consumer inventory + migration/rollback plan accepted.  
3. **K-Gate 2** — Controlled consumer migration on **approved** environments only.  
4. **K-Gate 3** — Retirement authorization.  
5. **K-Gate 4** — Closure and owner acceptance.

---

<div style="page-break-before: always;"></div>

## 6. Owner approval — SIGN HERE (authoritative S7 / G0-5)

**Sign and date below.** Deposit scanned PDF as:  
`docs/audits/evidence/GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0-SIGNED.pdf`

| # | Statement | Owner initial or ☑ |
|---|-----------|-------------------|
| **6.1** | I approve Phase K **implementation scope** as defined in **§3**, subject to **§4** and gate sequence **§5**. | ☐ |
| **6.2** | I understand repository readiness and local tests do **not** constitute production approval. | ☐ |
| **6.3** | I understand Phase K remains **NOT COMPLETE** until **K-Gate 4**. | ☐ |

| Field | Value |
|-------|--------|
| **Owner name** | Khairul |
| **Role** | Owner |
| **Date** | _________________________________ |
| **Signature** | _________________________________ |

**Authorization effective:** only when **both** date and signature are completed.

---

## 7. References

- `docs/architecture/MDR-v1.2-PHASE-B-DATA-MODEL-DESIGN.md` v1.2 §14  
- `docs/audits/GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`  
- `docs/audits/GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md`

---

**Print note:** For PDF export, prefer `docs/audits/print/GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0-OWNER-SIGNING.pdf` (generated from HTML companion in same folder).