# GOSME ACC — K3 consumer migration engineering checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Scope** | Repository engineering prep for **K-Gate 2** — **no** legacy retirement or token removal in this checklist alone |
| **Source** | `GOSME-PHASE-K-API-COMPATIBILITY-LEGACY-CONSUMER-IMPACT-v1.0.md` §5–§7 |

---

## Per-consumer cutover (repeat for each R-row owner confirms)

| Step | Action | Owner sign-off |
|------|--------|----------------|
| 1 | Identify consumer (host, script, cron, SPA, integration) and **L1** and/or **L2** usage | ☐ |
| 2 | Assign platform staff user + role with required permissions (`inquiries.view`, `inquiries.export`, `billing.catalog.sandbox.write`, etc.) | ☐ |
| 3 | Switch auth from `LEGACY_BEARER_TOKEN` to Sanctum bearer (`platform-staff:…` token name) | ☐ |
| 4 | Update **URL** to `/api/platform/staff/…` (not bare `/api/inquiries` or sandbox path without platform prefix) | ☐ |
| 5 | Update response parsers: platform wraps payloads in `{ data, meta? }` where legacy was flat | ☐ |
| 6 | Pagination: legacy L1 limit 100 vs platform paginated `meta` — adjust client | ☐ |
| 7 | Run parallel verification (legacy + platform) on **approved** environment; record counts/hash | ☐ |
| 8 | Document cutover date in ops runbook | ☐ |

---

## Coexistence (until K-Gate 3)

- Keep legacy L1/L2 routes and `LEGACY_BEARER_TOKEN` enabled.
- Do **not** remove Express or Laravel legacy handlers without **K-Gate 3** authorization.
- `PLATFORM_STAFF_API_ENABLED=false` yields platform **503**; legacy paths remain fallback.

---

## Parity gaps (documented — not defects)

| ID | Topic |
|----|--------|
| **G-K3-1** | Legacy token = all-or-nothing; platform = RBAC |
| **G-K3-2** | L2 legacy: any bearer; platform: billing roles only |
| **G-K3-3** | Response envelope differences |

---

## Automated parity (repo — not consumer cutover)

| Path | Script / test |
|------|----------------|
| L1 inquiry ids | `LegacyPlatformInquiryParityTest`, `scripts/gosme-inquiry-parity-local.sh` |
| L2 sandbox catalog fields | `LegacyPlatformBillingSandboxParityTest`, `scripts/gosme-k3-parity-local.sh` |

Envelope gap **G-K3-3** remains: clients must map legacy flat JSON → platform `{ data }`.

---

## References

- `GOSME-PHASE-K-K-GATE-2-CONTROLLED-MIGRATION-SUBSET-v1.0.md` (waves + subset A)
- `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`
- `GOSME-PHASE-K-INTERNAL-LARAVEL-LEGACY-CONSUMER-VERIFICATION-v1.0.md`
- `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §5–§7