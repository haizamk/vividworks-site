# GOSME ACC — K4 SUPPORT audit allowlist guidance

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Scope** | Engineering guidance for `PlatformAuditFilter` (OQ-3) — **no** retention purge job |

---

## Rule

SUPPORT role may list audit events only for actions in `PlatformAuditFilter::supportAllowlist()`. New `platform_audit_events.action` values exposed to SUPPORT **must** be added to the allowlist **and** covered by unit tests.

**Code:** `laravel/app/Support/Platform/PlatformAuditFilter.php`  
**Tests:** `laravel/tests/Unit/Platform/PlatformAuditFilterTest.php`, `PlatformAuditSupportAllowlistCompletenessTest.php`, `PlatformAuditEventsApiTest.php`, `PlatformAuditRepositoryTest.php`

**Inventory:** `GOSME-PHASE-K-K4-AUDIT-ACTION-INVENTORY-v1.0.md`

---

## PR checklist (platform / audit changes)

When a PR adds or exposes a new audit action to SUPPORT-visible APIs:

1. Confirm action is safe for read-only support staff (no staff mutations, no full audit, no billing write metadata).
2. Add action string to `supportAllowlist()` if SUPPORT should see it; otherwise ensure SUPPORT routes cannot filter on it.
3. Extend `PlatformAuditFilterTest` and API tests that assert forbidden actions stay hidden.
4. Do **not** store unnecessary PII in audit metadata beyond owner policy (OQ-9b/c).

---

## Out of scope (separate authorization)

- Automated audit purge after 7 years (OQ-9d).
- DB-level append-only enforcement for raw SQL (documented GAP in workstreams §6.1).