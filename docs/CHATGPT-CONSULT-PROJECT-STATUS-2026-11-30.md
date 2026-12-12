# Konsultasi ChatGPT — VividWorks (status & soalan)

**Tarikh:** 30 November 2026  
**Guna:** salin **Konteks** + soalan pilihan ke ChatGPT untuk keputusan produk / seni bina.

**Kemaskini 7 Dis 2026:** Status semasa + blok Guru baharu — [CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md](operations/CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md). Banyak soalan §A–C (password reset, prod I1) sudah selesai; fokus seterusnya **I2 → I3 staging E2E**.

---

## Konteks (paste ke ChatGPT)

```text
Projek: VividWorks (repo khairul-haizam/vividworks-site).

Marketing PRODUCTION: https://vividworks.my — tag marketing-prod/v2026.11.30.1, MKT-04 COMPLETE, MKT-05 ops, MKT-06 dual Traefik Host (apex + candidate sslip.io, build sama).

Staging Laravel API: https://api-staging.vividworks.my — F1 design-generations + I1 auth (register, login, verify e-mail Resend, Sanctum). I1 staging E2E verified 2026-11-30 (register → verify → email_verified true). F1 masih tidak auth-gated.

n8n W1 design agent published; W2 async OFF. Tiada aliran pelanggan marketing → daftar → AI → website live. Marketing CTA masih /akan-datang.

Dokumen: docs/PROJECT-COMPLETION-ROADMAP-2026-11-30.md, docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md v1.2, foundation-identity/I0-DECISION-RECORD-2026-11-27.md (D-PROJECT-COL, D-TENANT-RES masih OPEN).

Saya (Khairul) mahu keputusan praktikal untuk melengkapkan MVP free → website tanpa over-engineer.
```

---

## Soalan untuk ChatGPT

### A. Keputusan I2 (blocking)

1. **D-PROJECT-COL:** Untuk VividWorks, patutkah lajur projek luaran ialah `project_id` (F1 existing) atau `public_id` UUID berasingan? Apakah implikasi pada n8n callback, `design-generations`, dan URL pelanggan?

2. **D-TENANT-RES:** Mekanisme tenant untuk MVP (satu user = satu tenant peribadi dulu): header `X-Tenant-Id`, subdomain, atau default single-tenant dalam session? Apakah risiko keselamatan dan kos migrasi?

3. Adakah **I2** (tenant + subscription free) perlu sebelum marketing ganti `/akan-datang`, atau boleh “deep link” ke halaman daftar yang hanya panggil I1 tanpa tenant?

### B. Marketing ↔ SaaS

4. URL minimum untuk **`VITE_SAAS_REGISTER_URL`** / login / editor pada fasa seterusnya — staging sahaja dulu (`app-staging…`) atau terus production? Apakah yang selari dengan Coolify/stitch?

5. UX `/akan-datang`: halaman statik interim vs redirect terus ke SPA SaaS — apa cadangan untuk pelan Starter RM0 tanpa editor GrapesJS lagi?

6. Sambungan **inquiry marketing** → e-mel `support@vividworks.my` (Resend) — guna workflow marketing Express atau Laravel foundation dulu?

### C. Identity & keselamatan

7. Supabase staging: jadual I1 (`users`, `password_reset_tokens`, `personal_access_tokens`) **RLS disabled**. Patutkah enable RLS sebelum production I1, dan polisi minimum jika Laravel satu-satunya klien?

8. Password reset I1: prioriti berbanding I2, dan patutkah sama domain e-mel seperti verify (`noreply@mail.staging.vividworks.my`)?

### D. AI / n8n

9. Urutan terbitkan: **W1 sync** untuk demo internal vs **W2 async** untuk produk — bila W2 selamat diterbitkan mengikut doc F1 (22 Nov)?

10. Gate **F1 + middleware `verified`**: bila design-generations hanya untuk user verified — sebelum atau selepas cipta projek I2?

### E. Prioriti & definisi “siap”

11. Susun semula fasa dalam `PROJECT-COMPLETION-ROADMAP`: apa **MVP 90 hari** vs **produk penuh** (renderer, hosting pelanggan, GrapesJS)?

12. Apakah satu **risiko utama** yang saya mungkin abaikan antara status hari ini dan MVP?

---

## Apa Cursor agent dah buat (ringkasan)

| Trek | Kerja |
|------|--------|
| **MKT-04** | Tutup COMPLETE; checklist & handoff |
| **MKT-05** | Restart volume; dual-tag; docs |
| **MKT-06** | Dual `Host()` apex+candidate; tag `v2026.11.30.1`; deploy apex |
| **PR #15–16** | Merge; #14 ditutup |
| **Foundation** | I1 PHPUnit 4/4; staging register/login/verify/Resend E2E |
| **Docs** | Roadmap projek; WORKFLOW v1.2; I1-STAGING-VERIFY dikemas kini |

**Canonical prod:** `vividworks.my` + candidate sslip.io (SHA sama), `support@vividworks.my`.

---

## Apa yang perlu untuk “selesaikan projek” (urutan cadangan)

| Fasa | Kerja | Tanggungjawab |
|------|--------|----------------|
| **1** | Jawab D-PROJECT-COL, D-TENANT-RES; kemas kini I0 record | **Khairul + ChatGPT** |
| **2** | Password reset I1; (pilihan) RLS policy | Engineering |
| **3** | URL SaaS staging + `VITE_SAAS_*` + ganti `/akan-datang` | Engineering + ops |
| **4** | I2 migrate staging: tenant, subscription free, project selepas verify | Engineering |
| **5** | F1 `verified` gate + E2E staging: register → generation → callback | Engineering |
| **6** | W2 / renderer / hosting / editor | Produk + infra (luar minimum) |
| **7** | Production Identity + `api.vividworks.my` | Gate + backup |

**Definisi MVP siap:** pelawat prod boleh daftar (staging/prod API), verify e-mel, cipta projek, satu design generation berjaya hingga SiteSpec tersimpan — walaupun tiada renderer awam lagi.

---

*Selepas jawapan ChatGPT, kemas kini `I0-DECISION-RECORD` dan beri arahan agent untuk fasa 2–3.*