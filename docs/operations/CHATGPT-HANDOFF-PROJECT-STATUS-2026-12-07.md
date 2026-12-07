# Handoff untuk ChatGPT (Guru) — status projek pasca A6 & housekeeping

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Untuk:** Khairul — salin blok **「Arahan untuk ChatGPT」** di §7 ke chat Guru.  
**Repo:** Origin `khairul-haizam/vividworks-site` (Cursor Cloud Agent); mirror GitHub `haizamk/vividworks-site`  
**Jangan tampal nilai secret dalam chat** — hanya nama pemboleh ubah, host, URL, dan hasil ujian.

**Kemaskini daripada:** [CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md](./CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md) (infrastruktur DB masih sah; §kerja tertangguh di sini diselaraskan).

---

## 1. Ringkasan eksekutif (7 Dis 2026)

| Bidang | Keadaan |
|--------|---------|
| **Marketing prod** | https://vividworks.my — tag `marketing-prod/v2026.12.07.2`; forgot/reset password UI → `https://api.vividworks.my` |
| **Production API** | https://api.vividworks.my — **I1 identity live** (8 migrations pada Central PG); Resend `noreply@mail.vividworks.my`; F1 routes wujud tetapi **belum auth-gated (I3)** |
| **Staging API** | https://api-staging.vividworks.my — I1 E2E proven; F1 **masih invoke awam** (polisi staging) |
| **Database** | Central PG hub `10.77.0.1` — prod + staging cutover selesai; Supabase projek **rollback sahaja** (4M minimum **7 hari** + sign-off owner; monitor mingguan hari **8+** pilihan) |
| **Backup** | Restic → OVH `OVH_S3_BUCKET` (sgp); timer aktif; restore drill staging pernah lulus (sign-off 7 Dec) |
| **Cursor secrets** | Personal: **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD` ada**; tiada `SUPABASE_*` — housekeeping unbind **tidak diperlukan** |
| **CTA marketing** | Pelan free/Starter masih → `/akan-datang` — **tiada** aliran pelanggan penuh |
| **n8n** | W1 published; W2 async **OFF** |

**P0 milestone tutup:** Production I1 (roadmap **A6**) — [I1-A6-PRODUCTION-EXECUTION-2026-12-07.md](../foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md).

---

## 2. Apa itu I2 vs I3 (foundation identity)

Rujukan normatif: [I0-DECISION-RECORD-2026-11-27.md](../foundation-identity/I0-DECISION-RECORD-2026-11-27.md), [FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md](../foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0.1.md), [FOUNDATION-IDENTITY-AUDIT-2026-11-25.md](../FOUNDATION-IDENTITY-AUDIT-2026-11-25.md) §10.

### I2 — Onboarding SaaS (tenant, langganan free, projek)

**Skop data & API (selepas gate owner):**

- Jadual: `tenants`, `tenant_memberships`, `subscriptions` (**`plan_code = free`**, **`status = active`** — **D-PHASE-SUB**), `projects`.
- Aliran: pengguna **sudah I1** (register/login/verify) → langkah **berasingan** (bukan transaksi sama dengan register): cipta **tenant peribadi** + membership `owner` + entitlement free.
- **Cipta projek** hanya jika e-mel **verified** (**D-EMAIL-V**); **tidak** automatik semasa daftar.
- Model ID projek (owner diluluskan — **D-PROJECT-COL**): `project_id` string (F1-compatible, unik global); `public_id` UUID untuk URL awam (jangan dedahkan `project_id` dalam URL).
- Tenant context (**D-TENANT-RES**): kuasa pada **sesi server** / membership, bukan header klien sebagai sumber kebenaran.

**Apa yang I2 belum buat hari ini:** tiada jadual/API onboarding dalam repo production; tiada projek pelanggan dalam DB prod selain F1 legacy.

### I3 — Lindungi F1 AI (`design-generations`)

**Skop:**

- Middleware pada `POST /api/ai/design-generations` (dan laluan berkaitan): **Sanctum auth** + **`verified`** + **pemilik projek** (**D-GEN-AUTH**).
- Unverified atau tiada akses projek → **403**.
- Mengurangkan risiko **invoke awam** (audit: P5 tinggi pada staging/prod sebelum I3).

**Beza utama:**

| | **I2** | **I3** |
|---|--------|--------|
| **Soalan produk** | “Siapa pelanggan SaaS dan projek mereka?” | “Siapa boleh panggil AI untuk projek itu?” |
| **Output** | Tenant, subscription free, rekod `projects` | F1 tidak lagi awam; generation perlu user + projek sah |
| **Bergantung** | I1 siap ✅ | **Praktikalnya perlukan I2** (atau sekurang-kurangnya `projects` + ownership) untuk patuh D-GEN-AUTH |
| **Prod migrate** | Gate berasingan (jangan campur I1) | Gate berasingan; jangan hidupkan tanpa Ujian staging |

---

## 3. Cadangan Cursor (selari dengan konsultasi 30 Nov)

Susunan **praktikal** untuk MVP *“daftar → verify → projek → satu generation → SiteSpec tersimpan”* ([CHATGPT-CONSULT-PROJECT-STATUS-2026-11-30.md](../CHATGPT-CONSULT-PROJECT-STATUS-2026-11-30.md) §“selesaikan projek”):

| Peringkat | Kerja | Kenapa |
|-----------|--------|--------|
| **1** | Pastikan **D-PROJECT-COL** & **D-TENANT-RES** direkod dalam I0/amendment jika masih “OPEN” dalam fail lama | Keputusan owner 30 Nov; elak bina semula semasa I2 |
| **2** | **I2 staging sahaja:** migrasi + API onboarding + `POST` cipta projek (verified only) + PHPUnit/integration | Asas data untuk ownership F1 |
| **3** | **I3 staging:** middleware F1 + test: register → verify → onboard I2 → projek → `design-generations` → callback | Tutup lubang invoke awam; E2E MVP backend |
| **4** | Marketing **staging dulu:** `VITE_SAAS_*` / ganti `/akan-datang` → deep link daftar (I1) + onboarding (I2) — **tanpa** wajib prod I2 | Kurang risiko; selari Coolify preview |
| **5** | **Production I2** hanya dengan checklist + backup + owner gate (sama corak A6) | Jangan `migrate` I2 on vm100 tanpa kelulusan |
| **6** | **Production I3** selepas staging E2E hijau | Lindungi prod F1 |
| **7** | W2 async, renderer, GrapesJS, hosting pelanggan | Luar MVP minimum; gate W2 berasingan |

**I2 dulu, kemudian I3** — bukan pilih salah satu untuk jangka panjang. I3 tanpa I2 hanya “login required” tanpa model projek yang betul; I2 tanpa I3 masih biarkan F1 terbuka (risiko abuse).

**Jangan** buka CTA daftar awam marketing prod sebelum gate produk eksplisit (A6 sudah tutup **API** I1; CTA awam ialah gate kedua).

---

## 4. Kerja infrastruktur (selari handoff 5 Dis — status kini)

| # | Item (handoff lama) | Status 7 Dis 2026 |
|---|---------------------|-------------------|
| 4M hari 1–7 + post-A6 | ✅ Log + owner sign-off minimum |
| 4M hari 8+ mingguan | 🔄 Owner opt-in; hari **8** logged 23:45 MYT |
| Merge PR Phase 4 docs | ✅ On `main` |
| Restic restore drill | ✅ Direkod dalam owner sign-off; ulang pilihan sebelum Supabase execute |
| Cursor unbind `SUPABASE_*` | ✅ Tiada dalam Personal secrets |
| Supabase decommission **execute** | ⏳ **Gated** — [4M sign-off review](../infrastructure/CENTRAL-POSTGRESQL-4M-SIGNOFF-REVIEW-2026-12-07.md); jangan padam projek |
| Production I1 | ✅ **A6 complete** |
| Production I2/I3 | ❌ Not implemented |

Ops berterusan: `bash docs/infrastructure/scripts/run-centralpg-4m-check.sh --suggest-row N` (~mingguan jika mahu).

---

## 5. Fail wajib baca (Guru)

| Fail | Tujuan |
|------|--------|
| [PROJECT-COMPLETION-ROADMAP-2026-11-30.md](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md) | Fasa A–E |
| [WORKFLOW-FREE-PLAN-TO-WEBSITE.md](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md) | Aliran sasaran vs semasa |
| [PRODUCTION-READINESS-AUDIT-2026-11-30.md](../PRODUCTION-READINESS-AUDIT-2026-11-30.md) | Amendment P0 complete; I2/I3 NOT IMPLEMENTED |
| [CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md](../infrastructure/CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md) | Post-4M policy |
| [I1-A6-PRODUCTION-EXECUTION-2026-12-07.md](../foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md) | Bukti I1 prod |

---

## 6. Senarai semak “hijau” produk (selepas I2+I3 staging)

1. Staging: user baru → verify e-mel → onboarding I2 → satu projek.
2. Staging: `POST design-generations` **403** tanpa token / tanpa verify / projek orang lain.
3. Staging: satu generation berjaya → callback → SiteSpec dalam DB.
4. F1 PHPUnit suite kekal hijau.
5. Prod: **belum** migrate I2/I3 sehingga owner lulus gate + backup.

---

## 7. Blok salin-tampal: Arahan untuk ChatGPT

```text
Konteks VividWorks (7 Dis 2026 MYT):

- Marketing prod: https://vividworks.my (marketing-prod/v2026.12.07.2). CTA free masih /akan-datang.
- API prod: https://api.vividworks.my — Central PG, 8 migrations, I1 (register/login/verify/forgot/reset) LIVE dengan Resend. F1 masih BELUM auth-gated (I3 belum).
- API staging: I1 E2E OK; F1 masih invoke awam (polisi staging).
- DB: Central PG hub 10.77.0.1; Supabase hanya rollback; 4M minimum complete; optional weekly monitor day 8+.
- P0 "Production I1" CLOSED (A6). Seterusnya produk: I2 (tenant + subscription free + projects) kemudian I3 (guard design-generations).

Fail utama: docs/operations/CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md

Tugas untuk Khairul:
1. Terangkan I2 vs I3 dalam bahasa mudah dan sahkan susunan: I2 staging → I3 staging → E2E MVP → barulah pertimbang prod gates.
2. Kaji sama ada marketing perlu deep-link I1 sahaja dulu atau tunggu I2 staging sebelum ganti /akan-datang (selari WORKFLOW v1.2).
3. Senaraikan risiko jika I3 didahulukan tanpa projects/ownership (D-GEN-AUTH).
4. Cadangkan kriteria gate Production I2 (backup, migrate scope, inbox test, apa TIDAK dimigrate).
5. Bezakan MVP backend (SiteSpec tersimpan) vs produk penuh (W2, renderer, GrapesJS, hosting).
6. Ops: sahkan bila selamat execute Supabase decommission vs kekal rollback (rujuk 4M sign-off worksheet).

Keputusan owner sedia ada: D-ONBOARD-PHASE (I1≠I2), D-PHASE-SUB (free entitlement dalam I2), D-PROJECT-COL & D-TENANT-RES diluluskan dalam audit 30 Nov — semak I0 doc untuk formal amendment jika masih OPEN.

Jangan minta password/API key. Rujuk nama secret sahaja (VIVIDWORKS_STAGING_POSTGRES_PASSWORD, CURSOR_VM100_SSH_*, dll.).
```

---

## 8. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-07 23:50 | Initial post-A6 + housekeeping; I2/I3 cadangan; blok Guru |

**Prepared by:** Cursor Cloud Agent — dokumentasi; tiada prod I2/I3 migrate dalam skop fail ini.