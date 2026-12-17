# GOSME ACC — Phase K Implementation Scope Approval

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Baseline** | Master Design Record v1.2 §14 (proposed scope) |
| **Status** | **AWAITING OWNER SIGNATURE — NOT AUTHORIZED UNTIL SIGNED** |

---

## 1. Purpose

This document is the **explicit approval boundary** for Phase K **implementation** work beyond repository analysis. Signing approves the **scope described below** — not automatic production cutover, migration execution, or token retirement.

**Until signed:** Phase K implementation remains **NOT AUTHORIZED**.

---

## 2. Preconditions (must be true before implementation starts)

| # | Precondition | Evidence | Owner ☐ |
|---|--------------|----------|---------|
| P1 | Phase J accepted | **VERIFIED — APPROVED FOR OWNER REVIEW** | |
| P2 | K-Gate 0 decisions recorded | OQ-6/7/9 **owner-selected** in addendum + package (signature pending) | ☑ Policy recorded ☐ Signed |
| P3 | ACC merged or integration branch agreed | PR / CI green | |
| P4 | Staging migrate + bootstrap plan approved (separate ops gate) | Ticket | |
| P5 | External consumer inventory reviewed | `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` | |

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
| Production `ADMIN_TOKEN` removal | K-Gate 3 explicit approval |
| Disabling legacy routes | K-Gate 3 |
| `PLATFORM_ADMIN_ENABLED=true` on production | Separate ops authorization |
| Production Super Admin bootstrap | Phase E execution gate |
| Shared DB migrate on production | Owner-run |
| Admin SPA production deploy + DNS | Phase I deploy gate |
| Staff email domain allowlist | OQ-5 **DEFERRED** |

---

## 5. Gate sequence (implementation phase)

1. **K-Gate 0** — This document signed + OQs recorded.  
2. **K-Gate 1** — Consumer inventory + migration/rollback plan accepted.  
3. **K-Gate 2** — Controlled consumer migration on **approved** environments only.  
4. **K-Gate 3** — Retirement authorization.  
5. **K-Gate 4** — Closure and owner acceptance.

---

## 6. Owner approval

| Statement | ☐ |
|-----------|---|
| I approve Phase K **implementation scope** as defined in §3, subject to §4 and gate sequence §5. | |
| I understand repository readiness and local tests do **not** constitute production approval. | |
| I understand Phase K remains **NOT COMPLETE** until K-Gate 4. | |

| Name | Role | Date | Signature |
|------|------|------|-----------|
| Khairul | Owner | | |

**Authorization effective:** only when signed and dated.

---

## 7. References

- `docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md` v1.2 §14  
- `docs/audits/GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`  
- `docs/audits/GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md`