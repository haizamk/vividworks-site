# GOSME ACC — Phase K Owner Decision Addendum

| Field | Value |
|-------|--------|
| **Project** | GOSME Admin Control Center |
| **Baseline** | Master Design Record **v1.2** (unchanged) |
| **Addendum version** | 1.0 (decision update recorded below) |
| **Decision record date** | 16 December 2026 |
| **Owner** | Khairul |
| **Purpose** | Record owner decisions for Phase K without editing the master design record |
| **Formal sign-off** | **Pending** — owner decisions below are **recorded as selected**; signature/date not entered in this task |

---

## Owner decision confirmation (final review)

| ID | Status | Owner decision summary |
|----|--------|-------------------------|
| **OQ-5** | **DEFERRED** | No staff email/domain allowlist; SUPER_ADMIN-only staff creation. |
| **OQ-6** | **RESOLVED (Phase K)** | **C — REJECT for Phase K** (no 2FA in Phase K); may reconsider in a future upgrade — **not** a permanent rejection. |
| **OQ-7** | **RESOLVED** | **A — APPROVED:** soft deactivation only; no hard delete of `platform_staff` within ACC scope. |
| **OQ-8** | **UNCHANGED** | Admin SPA remains in monorepo (`<vm100-deploy-ssh-user>/`). |
| **OQ-9** | **RESOLVED** | **9a:** 7-year retention · **9b:** retain all inquiry CSV fields (full message, email) · **9c:** retain original email in audit export metadata filters · **9d:** automated deletion **permitted after** 7 years (job design/implementation = separate engineering; **not** started here). |

**Phase K implementation:** still **NOT AUTHORIZED** and **NOT COMPLETE** until scope approval, K-Gates, and owner acceptance per gate documents.

---

## Decision log (detail)

| ID | Status | Owner decision | Implementation impact |
|----|--------|----------------|----------------------|
| **OQ-5** | **DEFERRED** | No email/domain allowlist for staff provisioning. Staff creation remains under **SUPER_ADMIN** control only. | No allowlist code in Phase K until re-opened. |
| **OQ-6** | **RESOLVED (Phase K)** | **Option C — REJECT for Phase K.** No 2FA implementation in Phase K. 2FA may be reconsidered in a future upgrade; this is **not** a permanent product rejection. | No 2FA code or policy in Phase K. K2 closes 2FA scope for Phase K as “rejected for this phase.” |
| **OQ-7** | **RESOLVED** | **Option A — APPROVED.** Soft deactivation only. No hard deletion of `platform_staff` records within ACC scope. | Aligns with existing `PlatformStaffService` deactivate/reactivate; no hard-delete feature in Phase K unless a future owner decision changes OQ-7. |
| **OQ-8** | **UNCHANGED** | Admin SPA remains in the **monorepo** (`<vm100-deploy-ssh-user>/` package). | No repo-split work. |
| **OQ-9** | **RESOLVED** | **9a:** Retain `platform_audit_events` (and related audit policy scope) for **7 years**. **9b:** Inquiry CSV exports retain **all** existing fields including full `message` and `email`. **9c:** Retain **original email** in `inquiry.exported` audit metadata filters (no redaction of that field per this decision). **9d:** **Automated deletion permitted** after the 7-year retention period; purge job design, legal review, and implementation are **out of scope** until a separate engineering authorization — **do not** start deletion jobs in documentation-only or gate-prep work. | K4 policy defined for Phase K planning; implementation of retention enforcement and deletion jobs requires separate work items. |

---

## Authorization scope (unchanged)

- Phase K **repository** analysis and documentation updates remain within prior authorized boundaries.
- Phase K is **not complete**; production migration, `ADMIN_TOKEN` removal, consumer switches, migrate, bootstrap, flag enablement, deploy, and **implementation scope** remain **not authorized** until explicit scope approval document is signed.

---

## Revision note

| When | Change |
|------|--------|
| 2026-12-16 | Initial addendum (OQ-5 deferred; OQ-6/7/9 open) |
| 2026-12-16 | Owner explicit decisions recorded for **OQ-6, OQ-7, OQ-9** (see confirmation table) |

## References

- Master Design Record v1.2 §13 (open questions — superseded for OQ-6/7/9 **in Phase K audit track only** by this addendum; MDR not edited)
- `docs/audits/GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md`
- `docs/audits/GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`