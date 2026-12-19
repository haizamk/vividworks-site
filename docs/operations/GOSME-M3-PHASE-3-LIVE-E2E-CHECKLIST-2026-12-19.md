# GOSME M3 Phase 3 — Production PayPal Live E2E checklist

**Purpose:** Owner-operated proof after Live env + webhook are in place. **Not** a substitute for hub dump or owner commercial gates.

**Canonical Studio:** `https://gosme.my` (OD-2)  
**API:** `https://api.vividworks.my`  
**Webhook (Live):** `POST https://api.vividworks.my/api/webhooks/paypal/live`

**Execution record:** `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md` (§6 status updates)

---

## 0. Prerequisites (before charging)

| # | Check | Pass |
|---|--------|------|
| 0.1 | Test user on prod: email verified, onboarding complete (`plan_code` free/starter) | ☐ |
| 0.2 | PayPal **buyer** account ≠ merchant/seller login (avoid seller-self-purchase error) | ☐ |
| 0.3 | Studio UI shows **PayPal Live** + live amount on `/studio/langganan` (not sandbox copy) | ☐ |
| 0.4 | PayPal Developer → **Live** → webhook URL matches table above; webhook ID matches `PAYPAL_LIVE_WEBHOOK_ID` on vm100 | ☐ |
| 0.5 | Owner aware of **real MYR charge** (amount from `BILLING_LIVE_GROW_MONTHLY_*`) | ☐ |

---

## 1. Browser happy path (gosme.my)

| Step | Action | Expected |
|------|--------|----------|
| 1.1 | Log in at `https://gosme.my/login` | Session persists (localStorage on apex) |
| 1.2 | Open `https://gosme.my/studio/langganan` | Plan summary mentions PayPal Live + MYR amount |
| 1.3 | **Naik taraf Grow** → consent checkbox → **Teruskan ke PayPal** | Redirect to `https://www.paypal.com/…` (not `sandbox.paypal.com`) |
| 1.4 | Approve subscription with **buyer** PayPal | Amount matches Studio consent / live catalog (MYR) |
| 1.5 | Return URL | Land on `https://gosme.my/studio/langganan?paypal=return` |
| 1.6 | Banner | Amber copy: approval received; plan activates after server confirmation |
| 1.7 | Wait 30–120s; hard refresh | `GET /api/tenant` via UI or step 2 → `plan_code=grow` |

**Cancel path (optional):** Start checkout → cancel on PayPal → `?paypal=cancel` banner, no charge, plan unchanged.

---

## 2. API verification (same user token)

Obtain Bearer token: login via app, or DevTools → Application → `vividworks.auth.session` on `gosme.my`.

```bash
API=https://api.vividworks.my
TOKEN='<sanctum-bearer-from-studio-session>'

curl -sS -H "Authorization: Bearer ${TOKEN}" -H "Accept: application/json" \
  "${API}/api/tenant" | jq '{onboarded, plan_code, tenant_id}'
```

| # | Call | Pass criteria |
|---|------|----------------|
| 2.1 | `GET /api/billing/grow-monthly/consent` | `sandbox_test_only: false`; `amount` + `currency` match live |
| 2.2 | `GET /api/tenant` **before** checkout | `plan_code` is `free` or null (starter tenant) |
| 2.3 | `GET /api/tenant` **after** webhook | `plan_code: "grow"` |
| 2.4 | Repeat `GET /api/tenant` | Stable `grow`; no duplicate active plans |

Consent (sanity):

```bash
curl -sS -H "Authorization: Bearer ${TOKEN}" -H "Accept: application/json" \
  "${API}/api/billing/grow-monthly/consent" | jq '{sandbox_test_only, amount, currency}'
```

---

## 3. Platform staff (optional ACC)

From production staff SPA (hostname `adm` + `in` + `.vividworks.my` per runbook), role with billing read:

| # | Check | Pass |
|---|--------|------|
| 3.1 | Billing → checkout sessions | Row for test tenant; `payment_provider` = `paypal_live` |
| 3.2 | Subscriptions for tenant | Active `grow` monthly |
| 3.3 | Webhook / audit (if exposed) | Processed event; no stuck `created` checkout forever |

---

## 4. Webhook idempotency (optional, advanced)

In PayPal Developer → Live → Webhooks → event log: **resend** the same `BILLING.SUBSCRIPTION.ACTIVATED` (or equivalent) once.

| # | Check | Pass |
|---|--------|------|
| 4.1 | API still one active `grow` subscription for tenant | ☐ |
| 4.2 | No duplicate entitlement / error spike in API logs | ☐ |

---

## 5. Evidence to record (mask PII)

When reporting results to ops / agent, include:

| Field | Example |
|-------|---------|
| Date (UTC/MYT) | 2026-12-19 … |
| Test user | `m***@…` (masked) |
| `tenant_id` | UUID |
| PayPal subscription ID | masked suffix |
| Checkout `session_id` (API) | UUID from checkout response if saved |
| `plan_code` before / after | free → grow |
| Return URL host | `gosme.my` |
| Outcome | PASS / FAIL + short note |

Paste outcome into **§6** of `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md` or link this checklist with checked boxes.

---

## 6. Failure triage (quick)

| Symptom | Likely cause |
|---------|----------------|
| PayPal “seller account” error | Buyer = merchant email |
| Return to wrong host | Old checkout session; start new checkout after `BILLING_PAYPAL_*` → gosme.my |
| Return OK but `plan_code` still free | Webhook not delivered, wrong `PAYPAL_LIVE_WEBHOOK_ID`, or signature failure — check Laravel logs / PayPal webhook delivery log |
| UI still sandbox | Old JS bundle — hard refresh on **gosme.my**; confirm `BillingPage-*.js` hash changed after deploy |
| Consent CORS error | Origin not allowed — production allows `https://gosme.my` |

---

## References

- `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` — prod return URLs, CORS
- `gosme-m3-paypal-live-prod-env.sh` — Live env apply
- `gosme-saas-apex-deploy-remote.sh` — Studio SPA on gosme.my