# GOSME D2 — FINAL BACKUP RETENTION & IDENTITY INTEGRITY

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `00d488e` (HEAD sebelum laporan ini: `8426e32`)
- **Skop:** Pemindahan salinan backup tahan lama (tanpa memadam/memindahkan asal), pengesahan SHA-256 & kebolehbacaan pasca-salinan, pengesahan restore daripada salinan tahan lama, normalisasi UTC bagi `email_verified_at` untuk kesemua user ID, serta validasi akhir.
- **Status Akhir:** **`FINAL BACKUP RETAINED — USER IDENTITY INTEGRITY VERIFIED`**

---

## A. Durable Backup Retention

Lokasi simpanan tahan lama yang digunakan: **`ag-centralpg:/var/backups/vividworks-central-pg/gosme-d2-demo-reset-20261224/`** (`drwx------ root:root`, ruang tersedia `67G`).

| Fail Backup | Sumber Asal (Kekal Intact) | Salinan Tahan Lama (`chmod 600`, `root:root`) | Saiz (B) | SHA-256 Sumber = Salinan | Kebolehbacaan Pasca-Salinan | Status |
|---|---|---|---:|---|---|---|
| Production PostgreSQL dump | `ag-centralpg:/tmp/gosme-reset-backup-20261224/vividworks_production_db.dump` | `/var/backups/vividworks-central-pg/gosme-d2-demo-reset-20261224/vividworks_production_db.dump` | `168,976` | `e263bebdcaca2ede8e83692a56e8296246b5dc41b5e3680080cb3817ed66a03d` (**MATCH**) | `pg_restore --list` → **`201`** entri; restore terasing **`PROD_DURABLE_RESTORE_OK=YES`** | **PASS** |
| Staging PostgreSQL dump | `ag-centralpg:/tmp/gosme-reset-backup-20261224/vividworks_staging_db.dump` | `/var/backups/vividworks-central-pg/gosme-d2-demo-reset-20261224/vividworks_staging_db.dump` | `234,632` | `ebfea33eb561688ef234bb727aed5e848ffbe0c1846c1ce0b32168ce68162583` (**MATCH**) | `pg_restore --list` → **`178`** entri; restore terasing **`STAG_DURABLE_RESTORE_OK=YES`** | **PASS** |
| Cloudflare KV & R2 metadata snapshot | `scratch/gosme-reset-backup-20261224/cf_kv_r2_snapshot.json` | `/var/backups/vividworks-central-pg/gosme-d2-demo-reset-20261224/cf_kv_r2_snapshot.json` | `14,918` | `3b390886d461164f5e356dc591181d249ebb185f39b3f14a1242c94c2c47d083` (**MATCH**) | JSON sah: `KV_PROD=5`, `KV_STAG=3`, `R2_PROD_META=66`, `R2_STAG_META=12` | **PASS** |

> **Nota Penting R2 Binary Backup:**
> `cf_kv_r2_snapshot.json` hanya mengandungi **nilai KV** dan **metadata/inventori kunci R2** (`key`, `size`, `last_modified`), **bukan** kandungan binari fail R2.
> **Pelan Berasingan (jika backup binari R2 diperlukan pada masa hadapan):** Gunakan bucket backup berasingan terenkripsi dengan `rclone sync` / Cloudflare R2 replication berjadual (read-only ke bucket sasaran, retention 30–90 hari) selepas skop dan kelulusan pemilik berasingan diperoleh. Tiada salinan atau pemadaman R2 dilakukan dalam tugasan ini.

---

## B. UTC-Normalized `email_verified_at` Verification (Production & Staging)

Salinan tahan lama `.dump` dipulihkan ke kontainer terasing **`d2-ts-verify-pg`** (`postgres:17-alpine`, tiada host port binding), lalu dibandingkan dengan DB live (`ag-centralpg`) menggunakan normalisasi UTC & epoch sebenar:

```sql
SELECT
  id::text,
  CASE WHEN email_verified_at IS NULL THEN 'NULL'
       ELSE to_char(email_verified_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') END,
  CASE WHEN email_verified_at IS NULL THEN 'NULL'
       ELSE EXTRACT(EPOCH FROM email_verified_at)::text END
FROM users
ORDER BY id;
```

| Database | Bilangan User ID | `NULL` (Backup / Live) | Non-`NULL` (Backup / Live) | SHA-256 Output UTC (Backup = Live) | `diff -u` | Status |
|---|---:|---:|---:|---|---|---|
| `vividworks_production_db` | **`4 / 4`** | `1 / 1` | `3 / 3` | `06eca7479b41ea558f4f5a5d0b18aba2aa7c98511e51ba40cabf8228bdeb8ac7` (**EXACT MATCH**) | **`0` baris beza** (`PROD_TS_EXACT_MATCH=YES`) | **PASS** |
| `vividworks_staging_db` | **`79 / 79`** | `33 / 33` | `46 / 46` | `0127677cbba8f896663bd2cc39fece367fdf4bfa57e6da2f6b91f913f283435e` (**EXACT MATCH**) | **`0` baris beza** (`STAG_TS_EXACT_MATCH=YES`) | **PASS** |

- Semua perbezaan `users_verified_md5` yang dicatat dalam laporan `8426e32` **disahkan sepenuhnya** berpunca daripada format teks zon waktu (`+00` vs `+08`) sahaja — **100% nilai masa sebenar dan status `NULL` adalah identik**.
- Kontainer sementara `d2-ts-verify-pg` telah dipadam (`LEFTOVER_CONTAINERS=NONE`).

---

## C. Final Validation

| Semakan | Keputusan | Bukti |
|---|---|---|
| User accounts & usernames/identiti login dikekalkan | **PASS** | Prod `4/4` & Staging `79/79` (semua dimensi `id`, `name`, `email`, `account_status`, `remember_token`, `memberships`, `pat` exact match; lihat `8426e32` + §B di atas) |
| Password hashes kekal sama | **PASS** | `users_pw_md5` exact match (tiada hash mentah dipaparkan) |
| `ayamkhairul.gosme.my` | **PASS** | `HTTP/2 404` |
| `ayamsegar.gosme.my` | **PASS** | `HTTP/2 404` |
| `vividworks.gosme.my` | **PASS** | `HTTP/2 404` |
| `prod-a6-test.gosme.my` | **PASS** | `HTTP/2 404` |
| `prod-i12-gate-20261214t124016z.gosme.my` | **PASS** | `HTTP/2 404` |
| `demo-spae2e-demo.gosme.my` | **PASS** | `HTTP/2 404` |
| `spae2e-demo.gosme.my` | **PASS** | `HTTP/2 404` |
| `https://gosme.my/` | **PASS** | `HTTP/2 200` |
| `https://app.gosme.my/` | **PASS** | `HTTP/2 200` |
| `https://www.gosme.my/` | **PASS** | `HTTP/2 301 → https://gosme.my/` |
| `HOSTING_USAGE_SCHEDULER_ENABLED` | **PASS** | `false` (`laravel/config/hosting-usage.php:11`) |
| `HOSTING_USAGE_ENFORCEMENT_ENABLED` | **PASS** | `false` (`laravel/config/hosting-usage.php:17`) |
| `HOSTING_USAGE_BANDWIDTH_ENABLED` | **PASS** | `false` (`laravel/config/hosting-usage.php:23`) |
| `HOSTING_USAGE_BANDWIDTH_SOURCE` | **PASS** | `none` (`laravel/config/hosting-usage.php:29`) |
| Tiada perubahan aplikasi, DB, atau Cloudflare | **PASS** | Laporan dokumentasi sahaja; 6 fail untracked di `laravel/` tidak disentuh |

---

**`FINAL BACKUP RETAINED — USER IDENTITY INTEGRITY VERIFIED`**
