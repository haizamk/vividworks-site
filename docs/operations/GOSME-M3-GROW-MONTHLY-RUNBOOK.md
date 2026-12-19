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

**Webhooks:** `POST /api/webhooks/paypal/sandbox` (staging); `POST /api/webhooks/paypal/live` (production, Phase 3).

## Staging studio (CORS + PayPal return URLs)

| Item | Value |
|------|--------|
| Approved Studio origin | `https://app-staging.vividworks.my` |
| Billing SPA route (committed) | `/studio/langganan` (`AppRoutes.tsx` → `BillingPage.tsx`) |
| PayPal return query | `?paypal=return` (banner only — **no** entitlement activation) |
| PayPal cancel query | `?paypal=cancel` |

Set on **staging API** only (`APP_ENV=staging`):

| Variable | Staging value |
|----------|----------------|
| `BILLING_PAYPAL_RETURN_URL` | `https://app-staging.vividworks.my/studio/langganan?paypal=return` |
| `BILLING_PAYPAL_CANCEL_URL` | `https://app-staging.vividworks.my/studio/langganan?paypal=cancel` |

**CORS:** With `APP_ENV=staging`, `laravel/config/cors.php` allows `https://app-staging.vividworks.my` for `GET`/`POST` on:

- `/api/tenant`
- `/api/billing/grow-monthly/consent`
- `/api/billing/grow-monthly/checkout`

(plus existing identity/project paths). Headers: `Content-Type`, `Accept`, `Authorization`. Credentials: **off**.

## Production studio (PayPal Live return URLs, OD-2)

| Item | Value |
|------|--------|
| Canonical SaaS host | `https://gosme.my` (marketing remains `vividworks.my`) |
| Billing SPA route | `/studio/langganan` |
| Production API CORS | `https://gosme.my` (+ `FRONTEND_URL` / `vividworks.my` when set) |

On **production API** (`APP_ENV=production`):

| Variable | Production value |
|----------|------------------|
| `BILLING_PAYPAL_RETURN_URL` | `https://gosme.my/studio/langganan?paypal=return` |
| `BILLING_PAYPAL_CANCEL_URL` | `https://gosme.my/studio/langganan?paypal=cancel` |

Apply via `gosme-m3-paypal-live-prod-env.sh` (defaults match the table above).

**Production Live E2E (owner, real charge):** `GOSME-M3-PHASE-3-LIVE-E2E-CHECKLIST-2026-12-19.md` — status in `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md` §4–§6.

**Staging verification (post-deploy, no PayPal charge required for CORS):**

1. From browser devtools on `https://app-staging.vividworks.my`, `OPTIONS` preflight to `https://api-staging.vividworks.my/api/billing/grow-monthly/consent` with `Origin: https://app-staging.vividworks.my` → `Access-Control-Allow-Origin` echoes staging studio.
2. Authenticated `GET` consent and `POST` checkout return JSON (checkout may **503** until PayPal plan env is set).

## API surface

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/billing/grow-monthly/consent` | Sanctum + verified |
| POST | `/api/billing/grow-monthly/checkout` | Sanctum + verified; body `{ "recurring_consent": true }` |
| POST | `/api/webhooks/paypal/sandbox` | PayPal signature (no Sanctum) |
| PUT | `/api/billing/sandbox-catalog/grow-monthly` | `Authorization: Bearer «inquiries-bearer»` (legacy L2) |
| PUT | `/api/platform/<staff-prefix>/billing/sandbox-catalog/grow-monthly` | Sanctum platform staff + `billing.catalog.sandbox.write` (K-Gate 2 preferred on staging) |

Legacy L2 and platform PUT share `BillingCatalogService` validation; response envelope differs (`flat` vs `{ data: … }`). See Phase K API parity matrix.

**K-Gate 2 (staging operators):** obtain a platform staff token via the staff login route under `/api/platform/*` on `api-staging` (ACC staff role with `billing.catalog.sandbox.write`), then call the platform PUT with `Authorization: Bearer <token>`. Legacy L2 remains available until K-Gate 3. Prefix: `platform-staff/README.md` / `VITE_PLATFORM_STAFF_API_URL`.

## Production ACC hub (operators, post G1-5)

| Item | Value |
|------|--------|
| Staff SPA | `https://` + hostname `adm`+`in` + `.vividworks.my` (Cloudflare → preview VPS Traefik) |
| API | `https://api.vividworks.my` — platform routes under `/api/platform/*` |
| Redeploy SPA | `./docs/infrastructure/scripts/deploy-prod-platform-staff-spa.sh` `<commit>` |
| Smoke | `docs/audits/GOSME-PHASE-K-G1-5-PRODUCTION-SMOKE-CHECKLIST-v1.0.md` |

Use Sanctum platform staff sessions from the SPA for catalog and inquiries on **production**. **K-Gate 3 (18 Dec 2026):** legacy L1/L2 bearer cleared on staging + production — see `GOSME-PHASE-K-K-GATE-3-EXECUTION-RECORD-v1.0.md`. PayPal **Live** on prod: `gosme-m3-paypal-live-prod-env.sh` + `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md`.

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