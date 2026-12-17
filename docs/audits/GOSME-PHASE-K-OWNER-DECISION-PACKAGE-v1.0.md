# GOSME ACC — Phase K Owner Decision Package (OQ-6, OQ-7, OQ-9)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Purpose** | Owner decisions for Phase K gate preparation |
| **Preserved** | OQ-5 **DEFERRED**, OQ-8 **UNCHANGED** (`GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md`) |
| **Recording status** | **Owner-selected** — reflected below; **formal signature/date pending** |

---

## Owner decision summary (recorded)

| ID | Selected | Decision |
|----|----------|----------|
| **OQ-6** | **C** | **REJECT for Phase K** — no 2FA in Phase K; may reconsider in future upgrade (not permanent rejection) |
| **OQ-7** | **A** | **Soft deactivation only** — no hard delete of `platform_staff` in ACC scope |
| **OQ-9a** | — | **7-year** retention period |
| **OQ-9b** | **9b-1** | Retain all inquiry CSV fields (full message, email) |
| **OQ-9c** | — | Retain original email in audit metadata filters (no redaction per owner decision) |
| **OQ-9d** | **9d-1** | Automated deletion **permitted after** 7 years; engineering job **not** authorized in this task |

Canonical copy: `GOSME-PHASE-K-OWNER-DECISION-ADDENDUM-v1.0.md`.

---

## OQ-6 — Staff two-factor authentication (2FA)

### Context

- Platform staff login: email/password → Sanctum token (`PlatformAdminLoginController`).
- Admin SPA: `sessionStorage` bearer token (`gosme.platform.<vm100-deploy-ssh-user>.session`).

### Options

| ID | Decision | Implications |
|----|----------|--------------|
| **OQ-6-A** | **Implement** 2FA | Not selected |
| **OQ-6-B** | **Defer** | Not selected |
| **OQ-6-C** | **Reject for Phase K** | **Owner-selected** — no 2FA in Phase K; future upgrade may revisit |

### Owner selection

| Field | Value |
|-------|--------|
| Selected | ☑ **C** (Phase K reject; not permanent) |
| Notes | 2FA explicitly out of Phase K scope |
| Signature / date | _Pending formal sign-off_ |

---

## OQ-7 — Staff record deletion policy

### Options

| ID | Decision | Implications |
|----|----------|--------------|
| **OQ-7-A** | **Soft deactivation only** | **Owner-selected** |
| **OQ-7-B** | Other approach | Not selected |

### Owner selection

| Field | Value |
|-------|--------|
| Selected | ☑ **A** |
| Signature / date | _Pending formal sign-off_ |

---

## OQ-9 — Audit retention, export PII, redaction, deletion

### OQ-9a — Retention period

**Owner-selected:** **7-year** retention period for audit data within ACC policy scope.

| Owner | Value |
|-------|--------|
| Retention | **7 years** |

### OQ-9b — Export PII handling (inquiry CSV)

**Owner-selected:** **9b-1** — retain all existing fields including full **message** and **email**.

| Owner | ☑ **9b-1** |

### OQ-9c — Redaction in audit metadata

**Owner-selected:** Retain **original email** in `inquiry.exported` metadata filters (contrast with optional 9c-1 redaction — not chosen).

| Owner | Retain email in export audit filters |

### OQ-9d — Automated deletion

**Owner-selected:** **9d-1** — automated deletion **permitted after** 7-year retention. Job design and implementation require **separate** engineering authorization.

| Owner | ☑ **9d-1** (implementation not started) |

### Owner selection (summary)

| Field | Value |
|-------|--------|
| OQ-9 complete? | ☑ **Yes** (policy recorded; enforcement/deletion jobs not implemented) |
| Signature / date | _Pending formal sign-off_ |

---

## Preserved decisions (no change)

| ID | Status |
|----|--------|
| **OQ-5** | **DEFERRED** — no staff email/domain allowlist |
| **OQ-8** | **UNCHANGED** — monorepo `<vm100-deploy-ssh-user>/` |

---

## §5 Owner decision record (sign-off)

I confirm the selections above for OQ-6, OQ-7, and OQ-9 match the recorded owner decisions.

| Name | Date | Signature |
|------|------|-----------|
| Khairul | | _Pending_ |

**K-Gate 0:** OQ-6/7/9 **recorded**; gate remains **incomplete** until formal sign-off (§5) and **Phase K scope approval** (`GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md`).