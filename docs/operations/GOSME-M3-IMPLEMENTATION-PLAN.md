# GOSME Billing & Payment — M3 Implementation Plan

**Owner:** Khairul
**Repository:** `khairul-haizam/vividworks-site`
**Status:** **PLANNING ONLY** — not authorized for execution
**Baselines:** M1 Technical Design v1.7, M2 v1.1, R2 CLOSED
**Target (proposed):** Grow Monthly — PayPal Sandbox end-to-end

---

## 1. Purpose

Ordered sequence to implement the proposed target **after** owner review of `GOSME-M3-READINESS-REPORT.md` and issuance of a separate **M3 Implementation Authorization**. Each phase lists deliverables, files, and exit criteria.

**Hard rules during implementation (when authorized):**

- Do not modify accepted M1 v1.7 or M2 v1.1 baseline documents.
- Do not change `FreePlanEntitlementEnforcer` behaviour or OD-3 config semantics.
- Do not activate paid entitlements on redirect alone — **webhook + verify** first.
- Preserve multi-provider seam (PayPal is first adapter only).
- **D10** remains CONFIRMED — no manual-renewal fallback; 24/36-month product out of this slice.

---

## 2. Preconditions (before Phase 0 code)

| # | Precondition | Owner action |
|---|--------------|--------------|
| P0 | **M3 Implementation Authorization** issued (written scope = Grow Monthly sandbox only) | Khairul |
| P1 | **M1 v1.7** on `main` or attached to PR | Import missing baseline |
| P2 | **ARCH-SUB-1** decision recorded | One active per tenant: DB index yes/no |
| P3 | **ARCH-SUB-2** decision recorded | Free→paid row strategy |
| P4 | **D2** minimum for sandbox test | e.g. Grow Monthly USD/RM test amount + currency |
| P5 | **D11** minimum for sandbox test | Who may set test price (even if single the inquiries API bearer token (see laravel/.env.example) scope initially) <!-- pragma: allowlist secret --> |
| P6 | **D9** deferred or minimal | Record “MVP: PayPal subscribe UX only; consent artifact Phase M3.1” if deferred |
| P7 | **D3** deferred for MVP | Record “Grow: no new paid quota enforcement beyond leaving free enforcer” if deferred |
| P8 | R2 harness/evidence handling | Commit scrubbed ops harness OR keep ops-only; no sandbox PII in git |

**D10:** no precondition — **do not reopen**.

---

## 3. Implementation sequence overview

```mermaid
flowchart TD
  P0[Phase 0: Decisions + M1 on repo]
  P1[Phase 1: Schema + domain]
  P2[Phase 2: PayPal adapter]
  P3[Phase 3: Checkout API]
  P4[Phase 4: Webhook + activation]
  P5[Phase 5: SPA + staging smoke]
  P6[Phase 6: Tests + docs]
  G[M3 Implementation Authorization]
  G --> P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6
```

---

## Phase 0 — Decision pack & repository hygiene

**Goal:** Remove ambiguity that would force schema rewrites.

| Step | Work | Outputs |
|------|------|---------|
| 0.1 | Publish `GOSME-M3-DECISION-RECORD.md` (or owner doc) resolving ARCH-SUB-1, ARCH-SUB-2, D2/D9/D11/D3 scope for MVP | Signed decision lines |
| 0.2 | Add M1 v1.7 to `docs/` (if not already) | Single canonical path referenced by PRs |
| 0.3 | Align `TenantProfileController` plan selection with ARCH-SUB-1 (if decision = sole active) | Small controller fix |
| 0.4 | Document marketing `plan id` → Laravel `plan_code` map in D2 appendix | Table in decision doc |

**Exit:** P1–P7 satisfied; no billing migrations yet.

---

## Phase 1 — Database & domain model

**Goal:** Additive schema only (I4 rule); no change to free onboarding insert.

| Step | Migration / model | Notes |
|------|-------------------|--------|
| 1.1 | Extend `subscriptions` | Provider fields per M1 + ARCH-SUB-2 |
| 1.2 | Create `billing_price_snapshots` | Immutable amount, currency, `plan_code`, `interval_unit`, `interval_count`, `catalog_version` |
| 1.3 | Create `billing_checkout_sessions` | `tenant_id`, `plan_code`, `status` enum, `snapshot_id`, `provider`, metadata JSON |
| 1.4 | Create `billing_webhook_events` | Unique `provider_event_id`; `processing_status`; prevent double activation |
| 1.5 | Optional `billing_catalog_prices` | If D2 requires DB-backed catalog (else config-driven test price) |
| 1.6 | Partial unique index (if ARCH-SUB-1 = yes) | `(tenant_id) WHERE status = 'active'` |

**Files (expected):**

- `laravel/database/migrations/2026_*_*_billing_*.php`
- `laravel/app/Models/BillingCheckoutSession.php` (and related)
- Update `laravel/app/Models/Subscription.php` fillable/casts only

**Exit:** `./vendor/bin/phpunit` green with **no** new feature tests yet; migrations reversible.

---

## Phase 2 — Payment provider adapter (PayPal sandbox)

**Goal:** Multi-provider shape; one implementation.

| Step | Component | Details |
|------|-----------|---------|
| 2.1 | `App\Contracts\Billing\PaymentProviderInterface` | `createSubscriptionCheckout(...)`, `verifyWebhook(...)`, optional `getSubscription(...)` |
| 2.2 | `App\Services\Billing\PayPal\PayPalHttpClient` | Token cache; base URL from env; **no** logging secrets |
| 2.3 | `PayPalSandboxProvider` | Map Grow Monthly → PayPal `plan_id` (from catalog or env `PAYPAL_SANDBOX_PLAN_GROW_MONTHLY`) |
| 2.4 | Config | `config/billing.php` — providers, default sandbox, return/cancel URL templates |

**M2 reuse:** Logic references from `docs/operations/m2-paypal-sandbox/lib-m2-sandbox.mjs` (OAuth paths, endpoints) — reimplemented in PHP, not Node in production path.

**Exit:** Unit tests with `Http::fake` for token + subscription create.

---

## Phase 3 — Checkout API (server creates subscription)

**Goal:** Customer-initiated Grow Monthly checkout; **snapshot** at create time.

| Step | Endpoint / class | Behaviour |
|------|------------------|-----------|
| 3.1 | `BillingCheckoutController@storeGrowMonthly` | `auth:sanctum`, `verified`; resolve tenant via `PersonalTenantResolver` |
| 3.2 | `BillingCheckoutService::startGrowMonthly` | Load price from catalog (D2); **write snapshot**; create session row |
| 3.3 | Call `PayPalSandboxProvider::createSubscriptionCheckout` | Store `provider_subscription_id`, `approve_url` on session |
| 3.4 | Response JSON | `session_id`, `approve_url`, `status: approval_pending` — **no** `plan_code` change on tenant yet |
| 3.5 | Routes | `laravel/routes/api.php` — prefix `billing/` |

**Invariants:**

- Option C: reject checkout if entitlement resolver already has non-free active (policy TBD in ARCH-SUB-2).
- Free plan enforcer untouched.

**Exit:** Feature test — checkout returns 201 + fake approve URL; DB session + snapshot rows exist.

---

## Phase 4 — Webhook + server-verified activation

**Goal:** Complete steps 5–8 of proposed flow.

| Step | Component | Behaviour |
|------|-----------|-----------|
| 4.1 | `PayPalWebhookController` | `POST /api/webhooks/paypal/sandbox` — **no** Sanctum; throttle |
| 4.2 | `PayPalWebhookVerifier` | Call PayPal verify API with `PAYPAL_SANDBOX_WEBHOOK_ID` |
| 4.3 | `PayPalWebhookProcessor` | Handle min set: `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.PAYMENT.FAILED` (log only for failures in MVP) |
| 4.4 | Idempotency | Insert `billing_webhook_events` first; skip if processed |
| 4.5 | `SubscriptionActivationService` | Apply **ARCH-SUB-2** strategy; set `plan_code=grow`, `status=active` only after verified ACTIVE event links to checkout session / provider id |
| 4.6 | Staging ops | PATCH webhook URL on PayPal; document in runbook (owner/deploy) |

**Pattern reference:** `AuthenticateDesignCallback` — separate middleware stack; PayPal uses verifier not shared token.

**Exit:** Feature tests with fixture payload from redacted R2 evidence; double-delivery test passes once.

---

## Phase 5 — Studio SPA & staging smoke

**Goal:** Steps 2–4 visible to tester; step 10 partially manual.

| Step | File | Behaviour |
|------|------|-----------|
| 5.1 | `BillingPage.tsx` | Grow CTA → `POST` checkout API → `window.location` to `approve_url` |
| 5.2 | Return URL handling | Query param or studio route “payment pending” (no entitlement claim UI) |
| 5.3 | `GET /api/tenant` | Shows `grow` only after webhook processed |

**Staging smoke checklist (manual):**

1. Deploy API to `api-staging.vividworks.my`
2. PATCH PayPal sandbox webhook URL
3. Sandbox buyer approve subscription
4. Confirm `GET /api/tenant` → `grow`
5. Confirm design-gen with `package=grow` succeeds; free quota message absent
6. Optional: resend webhook — no duplicate activation

**Exit:** Record evidence in `docs/operations/evidence/M3-GROW-MONTHLY-STAGING-*.md` (post-implementation).

---

## Phase 6 — Test suite & operational docs

| Step | Work |
|------|------|
| 6.1 | `tests/Feature/Billing/GrowMonthlyCheckoutTest.php` |
| 6.2 | `tests/Feature/Billing/PayPalWebhookActivationTest.php` |
| 6.3 | Regression: `FreePlanDesignGenerationQuotaTest`, `I2OnboardingTest`, `ProjectTemplateTest` |
| 6.4 | `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` — env vars, webhook PATCH, rollback |
| 6.5 | Update **non-baseline** ops index if exists; do **not** edit M1/M2 accepted baselines |

**Exit:** `./vendor/bin/phpunit` in `laravel/` green; runbook reviewed.

---

## 4. File checklist (expected touch set)

### New (illustrative)

```
laravel/app/Contracts/Billing/PaymentProviderInterface.php
laravel/app/Services/Billing/BillingCheckoutService.php
laravel/app/Services/Billing/SubscriptionActivationService.php
laravel/app/Services/Billing/PayPal/PayPalSandboxProvider.php
laravel/app/Services/Billing/PayPal/PayPalWebhookVerifier.php
laravel/app/Services/Billing/PayPal/PayPalWebhookProcessor.php
laravel/app/Http/Controllers/Api/Billing/BillingCheckoutController.php
laravel/app/Http/Controllers/Api/Billing/PayPalWebhookController.php
laravel/config/billing.php
laravel/database/migrations/*billing*
laravel/tests/Feature/Billing/*
docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md
```

### Modify (illustrative)

```
laravel/routes/api.php
laravel/app/Models/Subscription.php
laravel/.env.example                    # names only
src/stitch/studio/BillingPage.tsx
```

### Must not modify (invariants)

```
laravel/app/Support/Entitlements/FreePlanEntitlementEnforcer.php   # behaviour
laravel/config/free-plan-entitlements.php                          # OD-3 values
docs/operations/m2-paypal-sandbox/evidence/* (baseline M2 reports if on main)
```

`OnboardingController` — only if ARCH-SUB-2 requires explicit hook; prefer **no** change to free insert path.

---

## 5. Proposed implementation authorization gate (template)

Owner copy when ready:

> **M3 Implementation Authorization** — Grow Monthly PayPal Sandbox slice only.
> Authorized: Phases **1–6** as in `GOSME-M3-IMPLEMENTATION-PLAN.md`.
> Decisions: ARCH-SUB-1 = ___; ARCH-SUB-2 = ___; D2 test price = ___; D9 = defer | ___; D11 = ___; D3 = defer | ___.
> Constraints: staging only; no production PayPal Live; no change to FreePlanEntitlementEnforcer; D10 not reopened.

Until this block is filled and communicated, **all implementation phases are forbidden**.

---

## 6. Suggested owner decisions (recommendations only — not approvals)

These are **engineering recommendations** for fastest sandbox E2E. Owner must still record formal decisions.

| ID | Recommendation | Rationale |
|----|----------------|-----------|
| ARCH-SUB-1 | **Yes** — partial unique index one `active` per `tenant_id` | Matches Option C resolver; prevents billing bugs |
| ARCH-SUB-2 | **End `free` row** (`status=ended`) + **insert new `grow` row** with provider fields | Preserves history; clear audit trail |
| D2 (MVP) | Single **operator config** row or env: Grow Monthly test **USD 1.00** (align M2 sandbox probes) | Unblocks without full catalog UI |
| D11 (MVP) | Reuse **the inquiries API bearer token (see laravel/.env.example)** scope for one `POST /api/operator/billing/test-price` | Matches existing inquiry operator pattern; refine later |
| D9 (MVP) | **Defer** stored consent artifact; show PayPal-hosted subscribe UX only | Document in decision record |
| D3 (MVP) | **Defer** paid quotas; Grow exempts free enforcer only | OD-3 unchanged |

---

## 7. Post-M3 (out of current authorization)

- Production Live PayPal + separate webhook object
- `pro` / `elite` SKUs
- D10-aligned multi-year commercial packaging workshop
- ENT-EDIT-1 / paid AI edit quotas
- Full billing operator UI & RBAC
- Commit M2 ops tree with redaction policy

---

## 8. Stop line

**Current authorization ends here.**

Deliverables complete:

- `GOSME-M3-READINESS-REPORT.md`
- `GOSME-M3-IMPLEMENTATION-PLAN.md` (this file)

**Await owner review.** No code, migrations, PayPal calls, deploys, commits, or pushes under the M3 Initial Authorization boundary.