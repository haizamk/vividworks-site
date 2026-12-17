# GOSME ACC — Phase K Owner Decision Package — Formal S6 Sign-Off Record

| Field | Value |
|-------|--------|
| **Document** | `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.1.md` |
| **Version** | 1.1 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Purpose** | Owner-ready **S6** formal sign-off record for **OQ-5** through **OQ-9d** |
| **Supersedes (for sign-off use)** | `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md` (**v1.0** preserved as historical — **not** edited) |
| **Authoritative inputs** | Addendum **v1.0**; Master Owner Package **v2.8** §7 + S6 ChatGPT confirmation; Gate Preparation **v1.0** §3 |
| **Formal S6 status** | **AWAITING OWNER SIGNATURE** — date and signature fields below intentionally **blank** |
| **K-Gate 0 / K-Gate 1** | **NOT COMPLETE** |

---

## A. Consolidated S6 decision register

| Decision | Owner-confirmed outcome |
|----------|-------------------------|
| **OQ-5** | **DEFERRED** — no staff email/domain allowlist |
| **OQ-6** | **C** — no 2FA in Phase K; may revisit in future |
| **OQ-7** | **A** — soft deactivation only; no hard deletion |
| **OQ-8** | **UNCHANGED** — monorepo staff SPA package |
| **OQ-9a** | **Seven-year** audit retention |
| **OQ-9b** | Full inquiry CSV fields, including **message** and **email** |
| **OQ-9c** | Retain **original email** in audit export metadata filters |
| **OQ-9d** | Automated deletion **permitted after** seven years; **implementation** requires separate engineering authorization |

**Prior confirmation (not a substitute for signature below):** Master **v2.8** §7 records explicit owner confirmation in **ChatGPT** (2026-12-17) that these eight outcomes match the consolidated **S6** briefing. **Recorded confirmation ≠ formal S6 sign-off.**

---

## B. Option mapping (OQ-6, OQ-7, OQ-9)

Mappings align with `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md` and `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md`. **No option was substituted** for a different owner intent.

| ID | Mapped option / form | Owner outcome |
|----|----------------------|---------------|
| **OQ-5** | Preserved (Addendum) | **DEFERRED** — no allowlist |
| **OQ-6** | **OQ-6-C** | **Reject for Phase K** — no 2FA; future upgrade may revisit (**not** permanent product rejection) |
| **OQ-7** | **OQ-7-A** | **Soft deactivation only** — no hard delete of `platform_staff` in ACC scope |
| **OQ-8** | Preserved (Addendum) | **UNCHANGED** — platform staff SPA in monorepo **`staff-spa/`** |
| **OQ-9a** | Retention duration (owner value) | **7 years** — see §B.1 |
| **OQ-9b** | **9b-1** | Retain all inquiry CSV fields (full message, email) |
| **OQ-9c** | **Owner explicit (no 9c-1 redaction)** | Retain original email in `inquiry.exported` audit metadata filters — **not** optional redaction path **9c-1** |
| **OQ-9d** | **9d-1** | Deletion **permitted after** retention period; job design/execution **not** authorized here |

### B.1 OQ-9a — Seven-year retention; storage-tier clarification

| Aspect | Statement |
|--------|-----------|
| **Recorded owner decision** | **Seven-year** retention for audit data within ACC policy scope (including `platform_audit_events` per Addendum). |
| **What this document does not assume** | The seven-year decision **does not** define hot/online storage versus cold/archive tiers, backup media, or operational retention mechanics. |
| **If a form requires tier wording** | **Owner clarification required** before mapping to a specific infrastructure or archive option. This package preserves the **seven-year policy duration only**. |

---

## C. Formal S6 declaration

I, the undersigned **Owner**, confirm and **ratify** the eight decisions listed in **§A** (OQ-5 through OQ-9d), including the option mappings in **§B**, as the Phase K **Open Questions (OQ)** policy set for **S6** formal sign-off.

I understand that:

- **Recorded** owner decisions and **ChatGPT** confirmation (Master **v2.8** §7) are **not** replaced by this declaration until **date** and **signature** are completed below.
- **Formal S6 sign-off** ≠ Phase K **implementation scope** approval (**S7** / `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md`).
- **OQ-9d** policy acceptance **does not** authorize deletion **job** implementation or execution.

| Field | Value |
|-------|--------|
| **Owner name** | Khairul |
| **Role** | Owner |
| **Date** | __________________ |
| **Signature** | __________________ |

**Status after preparation:** ☐ **Signed and dated** — **NOT CHECKED** (awaiting owner).

---

## D. Scope boundary — S6 does not authorize

**S6** approval covers **OQ policy decisions only**. Signing **§C** does **not** authorize:

| Excluded activity | Notes |
|-------------------|--------|
| Phase K **implementation** (general) | Implementation Scope §1 — separate **S7** signature and prerequisites |
| **K1–K5** execution | MDR §14; gates **K-Gate 0–4** |
| Shared database **migration** | Separate owner / ops authorization |
| platform superuser **bootstrap** (real environments) | Phase E execution gate |
| **`PLATFORM_STAFF_API_ENABLED` activation** | Separate ops authorization (staging/production) |
| **Staging** or **production** **deployment** | Master §9 **E–F** |
| **OQ-9d** deletion **job** implementation or **execution** | Policy ≠ engineering job |
| Legacy **token** or **route** **retirement** | **K-Gate 3** — not reached |

**K-Gate 0** remains **NOT COMPLETE** until **G0-1**–**G0-6** criteria are satisfied (including **G0-5** scope approval and formal **G0-1**–**G0-4** sign-off). **K-Gate 1** remains **NOT COMPLETE**.

---

## E. Cross-references

| Item | Location |
|------|----------|
| Sign-off pack **S6** | `GOSME-PHASE-K-OWNER-SIGNOFF-READINESS-PACK-v1.0.md` **v1.3** §2 |
| Master OQ table | `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` **v2.8** §7 |
| Historical package (OQ-6/7/9 detail) | `GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md` **v1.0** |
| Preserved OQ-5 / OQ-8 | `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md` **v1.0** |

---

## Document control

| Version | Date | Summary |
|---------|------|---------|
| **1.1** | 2026-12-17 | Full **S6** sign-off record OQ-5–OQ-9d; option mapping; OQ-9a tier note; formal declaration with blank date/signature; scope boundary. |
| **1.0** | 2026-12-16 | Historical — OQ-6/7/9 package (`…-v1.0.md`, unchanged). |