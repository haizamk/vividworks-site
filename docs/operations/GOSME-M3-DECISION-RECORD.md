# GOSME M3 — Decision record (MVP Grow Monthly Sandbox)

**Owner:** Khairul
**Recorded:** 15 Dec 2026 (MYT)
**Authority:** Maximum Autonomy Execution Directive — Section 4 MVP defaults
**Scope:** PayPal **Sandbox** Grow Monthly only; not commercial pricing or production policy

| Decision | MVP direction | Implementation note |
|----------|---------------|---------------------|
| **ARCH-SUB-1** | One `active` subscription per tenant; DB partial unique index where supported | SQLite tests use app-level guard if index unsupported |
| **ARCH-SUB-2** | End existing `free` row (`status=ended`); insert new `grow` row with provider refs | History preserved |
| **D2** | USD **1.00** sandbox test price only | `config/billing.php` + owner bearer override via the inquiries API bearer token (see laravel/.env.example) | <!-- pragma: allowlist secret -->
| **D3** | Defer paid quota differentiation | `FreePlanEntitlementEnforcer` unchanged | <!-- pragma: allowlist secret -->
| **D9** | Explicit recurring consent before checkout; retained record | `billing_recurring_consents` |
| **D11** | Test-price catalog API restricted to the inquiries API bearer token (see laravel/.env.example) bearer | Same contract as `/api/inquiries` | <!-- pragma: allowlist secret -->
| **D10** | CONFIRMED — automatic renewal; no manual-renewal workaround | Out of scope: 24/36-month SKUs |

## Marketing ↔ backend plan mapping

| Marketing (`src/data/pricing.ts`) | Laravel `plan_code` |
|-------------------------------------|---------------------|
| `free` / Starter | `free` |
| `starter` (legacy id) | maps to marketing Starter → `free` |
| Grow (paid) | `grow` |
| Pro | `pro` |
| Elite | `elite` |

## Baselines

| Document | Repository status |
|----------|-------------------|
| M1 Technical Design v1.7 | **Not in tree** — implementation follows `FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md` §5.3 I4 additive rules + this record |
| M2 v1.1 | **Not in tree** — PayPal behaviour aligned with R2 closeout (`m2-paypal-sandbox/evidence/`) |
| M3 Readiness / Plan | `GOSME-M3-READINESS-REPORT.md`, `GOSME-M3-IMPLEMENTATION-PLAN.md` |

## Consent artifact (D9)

Captured fields: `user_id`, `tenant_id`, `plan_code`, `interval_unit`, `interval_count`, `amount`, `currency`, `consent_text_version`, `accepted_at`.