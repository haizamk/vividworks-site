# GOSME M3 — Phase 2B staging closeout (Grow Monthly PayPal Sandbox)

**Document date:** 2026-12-16  
**Owner:** Khairul  
**Project:** GOSME M3 Billing & Payment  
**Repository:** `khairul-haizam/vividworks-site`  
**Authorized branch:** `cursor/gosme-m3-grow-monthly-4dd1`  
**Authorized commit:** `c09c5aadd50ad4cca3ff91c83fd240843c874277`  
**Scope of Phase 2B:** Staging only (`api-staging.vividworks.my`, `app-staging.vividworks.my`, `vividworks_staging_db`, PayPal **Sandbox**).

---

## 1. Executive summary

| Dimension | Status |
|-----------|--------|
| **Phase 2B staging execution** | **COMPLETE (PASS)** — deploy, config, reconciliation, migration, webhook, API smoke, and Grow Monthly Sandbox E2E (2B-7) all succeeded on staging with documented evidence. |
| **Production billing readiness** | **NOT ESTABLISHED** — no production deploy, Live PayPal, production DB migration, or commercial pricing sign-off. |
| **Optional UX verification** | **OUTSTANDING** — post-login `/studio/langganan?paypal=return` copy not verified in an authenticated Studio session. |

Phase 2B delivered the M3 Grow Monthly slice on staging: billing schema and ARCH-SUB-1 index, PayPal Sandbox checkout and webhook activation, and one successful end-to-end upgrade (`free` → `grow`) for dedicated tenant `m3-e2e` (`01a27a9b-791d-7190-9056-d3a06f4c7c8e`). Fixture reconciliation cleared duplicate-active subscription conflicts on `tmpl-p6s4-ent-c7` / `c10` / `c11` before migration. **This closeout does not constitute production approval.**

---

## 2. Phase-by-phase status

| Phase | Title | Result | Evidence basis |
|-------|--------|--------|----------------|
| **2B-1** | Staging subscription reconciliation | **PASS** | Read-only audit (3 tenants × 2 active rows); sub-reports **2B-1B** (deep-dive), **2B-1C** (owner-approved B/C SQL), **2B-1D** (c7 provenance, read-only), **2B-1E** (owner-approved c7 disposition). `multi_active_tenants` → **0** before 2B-4 (agent transcript + 2B-4 final report). |
| **2B-2** | Staging API deployment | **PASS** | Image `cuasxybecmgbxocno5unto0x:c09c5aa…`; health **200**; M3 billing + webhook routes present (STOP report + 2B-4 report). |
| **2B-3** | Staging environment configuration | **PASS** | PayPal Sandbox env, plan id `P-0U8195629C865062RNMQRPEY`, return/cancel URLs on `app-staging`, `BILLING_DEFAULT_PROVIDER=paypal_sandbox` (presence-only audit; no secret values recorded). |
| **2B-4** | M3 database migration | **PASS** | `php artisan migrate --force --path=database/migrations/2026_12_15_160000_create_billing_m3_tables.php` exit **0**, batch **11**; backup SHA-256 `ef66348a009e3c151634b6f9087b122751e038419805e3ad1449ee14cf2c538b` (2B-4 final report). |
| **2B-5** | PayPal Sandbox webhook configuration | **PASS** | PATCH **200**; delivery URL `https://api-staging.vividworks.my/api/webhooks/paypal/sandbox`; webhook id prefix `12U056…` matches env; includes `BILLING.SUBSCRIPTION.ACTIVATED` (STOP report). |
| **2B-6** | CORS, API and Studio smoke | **PASS** | `OPTIONS` **204** with `Origin: https://app-staging.vividworks.my` on tenant + billing paths (2B-4 / initial 2B run). Authenticated `GET` consent **200**, `POST` checkout **201** during 2B-7 API flow. Studio browser smoke: redirect to login after PayPal (see §6). |
| **2B-7** | Grow Monthly Sandbox E2E | **PASS** (owner-accepted) | `/opt/cursor/artifacts/GOSME-M3-PHASE-2B-7-E2E-CLOSEOUT.md` (SHA-256 `bf5681ca4aa1bae3b0e6bfdbfbe9dfc0a7e7f0eb90ce6087a7d6e33e6507f9f6`). |
| **2B-8** | Evidence consolidation | **PASS** | This document (documentation only; no runtime changes). |

**Note on superseded interim evidence:** Early run `M3-GROW-MONTHLY-STAGING-20261215T1628Z` recorded 2B-4 as **BLOCKED** before reconciliation; that state was superseded by 2B-1C/1E and 2B-4 completion. That file was **not** found on the authorized git branch at closeout time — **NOT VERIFIED in repo** (transcript-only).

---

## 3. Technical evidence (implementation baseline)

| Item | Detail |
|------|--------|
| Branch HEAD | `c09c5aadd50ad4cca3ff91c83fd240843c874277` on `origin/cursor/gosme-m3-grow-monthly-4dd1` |
| Committed M3 docs (branch) | `GOSME-M3-DECISION-RECORD.md`, `GOSME-M3-EXECUTION-LOG.md`, `GOSME-M3-GROW-MONTHLY-RUNBOOK.md`, `GOSME-M3-IMPLEMENTATION-PLAN.md`, `GOSME-M3-IMPLEMENTATION-REPORT.md`, `GOSME-M3-READINESS-REPORT.md` |
| Backend migration file | `laravel/database/migrations/2026_12_15_160000_create_billing_m3_tables.php` |
| PHPUnit (pre-staging, branch) | Billing feature tests + full suite reported green in implementation phase (see `GOSME-M3-IMPLEMENTATION-REPORT.md` on branch) |
| Staging API endpoints exercised | `GET /api/billing/grow-monthly/consent`, `POST /api/billing/grow-monthly/checkout`, `POST /api/webhooks/paypal/sandbox`, `GET /api/tenant`, `GET /api/health` |

---

## 4. Database integrity outcome

### 4.1 Migration

| Field | Value |
|-------|--------|
| Migration name | `2026_12_15_160000_create_billing_m3_tables` |
| Staging batch | **11** |
| Database | `vividworks_staging_db` on hub `10.77.0.1` |
| Pre-migrate backup | `/var/backups/vividworks/vividworks_staging_db_pre-m3-2b-4-migration-20261215T164448Z.dump` (SHA-256 above) |

### 4.2 Five M3 billing tables (new)

1. `billing_catalog_prices`  
2. `billing_price_snapshots`  
3. `billing_recurring_consents`  
4. `billing_checkout_sessions`  
5. `billing_webhook_events`  

Additionally, `subscriptions` gained nullable `payment_provider`, `provider_subscription_id`, `provider_plan_id`.

### 4.3 ARCH-SUB-1 partial unique index

```sql
CREATE UNIQUE INDEX subscriptions_one_active_per_tenant
  ON public.subscriptions USING btree (tenant_id)
  WHERE ((status)::text = 'active'::text);
```

Confirmed present post–2B-4 (2B-4 final report). Subscription row count **35** unchanged across migrate (fingerprint MD5 `c03059333508b20d1642cad5a4183a47`).

### 4.4 Subscription reconciliation (P6S4-ENT fixtures)

| Action | Outcome |
|--------|---------|
| **2B-1** audit | Three staging tenants (`tmpl-p6s4-ent-c7`, `c10`, `c11`) each had **2** active subscription rows. |
| **2B-1C** (owner-approved) | **c10:** retain older **free**, end newer duplicate **free**. **c11:** retain older **grow**, end newer duplicate **grow**. **c7:** no change in 1C. |
| **2B-1E** (owner-approved) | **c7:** retain **grow** active, end **free** (owner disposition Option B — operational choice, not historical proof of original plan). |
| Post-reconciliation | `multi_active_tenants` = **0**; c7/c9/c10/c11 active plans **grow / free / free / grow** (2B-4 pre-migrate check). |

**`tmpl-p6s4-ent-c9`:** Proposed E2E fixture; **not modified** for 2B-7 (dedicated `m3-e2e` tenant used instead). Stated in 2B-7 closeout boundaries.

**Uncommitted fixture doc:** `docs/operations/GOSME-M3-P6S4-ENT-STAGING-FIXTURE-DISPOSITION-2026-12-16.md` was authored during 2B-1E but **NOT VERIFIED on** `origin/cursor/gosme-m3-grow-monthly-4dd1` at closeout (transcript reference only).

### 4.5 Grow Monthly E2E tenant final state (`01a27a9b-791d-7190-9056-d3a06f4c7c8e`, slug `m3-e2e`)

| Check | Result |
|-------|--------|
| Active **grow** subscriptions | **1** (`paypal_sandbox`, provider sub prefix `I-YD27FR…`) |
| Active **free** subscriptions | **0** |
| Ended **free** | **1** (ARCH-SUB-2) |
| Latest checkout session | **completed** (session prefix `01a27d47…`) |
| Superseded pending session | Older `approval_pending` row remains (stale PayPal sub prefix `I-M8DL…`) — hygiene optional |
| `GET /api/tenant` | **200**, `plan_code`: **grow** |

---

## 5. PayPal Sandbox E2E outcome (2B-7 summary)

Source: `GOSME-M3-PHASE-2B-7-E2E-CLOSEOUT.md` (SHA-256 `bf5681ca4aa1bae3b0e6bfdbfbe9dfc0a7e7f0eb90ce6087a7d6e33e6507f9f6`). Identifiers below are **masked**.

| Step | Result |
|------|--------|
| Buyer approval (Sandbox personal account) | **Success** |
| PayPal subscription status | **ACTIVE** (`status_update_time` 2026-12-16T05:17:45Z) |
| Genuine `BILLING.SUBSCRIPTION.ACTIVATED` webhook | Delivered `POST /api/webhooks/paypal/sandbox` → **200** |
| Signature / processing | `billing_webhook_events.processing_status` = **`processed`** (not `invalid_signature`); event id prefix `WH-370949293…` |
| Free ended / one active grow | **Verified** (see §4.5) |
| Checkout completed | **Verified** |
| Idempotent replay | PayPal API–sourced event body replayed → **200** `{"status":"ok"}`; grow active count stays **1**; single ACTIVATED event row |

**Sensitive artifacts (not embedded):**  
`/opt/cursor/artifacts/m3-2b7-paypal-approve.png` (SHA-256 `ccdb6a8c6f472b483ca0b93c38e59020ac65b9d47cc31b0293a5305b0be68cc1`),  
`/opt/cursor/artifacts/m3-2b7-staging-return.png` (SHA-256 `4dd6f4e93a2179127c007cd6f2b25e9b2e378ea11a58570dd10dc70d6eda7430`),  
`/opt/cursor/artifacts/m3-e2e-paypal-approval-demo.mp4` (~4.5 MB; **treat as sensitive** — may show buyer login).  

No buyer credentials, secrets, full `ba_token` URLs, or session tokens appear in this report.

---

## 6. Outstanding limitations and observations

| Topic | Status |
|-------|--------|
| **Staging return URL UX** | After PayPal approval, browser landed on `https://app-staging.vividworks.my/login` with `next` pointing at `/studio/langganan?paypal=return&…` — not the billing page itself. |
| **Post-login billing messaging** | **Optional / NOT VERIFIED** — whether Studio shows “returned from PayPal” without prematurely claiming Grow active. |
| **Recurring renewal cycle** | **NOT VERIFIED** — no evidence of a second billing period or renewal charge in Phase 2B; only initial activation E2E. |
| **Biennial / Triennial Sandbox** | Remains **out of scope / BLOCKED** per M2 R2 closeout and `GOSME-M3-DECISION-RECORD.md` (D10 monthly only; 24/36‑month SKUs not in M3 MVP). |
| **Production billing** | **Not started** — Phase 2B does not authorize Live PayPal, production migration, or commercial catalog. |
| **Repo hygiene** | Fixture disposition markdown and some Phase 2B evidence files were never committed; M3 implementation exists on feature branch, not `main`. |

---

## 7. Governance and authorization record

| Boundary | Confirmation |
|----------|----------------|
| Production database / application | **No changes** attributed to Phase 2B closeout or 2B-8. |
| PayPal Live | **Not used** |
| Manual subscription activation (bypass webhook) | **Not used** for 2B-7 E2E |
| Fabricated webhooks | **Not used** (replay used PayPal Notifications API event JSON) |
| Unauthorized code / deploy in 2B-8 | **None** — this phase is documentation only |
| Production approval implied | **Explicitly no** |

**Authorizations exercised (staging):** Phase 2B execution (deploy, env, owner-approved reconciliation SQL, migration, webhook PATCH, E2E); Phase 2B-7 resume with Sandbox buyer secrets in Cloud Agent store; Phase 2B-8 evidence consolidation (read-only).

---

## 8. Final recommendation and next permitted tasks

### Phase 2B staging execution

**Accept Phase 2B as complete** on the evidence above, subject to owner acknowledgement of outstanding Studio UX verification (optional).

### Production readiness

**Do not** treat Phase 2B as production billing readiness. A separate owner gate is required for: merge strategy to `main`, production env/Live PayPal, hub production migration, D2 commercial pricing, and OD/compliance checklist.

### Suggested next permitted work (owner-directed only)

1. **Merge / review** `cursor/gosme-m3-grow-monthly-4dd1` (`c09c5aadd50ad4cca3ff91c83fd240843c874277`) via normal PR process — **not** started in 2B-8.  
2. **Optional:** Authenticated Studio pass on `/studio/langganan?paypal=return` for `m3-e2e` or future E2E user.  
3. **Optional:** Commit fixture disposition doc and intermediate evidence files if permanent repo record is desired.  
4. **Do not** start Phase 3 or further M3 implementation (production billing, additional SKUs, renewal soak) without a new explicit authorization.

---

## Appendix A — Evidence inspected for this closeout

| Source | Location / access | Role |
|--------|-------------------|------|
| Phase 2B-7 E2E closeout | `/opt/cursor/artifacts/GOSME-M3-PHASE-2B-7-E2E-CLOSEOUT.md` | E2E PASS detail |
| PayPal approval screenshots | `/opt/cursor/artifacts/m3-2b7-paypal-approve.png`, `m3-2b7-staging-return.png` | Buyer + redirect evidence |
| Screen recording | `/opt/cursor/artifacts/m3-e2e-paypal-approval-demo.mp4` | Flow recording (sensitive) |
| Cloud agent transcript (PayPal / M3 staging run) | `bc-df34e832-bbaa-4ba9-ab8c-48faf1434dd1` | 2B-1–2B-6 STOP, 2B-1B–1E, 2B-4 final, deploy/webhook |
| Git branch `cursor/gosme-m3-grow-monthly-4dd1` @ `c09c5aa` | `origin` | Migration source, M3 docs, implementation |
| `GOSME-M3-DECISION-RECORD.md` (branch) | D9/D10/D2 MVP defaults | Governance limits |
| Interim staging evidence `M3-GROW-MONTHLY-STAGING-20261215T1628Z` | Transcript only; **not on branch** | Superseded interim state |

---

**Final status labels**

- **Phase 2B staging execution:** **PASS (complete)**  
- **Production readiness:** **NOT ESTABLISHED**  
- **Optional UX verification:** **OUTSTANDING**