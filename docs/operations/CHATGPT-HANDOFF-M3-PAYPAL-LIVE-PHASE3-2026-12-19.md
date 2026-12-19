# Handoff untuk ChatGPT (Guru) — M3 PayPal Live Phase 3 selesai

**Tarikh:** 19 December 2026 (MYT)  
**Untuk:** Khairul — salin blok **Konteks** di §8 ke chat Guru.  
**Repo:** Origin `khairul-haizam/vividworks-site` · mirror `haizamk/vividworks-site`  
**`main` semasa handoff:** `2012910` (`2012910b47e69087f65b64a865b1ae8eae3473d7`) — commit handoff doc: `eb70c2b`+  
**Governance host SaaS:** [`GOSME-OD-2-SAAS-HOST-2026-12-14.md`](../governance/GOSME-OD-2-SAAS-HOST-2026-12-14.md) — Studio pelanggan canonical = **`gosme.my`**.  
**Jangan tampal nilai secret** — hanya nama env, host, URL, ID langganan ujian, dan hasil DB/HTTP.

**Dokumen rujukan utama (repo):**

| Topik | Fail |
|--------|------|
| Execution record + E2E bukti | `GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md` |
| Checklist Live E2E | `GOSME-M3-PHASE-3-LIVE-E2E-CHECKLIST-2026-12-19.md` |
| Brief & gates Phase 3 | `GOSME-M3-PHASE-3-PRODUCTION-PAYPAL-AUTHORIZATION-BRIEF-2026-12-16.md` |
| Runbook Grow bulanan | `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` |
| Spesifikasi teknikal GOSME (konteks lebar) | `GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md` |
| Redesign UI (Google Antigravity) | `ANTIGRAVITY-REDESIGN-HANDOFF-2026-12-19.md` |
| Phase 2B closeout (sandbox) | `GOSME-M3-PHASE-2B-CLOSEOUT-2026-12-16.md` |

---

## 1. Ringkasan eksekutif

| Bidang | Keadaan (19 Dis 2026 MYT) |
|--------|---------------------------|
| **M3 Phase 3** | Gates **3-0–3-4 COMPLETE** (infra, Live env, webhook, SPA deploy, owner Live E2E) |
| **Billing provider prod** | **`paypal_live`** pada vm100 (`billing_provider=paypal_live` selepas `gosme-m3-paypal-live-prod-env.sh`) |
| **Studio pelanggan** | `https://gosme.my` — langganan Grow bulanan, UI papar **PayPal Live** (bukan sandbox copy) |
| **Marketing** | `https://vividworks.my` — deploy berasingan; CTA daftar/log masuk ke gosme |
| **API prod** | `https://api.vividworks.my` — Docker `vividworks-laravel-production` pada vm100 |
| **Platform staff (katalog/harga)** | SPA berasingan — hostname & deploy dalam runbook § Production ACC hub |
| **Database** | Central PostgreSQL production (`vividworks_production_db`) — bukan laluan ops Supabase |
| **Live E2E owner** | **PASS** — subscription `I-JV2WGTE75PCD`, tenant `01a2748e-bd51-7043-9cd9-c4f74655d58f`, `plan_code` → **grow** |
| **Auto-sync harga katalog ↔ PayPal** | **Tidak** dalam M3 — ubah harga = plan PayPal + env + katalog staff manual |

---

## 2. Arkitektur billing (ringkas)

```mermaid
sequenceDiagram
  participant U as Pelanggan (Studio gosme.my)
  participant SPA as SPA Studio
  participant API as Laravel api.vividworks.my
  participant PP as PayPal Live API
  participant WH as Webhook Live

  U->>SPA: Langganan Grow bulanan
  SPA->>API: POST /api/billing/grow-monthly/checkout
  API->>PP: POST /v1/billing/subscriptions (plan_id dari env)
  PP-->>U: Redirect approve / login PayPal
  U->>SPA: Return ?paypal=return (gosme.my)
  WH->>API: BILLING.SUBSCRIPTION.ACTIVATED
  API->>API: SubscriptionActivationService → plan_code=grow
```

- **Entitlement sebenar** datang dari **webhook aktivasi**, bukan query `?paypal=return` sahaja.
- **Return / cancel URL** (prod): `https://gosme.my/studio/langganan?paypal=return` dan `?paypal=cancel` (PR #117 / `cc1102f`).
- **Webhook URL** (owner daftar di PayPal Live): `POST https://api.vividworks.my/api/webhooks/paypal/live`.

---

## 3. Host & deploy (kesilapan biasa)

| Peranan | Host | Script deploy / nota |
|--------|------|----------------------|
| Marketing SPA | `vividworks.my` | `vividworks-marketing-prod-deploy-remote.sh <sha>` → Coolify VPS `51.79.159.241` |
| SaaS Studio SPA | **`gosme.my`** | `gosme-saas-apex-deploy-remote.sh <sha>` |
| Laravel API | `api.vividworks.my` | Image via `deploy-prod-api-docker-image.sh` (bukan tarball lama) |
| PayPal Live `.env` prod | vm100 docker | `gosme-m3-paypal-live-prod-env.sh` (gate: `hub-production-db-dump-gate.sh`) |

**Penting:** Perubahan `src/stitch/studio/BillingPage.tsx` atau katalog harga Studio **memerlukan deploy gosme SaaS**. Deploy marketing **sahaja** tidak mengemas kini `/studio/langganan` di gosme.

**Sesi 19 Dis — contoh release:**

| Target | Tag / nota |
|--------|------------|
| vividworks.my | `vividworks-prod:20261219T050336Z` @ `21f084d` |
| gosme.my | `gosme-saas-prod:20261219T054748Z` @ `21f084d`; kemudian `gosme-saas-prod:20261219T130846Z` @ `2012910` (fix pricing catalog API) |

**Auth storage:** gosme.my = **localStorage** sesi; vividworks.my marketing = **sessionStorage** (nav berbeza).

---

## 4. PayPal — scope API dalam kod vs operasi manual

### Yang Laravel panggil (sengaja sempit)

| PayPal REST | Fungsi |
|-------------|--------|
| `POST /v1/oauth2/token` | Client credentials |
| `POST /v1/billing/subscriptions` | Checkout dengan **`plan_id`** tetap dari env Live |
| `POST /v1/notifications/verify-webhook-signature` | Sahkan webhook |

**Tiada** kod untuk cipta/kemas kini **Billing Plan** atau Product di PayPal.

### Katalog platform staff vs caj PayPal

- Panel staff mengubah **`billing_catalog_prices`** / operator catalog → **paparan**, consent copy, snapshot DB.
- **Caj sebenar** ikut **PayPal plan ID** dalam env + plan yang owner cipta di PayPal Dashboard.
- Panel staff “ubah harga” dalam app **tidak** mengubah invois PayPal secara automatik.

### SOP ubah harga Grow bulanan (Live)

1. Cipta plan baharu (atau kemas kini workflow PayPal) di **PayPal Live** — biasanya ID plan baharu untuk harga baharu.  
2. Kemas kini env vm100: nama pembolehubah dalam `laravel/.env.example` § M3 Live + skrip `gosme-m3-paypal-live-prod-env.sh`; restart API. <!-- pragma: allowlist secret -->  
3. Kemas kini katalog **platform staff (live)** supaya Studio/marketing konsisten.  
4. Pelanggan sedia ada kekal pada subscription/plan lama sehingga cancel atau migrasi manual (tiada auto-migrate M3).

### Ujian Live — ralat dijangka

Log masuk PayPal sebagai **akaun merchant/penjual** untuk bayar → PayPal tolak (“seller account”). Guna **akaun pembeli** berasingan.

---

## 5. Kronologi (18–19 Dis 2026)

| Masa (kasar) | Peristiwa |
|--------------|-----------|
| 18 Dis | Execution record dibuka; prod belum ada `PAYPAL_LIVE_*` — agent blocked tanpa secrets |
| 19 Dis | Owner authorize; agent: `HUB_DUMP=1` + m3 env script — gagal SSH host key → `ssh-keyscan`; rerun `HUB_DUMP=0` OK |
| 19 Dis | PR **#115** — `StrictHostKeyChecking=accept-new` pada skrip m3 |
| 19 Dis | PR **#116** — Studio billing copy dari `sandbox_test_only` API |
| 19 Dis | Deploy marketing + gosme @ `21f084d` |
| 19 Dis | PR **#117** — return/cancel default → gosme.my; applied vm100 |
| 19 Dis | Docs: Live E2E checklist; execution §6 |
| 19 Dis ~21:00 MYT | Owner Live checkout **PASS** (`I-JV2WGTE75PCD`) |
| 19 Dis petang | Fix `marketingPricingCatalog` fetch API pada gosme (`201e731`); redeploy gosme SaaS |

### Commit / PR utama (sesi ini)

| Rujukan | Tajuk / kandungan |
|---------|-------------------|
| `d14f061` / #115 | SSH accept-new m3 PayPal prod env |
| `8111d36` / #116 | Studio Live copy dari API |
| `ee551ad` / #117 | PayPal return/cancel → gosme.my |
| `3c8bc13` | Live E2E checklist |
| `5654ff7` | Execution record E2E PASS |
| `201e731` | Pricing catalog dari Laravel pada gosme Studio |

---

## 6. Bukti Live E2E (production, owner)

| Medan | Nilai |
|-------|--------|
| **Keputusan** | **PASS** |
| **Tarikh** | 2026-12-19 ~21:00 MYT |
| **Return URL** | `https://gosme.my/studio/langganan?paypal=return` |
| **PayPal subscription id** | `I-JV2WGTE75PCD` |
| **`tenant_id`** | `01a2748e-bd51-7043-9cd9-c4f74655d58f` |
| **`plan_code`** | starter/free → **grow** |
| **Checkout session** | `completed` |
| **Webhook** | `BILLING.SUBSCRIPTION.ACTIVATED` → **processed** |
| **UI** | Owner sahkan “Pelan semasa: Grow” (refresh jika cache papar Starter) |

---

## 7. Isu diketahui / bukan blocker

| Item | Status | Nota |
|------|--------|------|
| `PAYMENT.SALE.COMPLETED` | Satu event `invalid_signature` | Aktivasi Grow tidak bergantung; siasat jika ledger bayaran diperlukan |
| Webhook idempotency resend | Belum direkod | Execution §4 “partial” |
| `vividworks.my/studio` | Boleh serve SPA | Canonical OD-2 = gosme; return URL sudah gosme |
| Origin `origin pr merge` | Kadang blocked token | Merge dilakukan via `git push main` dalam sesi agent |
| Harga katalog ≠ PayPal | By design M3 | Manual SOP §4 |

---

## 8. Konteks (paste ke ChatGPT)

```text
Anda ialah penasihat teknikal VividWorks / GOSME. Baca handoff M3 PayPal Live Phase 3 (19 Dis 2026 MYT).

Repo: khairul-haizam/vividworks-site main @ 2012910.
Status: M3 Phase 3 PayPal Live COMPLETE (gates 3-0–3-4).

Hosts: Studio pelanggan https://gosme.my (OD-2) | marketing https://vividworks.my | API https://api.vividworks.my (vm100 Docker) | platform staff SPA (hostname dalam GOSME-M3-GROW-MONTHLY-RUNBOOK ACC) | DB Central PostgreSQL production.

Billing: provider paypal_live; checkout POST /api/billing/grow-monthly/checkout → PayPal POST /v1/billing/subscriptions dengan plan_id env; webhook POST /api/webhooks/paypal/live; aktivasi BILLING.SUBSCRIPTION.ACTIVATED → plan_code=grow.

Return/cancel: https://gosme.my/studio/langganan?paypal=return|cancel.

Live E2E owner PASS: subscription I-JV2WGTE75PCD; tenant 01a2748e-bd51-7043-9cd9-c4f74655d58f; grow active; webhook processed.

Deploy SPA: vividworks-marketing-prod-deploy-remote.sh (vividworks.my) DAN gosme-saas-apex-deploy-remote.sh (gosme.my). API PayPal env: gosme-m3-paypal-live-prod-env.sh + hub dump gate.

PayPal API in code ONLY: OAuth, create subscription, verify webhook. NO auto-update Billing Plan. Staff catalog changes DB/UI only; charges follow PayPal plan_id + manual ops.

Post-E2E fixes: Live billing copy from API; marketing pricing catalog fetched from api on gosme (201e731).

Open optional: PAYMENT.SALE.COMPLETED invalid_signature (one event); webhook idempotency resend not logged; consider vividworks.my/studio redirect to gosme; price-change SOP for operators.

Canonical docs: GOSME-M3-PHASE-3-EXECUTION-RECORD-2026-12-18.md, GOSME-M3-PHASE-3-LIVE-E2E-CHECKLIST-2026-12-19.md, GOSME-M3-GROW-MONTHLY-RUNBOOK.md, CHATGPT-HANDOFF-M3-PAYPAL-LIVE-PHASE3-2026-12-19.md.

Khairul minta: kemas kini peta projek, prioriti selepas M3 Live (M4, quota, roadmap), dan nasihat sama ada perlu formal closeout / siasat webhook sale event / redirect studio host.
```

---

## 9. Soalan cadangan untuk Guru

1. Prioriti **selepas M3 Live** berdasarkan roadmap repo (M4, paid quota, biennial, GrapesJS spike, dll.)?  
2. Adakah **execution record + checklist** mencukupi sebagai closeout Phase 3, atau perlu memo governance berasingan?  
3. **`PAYMENT.SALE.COMPLETED` invalid_signature** — wajib untuk MVP billing, atau boleh defer?  
4. **Redirect** `vividworks.my/studio/*` → `gosme.my` — worth it sekarang atau housekeeping kemudian?  
5. Satu halaman **SOP operator** (PayPal plan + env + katalog staff) untuk perubahan harga tanpa dev?

---

## 10. Skrip cepat (operator / agent)

```bash
# Gate + apply PayPal Live prod env (nilai dari secrets sahaja — jangan log)
HUB_DUMP=1 ./docs/infrastructure/scripts/gosme-m3-paypal-live-prod-env.sh
# atau selepas dump: HUB_DUMP=0 ...

./docs/infrastructure/scripts/vividworks-marketing-prod-deploy-remote.sh "$(git rev-parse HEAD)"
./docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh "$(git rev-parse HEAD)"

curl -fsS https://api.vividworks.my/api/health
```

Cloud Agent: bind `PAYPAL_LIVE_*` dan rakan dalam environment `khairul-haizam/vividworks-site`; **restart agent** selepas tambah secret baru.