# GOSME M3 — Grow Monthly PayPal Sandbox runbook

**Scope:** Staging / operator — not production Live PayPal.

## Prerequisites

| Secret / config | Purpose |
|-----------------|--------|
| `PAYPAL_SANDBOX_CLIENT_ID` / `PAYPAL_SANDBOX_CLIENT_SECRET` | OAuth |
| `PAYPAL_SANDBOX_PLAN_GROW_MONTHLY_ID` | M2-verified monthly Grow plan |
| `PAYPAL_SANDBOX_WEBHOOK_ID` | Signature verification |
| `BILLING_PAYPAL_RETURN_URL` / `BILLING_PAYPAL_CANCEL_URL` | SPA return/cancel (no entitlement claim) | <!-- pragma: allowlist secret -->
| the inquiries API bearer token (see laravel/.env.example) | Optional DB catalog upsert (`PUT /api/billing/sandbox-catalog/grow-monthly`) | <!-- pragma: allowlist secret --> <!-- pragma: allowlist secret -->

Default sandbox test price: **USD 1.00** (D2).

## API surface

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/billing/grow-monthly/consent` | Sanctum + verified |
| POST | `/api/billing/grow-monthly/checkout` | Sanctum + verified; body `{ "recurring_consent": true }` |
| POST | `/api/webhooks/paypal/sandbox` | PayPal signature (no Sanctum) |
| PUT | `/api/billing/sandbox-catalog/grow-monthly` | `Authorization: Bearer «inquiries-bearer»` |

## Staging webhook URL (stable HTTPS)

After API deploy to `https://api-staging.vividworks.my`:

1. `PATCH /v1/notifications/webhooks/{id}` with URL
   `https://api-staging.vividworks.my/api/webhooks/paypal/sandbox`
2. Confirm `GET /v1/notifications/webhooks` lists the same `id` as `PAYPAL_SANDBOX_WEBHOOK_ID`.
3. See `docs/operations/m2-paypal-sandbox/evidence/r2-20261215T103700Z/M2-R2-WEBHOOK-STABLE-URL-GUIDANCE.md`.

## Happy-path smoke

1. Verified user completes onboarding (`plan_code=free`).
2. Studio → **Langganan dan bil** → Grow sandbox upgrade → consent → PayPal approve.
3. Wait for `BILLING.SUBSCRIPTION.ACTIVATED` webhook.
4. `GET /api/tenant` → `plan_code=grow` (not updated on redirect alone).
5. Resend same webhook event → idempotent; still one active `grow` row.

## Rollback

- Revert deploy; migrations are additive/reversible via `2026_12_15_160000_create_billing_m3_tables.php` `down()`.
- Do **not** run production DB migrations or Live PayPal without owner gate.

## Blocked (not M3)

- Biennial / triennial PayPal subscriptions (M2 BLOCKED).
- Commercial pricing / Live PayPal.
- Paid quota differentiation (D3 deferred).