# GOSME Phase K — K-Gate 0 Owner Decision Register

| Medan | Nilai |
|---|---|
| **Document ID** | `GOSME-PHASE-K-GATE-0-OWNER-DECISION-REGISTER` |
| **Tarikh Rekod** | `2026-12-26T05:00:00Z` UTC (`26 Disember 2026, 13:00 MYT`) |
| **Repository** | `haizamk/vividworks-site` |
| **Baseline Branch / HEAD** | `redesign/gosme-admin-control-center` @ `0b9fc04314447892ca649f7ef820ca9bf12ef6ea` |
| **Working Branch** | `hardening/gosme-phase-k` |
| **Rujukan K-Gate 1** | `GOSME_Phase_K_Gate_1_Final_Assessment_Report.pdf` & [GOSME-PHASE-K-GATE-1-FINAL-ASSESSMENT-REPORT.md](./GOSME-PHASE-K-GATE-1-FINAL-ASSESSMENT-REPORT.md) |

---

## 1. K-Gate 1 Continuation Authorization

- **Status Teknikal K-Gate 1:** **`READY` (`5/5 VERIFIED` — dengan kekangan perlindungan penuh `U-04`)**.
- **Pemisahan `READY` vs Formal `APPROVED`:** Arahan induk pemilik bertarikh `2026-12-26` memberi kuasa penerusan (*authorization to proceed*) dari K-Gate 1 → K-Gate 0 → Phase K Hardening (`F1`–`F7`) → Laporan Akhir. **Tiada tandatangan formal `APPROVED` direka atau dipalsukan** dalam rekod ini.
- **Bukti K-Gate 1 Yang Dikekalkan:**
  - `U-01`: `VERIFIED` (14-day Nginx archive `sudo zgrep`, `17/17` HTTP `404`, `0` HTTP `200`/`401` — menggantikan waiver Option B terdahulu).
  - `U-02`: `VERIFIED` (Owner GitHub Secrets/Variables screenshots + Cursor Cloud tidak aktif).
  - `U-03`: `VERIFIED` (Owner attestation + n8n/YAML/cron bersih).
  - `U-04`: `VERIFIED` (**Owner Protected — Retain As-Is**; semua sumber Coolify dikekalkan tanpa perubahan).
  - `U-05`: `VERIFIED` (`SEPARATE STORAGE`, data ujian sintetik, `0` prod).

---

## 2. Rekod Keputusan Pemilik K-Gate 0 (`OQ-5`, `OQ-6`, `OQ-7`, `OQ-9`)

> **Nota Sumber Sejarah (`OQ-9`):** Draf terdahulu [GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md](./GOSME-PHASE-K-OWNER-DECISION-PACKAGE-v1.0.md) (`16 Disember 2026`, `main @ d88ad81`) pernah mencatatkan draf `7-year retention` (`OQ-9a`). Fail sejarah tersebut **tidak diubah** bagi mengekalkan jejak audit asal; arahan rasmi pemilik bertarikh **`2026-12-26`** menetapkan dasar muktamad di bawah bagi **12 bulan aktif + arkib disulitkan baca-sahaja + tiada purge automatik + runbook DSAR manual**.

| ID | Tajuk | Keputusan Rasmi Pemilik (`2026-12-26`) | Pengesahan Kod Semasa | Jurang / Tindakan |
|---|---|---|---|---|
| **OQ-5** | Staff Domain Allowlist | **`OPTION A`** — Tiada allowlist domain e-mel staf. Mana-mana pengguna aktif & e-mel disahkan boleh dipautkan sebagai `platform_staff` oleh `SUPER_ADMIN` (mengekalkan semakan role & permission). | **`ALIGNED`**: `PlatformStaffService::createStaff()` & `assertUserEligibleForStaffLink()` menyemak `email_verified_at !== null` & `account_status === 'active'`, tanpa sekatan domain (selari dengan bootstrap `vpsrush@gmail.com`). | Tiada perubahan kod diperlukan. |
| **OQ-6** | Staff 2FA Requirement | **`OPTION A`** — Tangguh 2FA staf untuk Phase K MVP. Utamakan TTL token pendek, audit login/logout, dan rate limiting ketat. **Jangan** perkenalkan 2FA mandatori secara senyap. | **`ALIGNED`**: Tiada 2FA mandatori diperkenalkan. Keutamaan MVP dilaksanakan melalui **`F3`** (rate limit berasingan), **`F4`** (TTL token `12` jam), dan **`F5`** (audit login/logout/gagal). | 2FA ditangguhkan ke fasa peningkatan akan datang. |
| **OQ-7** | Staff Deletion Policy | **Soft deactivation sahaja.** Operasi biasa tidak boleh memadam rekod `platform_staff` secara fizikal; kekalkan integriti foreign key dan sejarah audit. | **`ALIGNED`**: `PlatformStaffService::attemptDeleteStaff()` menyekat `DELETE` (`403` + audit bagi `SUPER_ADMIN` terlindung; `422` bagi staf biasa, mengarahkan ke `deactivate`). `platform_audit_events.actor_user_id` menggunakan `restrictOnDelete()`. | Tiada perubahan kod diperlukan. |
| **OQ-9** | Audit Retention & DSAR | **12 bulan aktif** → arkib rekod lebih lama ke storan **disulitkan baca-sahaja** sebelum sebarang pruning. **Tiada purge automatik.** Pengendalian **DSAR** mengikut runbook manual yang diluluskan pemilik. **Tiada pemadaman data audit sejarah dalam fasa ini.** | **`ALIGNED`**: `PlatformAuditEvent` bersifat append-only (`updating()`/`deleting()` mengembalikan `false`); tiada job purge automatik wujud; tiada data sejarah dipadamkan. | Arkib luar talian 12-bulan & automasi pruning kekal **belum dibenarkan** (tugasan kejuruteraan/ops berasingan akan datang). |

---

## 3. Rangka Runbook Manual — Arkib Audit 12-Bulan & DSAR (`OQ-9`)

1. **Arkib Berkala (Manual / Diluluskan Pemilik Sahaja):**
   - Kenal pasti rekod `platform_audit_events` dengan `created_at < now() - interval '12 months'`.
   - Eksport dalam mod read-only kepada format JSONL/CSV yang disulitkan (`age` / `gpg` / S3 SSE-KMS) dan simpan di storan read-only berversi.
   - Sahkan jumlah baris & SHA-256 checksum arkib sebelum sebarang keputusan pruning berasingan diluluskan pemilik.
2. **Pengendalian DSAR Manual (Owner-Approved):**
   - Sahkan identiti pemohon melalui proses sokongan rasmi.
   - Semak data berkaitan dalam `inquiries` & `users` (bukan memadam rekod akauntabiliti dalam `platform_audit_events`).
   - Sebarang pemadaman atau penyamaran (*pseudonymization*) memerlukan kelulusan bertulis pemilik dan direkodkan dalam log operasi.

---

## 4. Had Kuasa & Pengesahan

- Tiada `ADMIN_TOKEN` dibuang atau ditamatkan dalam K-Gate 0.
- Tiada perubahan pada Coolify, DB produksi/staging, DNS, atau persekitaran hosting.
- Tiada push, merge, atau deployment dilakukan.
