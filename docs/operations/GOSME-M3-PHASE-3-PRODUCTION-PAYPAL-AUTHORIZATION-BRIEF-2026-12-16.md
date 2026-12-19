# GOSME M3 — Phase 3: Production PayPal Live (authorization brief)

**Status:** **PLANNING / GATE ONLY** — not authorized for execution until Khairul signs §10  
**Prepared:** 2026-12-16  
**Prerequisites:** Phase 2B staging **PASS** (`GOSME-M3-PHASE-2B-CLOSEOUT-2026-12-16.md`); M3 branch merged to `main` (recommended before prod work)

---

## 1. Purpose

Define the **minimum scope, prerequisites, environment, stop rules, and evidence** required before any agent or operator enables **PayPal Live** Grow Monthly billing on **production** (`api.vividworks.my` / `vividworks.my` Studio).

This brief does **not** authorize execution. Owner must reply with an explicit **Phase 3 authorization** referencing this document and agreeing to §10 checklist.

---

## 2. Current implementation reality (post–2B)

| Area | Staging today (`c09c5aa`) |
|------|---------------------------|
| Payment provider code | **`paypal_sandbox` only** — `config/billing.php`, `PayPalSandboxProvider`, `POST /api/webhooks/paypal/sandbox` |
| Default provider | `BILLING_DEFAULT_PROVIDER=paypal_sandbox` |
| Test catalog | D2 **USD 1.00** sandbox (`BILLING_SANDBOX_GROW_MONTHLY_*`) |
| Proven E2E | PayPal **Sandbox** activation webhook only (Phase 2B-7) |

**Gap before Live:** Phase 3 implementation work likely includes (owner to confirm scope):

1. **`paypal_live` (or equivalent)** provider binding, OAuth base `https://api-m.paypal.com`, secrets naming, and webhook verify path **separate from sandbox**.
2. **Production webhook URL** on PayPal dashboard (HTTPS stable — same discipline as M2 R2 guidance).
3. **Live Grow Monthly plan ID** (not `PAYPAL_SANDBOX_PLAN_GROW_MONTHLY_ID`).
4. **Commercial price / currency (D2)** — not sandbox test amount; consent text version bump if copy changes.
5. **Return/cancel URLs** for production Studio (`vividworks.my` / canonical app host), already exemplified in `.env.example` on M3 branch.
6. **Feature flag or env guard** so staging cannot accidentally call Live and prod cannot call Sandbox.

Do **not** assume a pure env-variable flip without code review of provider selection and routes.

---

## 3. Preconditions (must be true before Phase 3 execution)

| # | Precondition | Verification |
|---|--------------|--------------|
| P1 | Phase 2B closeout accepted | This repo: `GOSME-M3-PHASE-2B-CLOSEOUT-2026-12-16.md` |
| P2 | M3 billing code on **`main`** | Merged PR; CI green on `main` |
| P3 | Production API deploy process agreed | `docs/infrastructure/scripts/deploy-prod-api-docker-image.sh <commit>` |
| P4 | Hub production DB backup gate understood | `hub-production-db-dump-gate.sh` before `migrate --force` |
| P5 | PayPal **Live** app + REST credentials in secrets store (names only in git) | Cursor / vm100 — **never commit values** |
| P6 | Live billing plan created and verified in PayPal dashboard | Plan id recorded out-of-band |
| P7 | Legal/consent (D9) reviewed for **commercial** recurring copy | New `BILLING_CONSENT_GROW_MONTHLY_VERSION` if text changes |
| P8 | OD / Guru sign-off on **first real money** test amount | Owner explicit |

---

## 4. Environment variables (names only)

### Staging (unchanged after 2B)

| Variable | Role |
|----------|------|
| `BILLING_DEFAULT_PROVIDER` | `paypal_sandbox` |
| `PAYPAL_SANDBOX_*` | Sandbox OAuth, webhook id, plan id |
| `BILLING_SANDBOX_GROW_MONTHLY_AMOUNT` / `CURRENCY` | Test catalog |
| `BILLING_PAYPAL_RETURN_URL` / `CANCEL_URL` | `app-staging.vividworks.my` paths when testing staging |

### Production (proposed — finalize in implementation design)

| Variable | Role |
|----------|------|
| `BILLING_DEFAULT_PROVIDER` | e.g. `paypal_live` (exact key TBD in code) |
| `PAYPAL_LIVE_CLIENT_ID` | Live REST app |
| `PAYPAL_LIVE_CLIENT_SECRET` | Live REST app |
| `PAYPAL_LIVE_WEBHOOK_ID` | Live webhook object for signature verify |
| `PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID` | Live subscription plan |
| `PAYPAL_LIVE_API_BASE` | Default `https://api-m.paypal.com` |
| `BILLING_PAYPAL_RETURN_URL` / `CANCEL_URL` | Production Studio (`https://gosme.my/studio/langganan`, OD-2) |
| Commercial amount/currency | **Not** `BILLING_SANDBOX_*` — new config or catalog (D2 decision) |

**Forbidden:** Pointing production `DB_*` at staging DB; reusing Sandbox webhook id on Live; committing secret values.

---

## 5. Database and migration (production)

| Step | Action |
|------|--------|
| 1 | `hub-production-db-dump-gate.sh <reason>` — e.g. `m3-phase3-billing-migrate` |
| 2 | Confirm **no** tenant has two `active` subscriptions (same ARCH-SUB-1 rule as staging) |
| 3 | Run `php artisan migrate --force` for `2026_12_15_160000_create_billing_m3_tables` **only** on `vividworks_production_db` after owner gate |
| 4 | Post-verify: five `billing_*` tables, `subscriptions_one_active_per_tenant` index, health + billing routes |

**Rollback:** Restore from hub dump; do not run ad-hoc subscription activation SQL.

---

## 6. PayPal Live webhook and API surface (target)

| Item | Production target |
|------|-------------------|
| Webhook URL (example pattern) | `https://api.vividworks.my/api/webhooks/paypal/<live-route>` — **exact path must match implemented controller** |
| Events (minimum) | `BILLING.SUBSCRIPTION.ACTIVATED` (+ cancel/suspend as later phases) |
| Signature | `verify-webhook-signature` with **Live** webhook id |
| E2E | One **controlled** Live subscription test with owner-approved buyer account; genuine webhook only |

---

## 7. Suggested Phase 3 sub-phases (execution order after authorization)

| Phase | Work | Staging allowed? |
|-------|------|------------------|
| **3-0** | Design + PR: Live provider, routes, config, tests | Dev/CI only |
| **3-1** | Merge to `main`, deploy prod API image (no Live env yet) | — |
| **3-2** | Production migrate (gated backup) | — |
| **3-3** | Configure Live secrets on vm100/Coolify; PATCH PayPal Live webhook | Prod |
| **3-4** | Live E2E (single plan, single test tenant/user) | **No Sandbox substitute** |
| **3-5** | Evidence closeout doc (mirror 2B-8) | — |

Renewal cycle soak (second billing period) remains **optional** post-MVP unless explicitly in authorization.

---

## 8. Mandatory stop-and-consult rules

Stop **immediately** and consult owner if:

- Migration fails on `subscriptions_one_active_per_tenant` (duplicate actives).
- Webhook signature fails repeatedly on Live.
- Tenant ends with **zero** or **>1** active paid subscription after checkout.
- Unexpected charges or wrong amount vs catalog/consent.
- Need to touch **production** `.env` database URL or rollback Supabase backups (separate incident process).
- Any request to skip hub backup before migrate.

**Never:** Fabricate PayPal webhooks; manually set `subscriptions.status=active` without provider event; use PayPal Live on staging without explicit sandbox/Live separation.

---

## 9. Evidence deliverables (Phase 3 closeout)

1. Executive summary: staging vs prod readiness.  
2. Migration batch + backup SHA-256.  
3. Masked Live subscription / event ids.  
4. Webhook `processed` + idempotency replay.  
5. `GET /api/tenant` → `grow` for test user only.  
6. Governance: no unauthorized prod DB changes outside scope.

---

## 10. Owner authorization block (copy for approval)

```
I authorize GOSME M3 Phase 3 execution on production within the scope of:
  GOSME-M3-PHASE-3-PRODUCTION-PAYPAL-AUTHORIZATION-BRIEF-2026-12-16.md

Sub-phases permitted: [ 3-0 … 3-5 — tick applicable ]

Commercial test price / currency: _______________
Live test tenant strategy: [ new dedicated / named fixture ]
Maximum Live charges permitted: _______________

Signed: Khairul   Date: _______________
```

Until §10 is completed, agents remain **read-only** for production PayPal, production migrate, and Live credential configuration.

### §10 — Owner authorization (recorded 2026-12-16)

Khairul approved continuing the agreed sequence (merge M3 → Phase **3-0** implementation → complete staging Studio smoke where credentials allow):

| Field | Value |
|-------|--------|
| Permitted sub-phases | **3-0** (Live provider + webhook route in code/CI), **Step C** completion; **not** 3-3 Live env on vm100, **not** production migrate, **not** Live E2E until commercial price + §10 fields below are set |
| Commercial test price / currency | **Pending owner entry** before 3-4 Live E2E |
| Live test tenant | **Pending** — recommend new dedicated prod test tenant |
| Maximum Live charges | **Pending** before 3-4 |
| Staging PayPal buyer credentials | Confirmed in Cloud Agent secrets (`PAYPAL_SANDBOX_BUYER_*`) for Sandbox flows |
| Studio login (`m3-e2e`) | **Not** in secrets; operator may add `M3_E2E_STAGING_PASSWORD` or one-time reset per run |

Recorded by: Cursor Cloud Agent from owner chat approval on 2026-12-16.

### §10 — Owner authorization extension (recorded 2026-12-18)

Khairul authorized **production Live ops execution** in the same session as K-Gate 3 («selesaikan m3 paypal live»).

| Field | Value |
|-------|--------|
| Permitted sub-phases | **3-2** hub/env discipline, **3-3** Live env on vm100, **3-4** controlled Live E2E when secrets + commercial fields are set |
| Commercial test price / currency | **Still required in secrets** before E2E — not stated in chat |
| Live test tenant | **Pending** |
| Maximum Live charges | **Pending** |
| Agent outcome | Consent/catalog fix in repo; `gosme-m3-paypal-live-prod-env.sh` added; **blocked** on `PAYPAL_LIVE_*` not in Cloud Agent environment (18 Dec 2026) |

See `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md`.

---

## 11. Relationship to steps A–C (Dec 2026)

| Step | Deliverable | Status |
|------|-------------|--------|
| **A** | This brief | Authored |
| **B** | PR: `cursor/gosme-m3-grow-monthly-4dd1` → `main` + CI | **Merged** (`f2e1d5e`, PR #100) |
| **C** | Staging Studio smoke (`/studio/langganan?paypal=return`) | Unauth **PASS**; authenticated **PARTIAL** until `M3_E2E_STAGING_PASSWORD` or login handoff |

Phase **3-0** code may proceed after **B**; production Live ops (3-2+) await full §10 commercial fields.