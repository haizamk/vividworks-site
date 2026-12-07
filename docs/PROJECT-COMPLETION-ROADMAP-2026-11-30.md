# VividWorks — peta kerja menyiapkan projek

**Tarikh:** 30 November 2026  
**Skop:** dari **marketing live** → **aliran free → website** (rujuk `WORKFLOW-FREE-PLAN-TO-WEBSITE.md`)

---

## Sudah

- Marketing production `https://vividworks.my` (tag `marketing-prod/v2026.12.07.2`, MKT-04–06; I1 reset UI A6 G8)
- Production I1 identity on `api.vividworks.my` (A6 **complete** 7 Dec 2026)
- Laravel F1 + staging API; n8n W1; I1 API + jadual `users` pada staging
- Resend transport smoke (A4.57, 2026-11-27)

---

## Fasa A — Foundation I1 (staging lengkap)

| # | Kerja | Status |
|---|--------|--------|
| A1 | Register + login + verify staging E2E | ✅ 2026-11-30 — `I1-STAGING-VERIFY-2026-11-30.md` |
| A2 | Inbox **delivered** ke domain sebenar (bukan `.invalid`) | ✅ 2026-12-06 — reset staging E2E; `I1-A2-PASSWORD-RESET-DELIVERY-2026-12-06.md` |
| A3 | Backup DB sebelum ujian migrate lanjut | ⏳ ops |
| A4 | RLS role staging dokumentasi | ⏳ ops |
| A5 | Password reset (kod) | ✅ 2026-12-05 — `I1-PASSWORD-RESET-A5-2026-12-05.md` |
| A6 | Production I1 | ✅ 7 Dec 2026 — migrate, Resend, marketing reset UI, owner E2E ([execution](./foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md)) |

---

## Fasa B — Keputusan owner (I2)

- **D-PROJECT-COL**, **D-TENANT-RES** (`I0-DECISION-RECORD-2026-11-27.md`)

---

## Fasa C — I2 onboarding

- Tenant peribadi, subscription free, project selepas e-mel verified
- Gate F1 dengan middleware `verified`

---

## Fasa D — Produk & marketing

- Ganti `/akan-datang`; `VITE_SAAS_*` → Laravel/SaaS
- E2E: register → project → design-generations → n8n → callback
- W2 publish (kelulusan); renderer; GrapesJS; hosting pelanggan
- `api.vividworks.my` production

---

## Fasa E — Ops & produk

- Inquiry e-mel automatik (marketing Resend)
- CF hardening (pilihan)
- Monitoring, backup prod platform

**Definisi “MVP siap”:** A1–A2 + D (sambungan marketing + E2E staging AI). **Produk penuh:** B–E.