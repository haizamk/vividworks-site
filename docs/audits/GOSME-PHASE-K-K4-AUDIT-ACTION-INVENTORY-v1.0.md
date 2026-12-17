# GOSME ACC — Phase K K4 platform audit action inventory

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Source** | `PlatformAuditRecorder.php`, `PlatformAuditFilter.php` |

---

## SUPPORT allowlist (visible on `/audit-events/support`)

| Action | Recorder method |
|--------|-----------------|
| `inquiry.viewed` | `recordInquiryViewed` |
| `inquiry.exported` | `recordInquiryExported` |
| `support.customer.viewed` | `recordSupportCustomerViewed` |
| `support.tenant.viewed` | `recordSupportTenantViewed` |
| `support.project.viewed` | `recordSupportProjectViewed` |

---

## Recorded actions **not** on SUPPORT allowlist (full audit / ops only)

| Action | Category |
|--------|----------|
| `platform_staff.*` | Staff lifecycle |
| `customer.user.*` | Customer account mutations |
| `tenant.status_changed` | Tenant ops |
| `project.*` | Project mutations |
| `billing.*` | Billing mutations |

---

## Automated enforcement

| Test | Purpose |
|------|---------|
| `PlatformAuditSupportAllowlistCompletenessTest` | SUPPORT-facing actions ⊆ allowlist; sensitive actions excluded |
| `PlatformAuditFilterTest` | Filter resolution + exact-match guard |
| `PlatformAuditEventsApiTest` | SUPPORT API cannot bypass allowlist via query |
| `PlatformAuditRepositoryTest` | Read path applies filter for SUPPORT staff |

---

## Out of scope

- 7-year retention purge job (OQ-9d).
- PII minimization audit of metadata payloads (policy in K4 guidance §PR checklist).