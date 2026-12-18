# GOSME M3 Phase 3 — Production PayPal Live execution record

| Field | Value |
|-------|--------|
| **Date** | 18 December 2026 |
| **Owner authorization** | «selesaikan m3 paypal live» with K-Gate 3 authorization same session |
| **Brief** | `GOSME-M3-PHASE-3-PRODUCTION-PAYPAL-AUTHORIZATION-BRIEF-2026-12-16.md` |

---

## 1. Code / consent readiness (repo)

| Item | Status |
|------|--------|
| `paypal_live` provider + webhook route on `main` | **Present** (Phase 3-0) |
| Consent endpoint respects `BILLING_DEFAULT_PROVIDER` | **Added** 18 Dec 2026 — live catalog + `grow_monthly_live_text` |
| Prod billing migration (M3 tables) | **Already applied** during G1-5 ACC migrate (batch 7) |

Deploy API image **after merge** of consent fix commit before Live E2E.

---

## 2. Production host state (18 Dec 2026)

| Check | Result |
|-------|--------|
| `PAYPAL_*` / `BILLING_*` keys on vm100 `.env` | **None configured** |
| Cursor Cloud Agent env `PAYPAL_LIVE_*` | **Not bound** on agent VM this run |
| `gosme-m3-paypal-live-prod-env.sh` dry run | **Exit 1** — missing required secret names |

**Blocker:** Operator must add to **Cloud Agents → Environment secrets** (names from `laravel/.env.example` §M3 Live), start a **new** agent, run:

```bash
HUB_DUMP=1 ./docs/infrastructure/scripts/gosme-m3-paypal-live-prod-env.sh
./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh <commit-with-consent-fix>
```

Then register PayPal Live webhook → `https://api.vividworks.my/api/webhooks/paypal/live`.

---

## 3. §10 commercial fields (owner to confirm in dashboard)

| Field | Recorded |
|-------|----------|
| Commercial amount / currency | **Pending** — set `BILLING_LIVE_GROW_MONTHLY_AMOUNT` + `CURRENCY` in secrets (MYR typical per `.env.example`) |
| Live test tenant | **Pending** — dedicated prod test user recommended |
| Maximum Live charges | **Pending** — owner cap before E2E |

Until secrets + commercial fields are set, **3-4 Live E2E** remains **NOT RUN**.

---

## 4. Closeout checklist (remaining)

| Step | Done |
|------|------|
| Hub dump before env change | Via script `HUB_DUMP=1` |
| Live env on vm100 | **Pending** secrets |
| API redeploy with consent fix | **Pending** merge + deploy |
| PayPal dashboard webhook | **Pending** |
| Masked subscription / webhook idempotency proof | **Pending** E2E |
| `GET /api/tenant` → grow for test tenant | **Pending** E2E |

---

## 5. References

- `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` (prod ACC section)
- `GOSME-M3-PHASE-2B-CLOSEOUT-2026-12-16.md`