# GOSME Billing & Payment — M3 Readiness Report

**Owner:** Khairul
**Repository:** `khairul-haizam/vividworks-site`
**Authorization:** M3 Readiness & Implementation Planning **ONLY** (15 Dec 2026)
**Baselines (referenced):** M1 Technical Design v1.7, M2 v1.1, **R2 CLOSED**
**Proposed implementation target (not yet authorized):** Grow Monthly — PayPal Sandbox end-to-end

---

## 1. Executive summary
 <!-- pragma: allowlist secret -->
The Laravel API already implements **I2 identity**, **free-plan entitlements (ENT-FREE-1)**, and **Option C** subscription resolution for design generation. There is **no** commercial billing, PayPal integration, checkout, webhook route, or operator price catalog in application code. <!-- pragma: allowlist secret --> <!-- pragma: allowlist secret -->

M2 R2 closed with **sandbox evidence** (OAuth, plans, subscription ACTIVE paths, order capture, webhook signature verify) under **untracked** `docs/operations/m2-paypal-sandbox/`. M3 can build on that evidence but must not change free-plan behaviour or accepted M1/M2 baseline documents until implementation is separately authorized.

**Readiness verdict:** **READY TO PLAN** — architecture hooks exist; **NOT READY TO IMPLEMENT** until owner decisions (§7) and a separate **implementation authorization** gate (§9).

---

## 2. Current repository state

### 2.1 Tracked on `main` (billing-relevant)

| Area | State |
|------|--------|
| `subscriptions` table | UUID row per tenant; `plan_code`, `status`, `starts_at`, `ends_at` only |
| Onboarding | `POST /api/onboarding` creates tenant + owner membership + **one** `plan_code=free`, `status=active` row |
| Tenant profile | `GET /api/tenant` returns `plan_code` from latest `active` subscription by `starts_at` (not identical to sole-active resolver rule) |
| Entitlements | `TenantSubscriptionEntitlementResolver` — **exactly one** `active` row; `package` must match `plan_code`; `free`/`grow` → templates; `pro`/`elite` rejected for template policy |
| Free quotas | `FreePlanEntitlementEnforcer` — only when `plan_code === config('free-plan-entitlements.plan_code')` (OD-3) |
| Design generation | `POST /api/ai/design-generations` uses resolver + free enforcer |
| Operator bearer | the inquiries API bearer token (see laravel/.env.example) for inquiries only — **not** billing RBAC |
| SPA billing UI | `src/stitch/studio/BillingPage.tsx` — demo modal “pembayaran tidak tersedia” |
| Marketing pricing | `src/data/pricing.ts` — Starter RM0; Grow/Pro/Elite **TBA**; IDs (`starter`, `professional`, …) ≠ Laravel `plan_code` |

### 2.2 Not on `main` (M2 artefact)

| Path | Notes |
|------|--------|
| `docs/operations/m2-paypal-sandbox/` | **Untracked** — harness, R2 evidence, closeout (`M2-R2-CLOSEOUT-2026-12-15.md`) |
| `docs/operations/GOSME-BILLING-PAYMENT-PHASE-1B-M2-PAYPAL-CAPABILITY-VERIFICATION-REPORT.md` | Linked from M2 README; **file absent** from tree |
| M1 Technical Design v1.7 document | **Referenced** in R2 closeout; **not present** in repository search |

### 2.3 Explicitly absent in Laravel

- PayPal SDK / REST client / env keys in `laravel/.env.example`
- Routes: checkout, billing, `/api/webhooks/paypal/*`
- Models/migrations: payment providers, checkout sessions, price snapshots, webhook event log
- PHPUnit: PayPal or paid-upgrade flows
- Multi-provider **adapter** interfaces (owner invariant — to be introduced in M3 design, not invented here)

---

## 3. M3 scope and dependencies

### 3.1 In-scope for proposed target (planning)

End-to-end **sandbox** path for **Grow Monthly** only:

1. Operator-managed **test** price (source TBD — **D2**, **D11**)
2. Customer initiates checkout (API + SPA)
3. Server creates PayPal **subscription** (plan/billing cycle from catalog snapshot)
4. Customer approves in PayPal Sandbox
5. PayPal **webhook** received on stable HTTPS staging URL
6. Signature verified via PayPal API (`verify-webhook-signature`)
7. **Idempotent** event processing
8. Subscription row updated; **`grow` + `active`** only after server verification (not on redirect alone)
9. Entitlement: `FreePlanEntitlementEnforcer` **unchanged**; paid `grow` bypasses free quotas
10. PHPUnit covers happy path + idempotency + signature failure

### 3.2 Out of scope (unless later authorized)

- Production Live PayPal credentials
- `pro` / `elite` checkout, biennial/triennial (**D10 CONFIRMED** — do not reopen; M2 marks Subscriptions v1 gaps **BLOCKED**)
- Paid quota enforcement beyond “not free” (**D3**)
- Recurring consent UX artifact (**D9**)
- Full multi-provider beyond PayPal adapter seam + stubs
- DB writes to staging/production hosts from agent automation (implementation phase policy)
- Modifying **accepted** M1 v1.7 / M2 v1.1 baseline markdown files

### 3.3 Dependencies

| Dependency | Status |
|------------|--------|
| M2 R2 sandbox credentials & webhook ID | **CLOSED**; secrets in Cursor env; webhook ID matches API |
| R2 evidence plan IDs | Monthly sandbox plan example in `M2-T-SBX-PLAN-grow-pro-monthly.json` (`P-0U81…` in archive) |
| Staging API | `https://api-staging.vividworks.my` — health monitored in repo |
| Stable webhook URL | **Not wired** — placeholder on PayPal object until M3 route exists (`M2-R2-WEBHOOK-STABLE-URL-GUIDANCE.md`) |
| M1 v1.7 in repo | **Missing** — implementation must re-import or attach baseline before coding |
| Owner decisions §7 | **Open** |

---

## 4. M1 v1.7 → Laravel mapping (from repo + owner invariants)

> **Caveat:** Full M1 v1.7 text is **not** in this repository. The mapping below uses `FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md` (I4 additive rules), I2 implementation, Option C resolver, owner authorization §3–§4, and M2 R2 closeout. Where M1 adds tables/columns not listed here, **stop and align to checked-in M1** before implementation.

| M1 / owner concept | Current Laravel anchor | M3 gap |
|--------------------|------------------------|--------|
| Canonical `plan_code`: free, grow, pro, elite | `subscriptions.plan_code`, `DesignGenerationService` packages | Paid activation API |
| Tenant + membership identity | `Tenant`, `TenantMembership`, `PersonalTenantResolver` | No change planned |
| Free entitlement on onboarding | `OnboardingController::ensureFreeActiveSubscription` | Must remain; upgrade path separate |
| **Server-verified activation** | Only free row created synchronously today | Webhook-driven transition to `grow` |
| **Option C** existing-subscriber pricing | `TenantSubscriptionEntitlementResolver` (one active; package match) | Checkout must target **current** active row policy (**ARCH-SUB-2**) |
| **Immutable checkout price snapshots** | Not implemented | New store + checkout create reads snapshot |
| **Multi-provider adapter** | Not implemented | `PaymentProviderInterface` + `PayPalSandboxProvider` (names TBD in plan) |
| **D10 automatic renewal** | Documented BLOCKED for 24/36m on PayPal v1 | Monthly E2E only; no manual-renewal fallback |
| I4 additive migrations | Architecture §5.3 | Extend `subscriptions`; add billing tables without breaking I2 |

---

## 5. Proposed application components (no implementation yet)

### 5.1 HTTP surface (candidates)

| Method / path | Purpose |
|---------------|---------|
| `POST /api/billing/checkout/grow-monthly` | Auth + verified; create checkout session + PayPal subscription create; return `approve_url` |
| `GET /api/billing/checkout/{sessionId}` | Poll session status (optional) |
| `POST /api/webhooks/paypal/sandbox` | No Sanctum; verify signature; idempotent dispatch |
| Operator (TBD route prefix) | CRUD **test** price for Grow monthly — **blocked on D11** |

Webhook pattern: mirror **design callback** separation (`AuthenticateDesignCallback` is token-based); PayPal uses **signature verification**, not shared bearer token.

### 5.2 Domain / support classes (candidates)

| Component | Responsibility |
|-----------|----------------|
| `BillingCheckoutService` | Create session, snapshot price, call provider |
| `PayPalSubscriptionGateway` (adapter) | OAuth, `POST /v1/billing/subscriptions`, plan ID resolution |
| `PayPalWebhookVerifier` | Headers + body → `verify-webhook-signature` |
| `PayPalWebhookProcessor` | Map event types → commands; idempotency key = transmission id or event id |
| `SubscriptionActivationService` | Transaction: update subscription row(s) per **ARCH-SUB-2**; set `plan_code=grow`, `status=active` only when event proves ACTIVE/payment |
| `BillingPriceCatalog` / repository | Read operator-defined test price — **blocked on D2** |

### 5.3 Models / persistence (candidates — names subject to M1)

| Artifact | Purpose |
|----------|---------|
| Migration: extend `subscriptions` | `provider`, `provider_subscription_id`, `provider_plan_id`, optional `canceled_at` |
| `billing_checkout_sessions` | Tenant, plan_code, status, snapshot FK, approve URL ref, expires_at |
| `billing_price_snapshots` | Immutable amount, currency, interval, catalog version, `created_at` |
| `billing_webhook_events` | `event_id` unique, payload hash, processed_at, result |
| Optional `billing_catalog_prices` | Operator-managed list — **D2** |

**DB constraint (ties to ARCH-SUB-1):** partial unique index one `status=active` per `tenant_id` — **not** in DB today; resolver enforces in PHP only.

### 5.4 Config / secrets (names only)

| Variable | Use |
|----------|-----|
| `PAYPAL_SANDBOX_CLIENT_ID` | Already used in M2 harness |
| `PAYPAL_SANDBOX_CLIENT_SECRET` | Same |
| `PAYPAL_SANDBOX_WEBHOOK_ID` | Signature verify |
| `PAYPAL_SANDBOX_API_BASE` | Optional override |
| Future | `BILLING_DEFAULT_PROVIDER=paypal_sandbox` |

Do **not** add Live keys in M3 sandbox slice.

### 5.5 Frontend (studio)

| File | Change class (future) |
|------|------------------------|
| `BillingPage.tsx` | Call checkout API for Grow; redirect to `approve_url`; remove demo-only modal for that path |
| `src/data/pricing.ts` | Align display with **D2** catalog (marketing vs API) |

---

## 6. Test strategy (planning)

### 6.1 PHPUnit layers

| Layer | Approach |
|-------|----------|
| Unit | Webhook verifier with fixture headers/body; idempotency repository |
| Feature | `POST checkout` → mocked PayPal HTTP (`Http::fake`) returns `APPROVAL_PENDING` + approve link |
| Feature | `POST webhook` with recorded sandbox payload → subscription becomes `grow`/`active`; second POST same event → no double activation |
| Feature | Free plan unchanged — `FreePlanEntitlementEnforcer` still blocks 2nd gen on **free** tenant; **grow** tenant not subject (`FreePlanDesignGenerationQuotaTest` pattern) |
| Feature | Option C — cannot generate with `package=free` when active is `grow` |
| Regression | `I2OnboardingTest`, `TenantProfileTest`, existing template tests |

### 6.2 What tests cannot replace

- Real PayPal Sandbox buyer approval (manual or scripted browser)
- Staging webhook delivery after PATCH URL — **smoke checklist** post-deploy (owner-run), not agent default

### 6.3 Fixtures

- Redacted copies from `m2-paypal-sandbox/evidence/` for webhook POST bodies (no secrets in git)
- M2 harness remains **ops** tool; Laravel tests use **fakes**, not live API (`authorization boundary`)

---

## 7. Staging requirements

| Requirement | Detail |
|-------------|--------|
| Host | `https://api-staging.vividworks.my` (canonical in infra docs) |
| Deploy | Normal Coolify/staging pipeline — **not** part of this readiness turn |
| Env | Sandbox PayPal secrets on staging container only |
| Webhook | `PATCH` existing sandbox webhook URL to `https://api-staging.vividworks.my/api/webhooks/paypal/sandbox` (path per implementation plan) |
| DB | Staging Postgres (Central PG) — migrations applied in implementation phase |
| CORS | Ensure studio staging origin if checkout return URLs are browser-based |
| Out of scope | vm100 production API, production DB |

---

## 8. Pending owner decisions (do not invent)

| ID | Topic | Repo evidence | Planning impact |
|----|--------|---------------|-----------------|
| **D2** | Price catalog (amounts, currency, intervals, marketing alignment) | Grow+ **TBA** in `pricing.ts`; no Laravel catalog | Checkout snapshot source; PayPal plan amount; operator seed data |
| **D3** | Paid quotas (grow vs pro vs elite) | **OD-3** covers **free** only (`GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md`) — **not** D3 | Post-payment enforcement scope for Grow Monthly MVP |
| **D9** | Recurring consent UX + consent artifact | Not found | Subscription create `application_context`, legal copy, stored consent record |
| **D11** | Operator billing RBAC | Only the inquiries API bearer token (see laravel/.env.example) on inquiries | Who can set “test price”; audit trail |
| **ARCH-SUB-1** | One active subscription per tenant | Resolver requires one active; **no** DB unique index; `TenantProfileController` uses “latest active” not “sole” | DB constraint vs app-only; conflict if two actives exist |
| **ARCH-SUB-2** | Free → paid row strategy | Onboarding always creates **free** row; no upgrade path | **Must choose:** (a) mutate same row, (b) end free + insert grow, (c) single row with history table — affects Option C and audits |

**D10 (automatic renewal):** **CONFIRMED** — not reopened. M3 monthly sandbox E2E does not resolve 24/36-month product.

**Collision note:** Trek **D2/D3** in `GOSME-TREK-D-EXECUTION-2026-12-14.md` means **W2 async / redundancy**, not billing **D2/D3** above. Use billing decision IDs only as defined in this M3 authorization.

---

## 9. Risks and blockers

| Risk | Severity | Mitigation |
|------|----------|------------|
| M1 v1.7 / M2 v1.1 not in git | **High** | Add or link canonical docs before implementation; do not guess schema |
| ARCH-SUB-1/2 undecided | **High** | Owner decision record before migrations |
| Two semantics for “active plan” (profile vs resolver) | **Medium** | Align `TenantProfileController` with sole-active invariant when billing ships |
| Marketing `starter` vs Laravel `grow` | **Medium** | Explicit mapping table in D2 |
| Webhook URL placeholder | **Medium** | PATCH after staging route live |
| PayPal plan ID vs dynamic catalog | **Medium** | M2 used fixed sandbox plans; D2 may require catalog sync job |
| PII in untracked R2 JSON | **Low** for prod; **Medium** for git | Scrub before commit; keep evidence local or redacted |
| Trek D4 deferred (“billing excluded”) | **Info** | This M3 work is **new** owner authorization — supersede Trek D4 deferral only when implementation authorized |

---

## 10. Implementation authorization gate

**This report and `GOSME-M3-IMPLEMENTATION-PLAN.md` do not authorize:**

- Application code changes
- Migrations or database writes
- PayPal API calls from CI or agents
- Staging/production deploy
- Git commits or pushes (unless owner issues a separate doc/commit authorization)

**Next gate:** Owner issues **M3 Implementation Authorization** (narrow scope: e.g. “Grow Monthly sandbox slice only”) after reviewing:

1. This readiness report
2. `GOSME-M3-IMPLEMENTATION-PLAN.md`
3. Resolutions or explicit “decide in implementation” notes for §7
4. M1 v1.7 available in repository

**Stop condition met:** deliverables complete; **await owner review before code.**

---

## 11. Related files (quick index)

| Path |
|------|
| `laravel/database/migrations/2026_12_01_100200_create_subscriptions_table.php` |
| `laravel/app/Support/Entitlements/FreePlanEntitlementEnforcer.php` |
| `laravel/app/Support/TemplateLab/TenantSubscriptionEntitlementResolver.php` |
| `laravel/app/Http/Controllers/Api/OnboardingController.php` |
| `laravel/routes/api.php` |
| `docs/foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md` §5.3 |
| `docs/operations/m2-paypal-sandbox/evidence/r2-20261215T103700Z/M2-R2-CLOSEOUT-2026-12-15.md` |
| `docs/governance/GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md` |