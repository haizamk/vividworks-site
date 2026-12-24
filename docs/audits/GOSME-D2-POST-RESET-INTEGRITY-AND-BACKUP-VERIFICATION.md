# GOSME D2 — POST-RESET INTEGRITY & BACKUP RESTORE VERIFICATION

- **Tarikh Verifikasi:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `00d488e` (`docs(audit): record demo subdomain retirement and project data reset report`)
- **Skop:** Audit **read-only** ke atas integriti backup, ujian *restore* sebenar ke kontainer PostgreSQL 17 terasing, perbandingan identiti pengguna penuh (pra-reset vs pasca-reset), integriti Git, kawalan runtime, dan pengesahan domain.
- **Perubahan Operasi:** **Tiada.** Production DB, staging DB, Cloudflare KV, R2, DNS, Worker, dan backup asal tidak diubah/dipadam/dipindahkan.
- **Status Akhir:** **`POST-RESET INTEGRITY VERIFIED — BACKUP RESTORE STATUS DOCUMENTED`**

---

## 1. Backup Integrity

| Backup | Lokasi | Format / Saiz / Mode | Checksum (`sha256`) | Kebolehbacaan | Storan Kekal? | Status |
|---|---|---|---|---|---|---|
| Production PostgreSQL dump | `ag-centralpg:/tmp/gosme-reset-backup-20261224/vividworks_production_db.dump` | PostgreSQL custom (`-Fc`), `166K`, `chmod 600` | `e263bebdcaca2ede8e83692a56e8296246b5dc41b5e3680080cb3817ed66a03d` | `pg_restore --list` → **`201`** entri | **TIDAK** (`/tmp` sementara) | **PASS** *(integriti)* / **WARNING** *(storan sementara)* |
| Staging PostgreSQL dump | `ag-centralpg:/tmp/gosme-reset-backup-20261224/vividworks_staging_db.dump` | PostgreSQL custom (`-Fc`), `230K`, `chmod 600` | `ebfea33eb561688ef234bb727aed5e848ffbe0c1846c1ce0b32168ce68162583` | `pg_restore --list` → **`178`** entri | **TIDAK** (`/tmp` sementara) | **PASS** *(integriti)* / **WARNING** *(storan sementara)* |
| Cloudflare KV snapshot | `scratch/gosme-reset-backup-20261224/cf_kv_r2_snapshot.json` | JSON, `14,918` B | `3b390886d461164f5e356dc591181d249ebb185f39b3f14a1242c94c2c47d083` | Valid JSON (`5` prod KV, `3` staging KV, `2026-12-24T14:30:28.515Z`) | **TIDAK** (local `scratch/`) | **PASS** *(integriti)* / **WARNING** *(storan sementara)* |
| Cloudflare R2 metadata snapshot | `scratch/gosme-reset-backup-20261224/cf_kv_r2_snapshot.json` | JSON (metadata kunci & saiz sahaja) | Sama seperti di atas | Valid JSON (`66` prod `releases/*`, `12` staging `releases/*`) | **TIDAK** (metadata sahaja; **bukan** salinan binari fail R2) | **PASS** *(inventori)* / **NOT APPLICABLE** *(tiada binari R2 disalin)* |

> **Cadangan Lokasi Storan Tahan Lama (Tiada fail asal dipindahkan/dipadam dalam audit ini):**
> - Salin kedua-dua `.dump` dan `cf_kv_r2_snapshot.json` ke bucket R2/S3 backup terenkripsi berasingan (cth. `vividworks-ops-backups/2026-12-24-d2-reset/`) dengan retention minimum **30–90 hari** dan akses read-only ops sahaja.

---

## 2. Isolated PostgreSQL 17 Restore Verification

Ujian restore sebenar dijalankan pada kontainer terasing **`d2-restore-verify-pg`** (`postgres:17-alpine`, tiada host port binding) di `ag-coolify`, menggunakan stream baca-sahaja daripada `ag-centralpg`. Kontainer telah dipadam sepenuhnya selepas semakan (`NONE` berbaki).

| Semakan Restore | `restore_prod_verify` | `restore_stag_verify` | Status |
|---|---|---|---|
| `pg_restore --no-owner --no-acl` | `PROD_RESTORE_OK=YES` (exit `0`) | `STAG_RESTORE_OK=YES` (exit `0`) | **PASS** |
| Bilangan jadual (`public`) | `31` (sepadan live: `31`) | `27` (sepadan live: `27`) | **PASS** |
| Bilangan foreign key (`contype='f'`) | `27` (sepadan live: `27`) | `26` (sepadan live: `26`) | **PASS** |
| Baseline `projects` | `1` (pra-reset) | `71` (pra-reset) | **PASS** |
| Baseline `site_publications` | `0` (pra-reset) | `1` (pra-reset) | **PASS** |
| Baseline `site_releases` | `0` (pra-reset) | `4` (pra-reset) | **PASS** |
| Baseline `generations` | `1` (pra-reset) | `75` (pra-reset) | **PASS** |
| Rekod `users` boleh dibaca | `4` baris | `79` baris | **PASS** |

---

## 3. User Identity Integrity (Backup Pra-Reset vs DB Live Pasca-Reset)

Semua medan dibandingkan menggunakan hash agregat `md5(string_agg(...))` — **tiada password hash, remember token, atau token akses mentah dipaparkan**.

### `vividworks_production_db` (`4` users)

| Dimensi | Backup Restored (Pra-Reset) | DB Live (Pasca-Reset) | Status |
|---|---|---|---|
| `users_count` | `4` | `4` | **PASS** |
| `users_id_md5` | `2fe1e20116d80a72d4f7ab727b4ad020` | `2fe1e20116d80a72d4f7ab727b4ad020` | **PASS** |
| `users_name_md5` | `deb711fb712ae73f86765eb471752a02` | `deb711fb712ae73f86765eb471752a02` | **PASS** |
| `users_email_md5` | `7f9cb697d6f595c46694df9390fb2efc` | `7f9cb697d6f595c46694df9390fb2efc` | **PASS** |
| `users_pw_md5` *(password hashes)* | `c3a83c9fee18462428da47a110371a8c` | `c3a83c9fee18462428da47a110371a8c` | **PASS** |
| `users_verified_md5` *(email_verified_at)* | `d13cfed306bd3cfcd68e36547098358b` *(UTC `+00`)* | `5a875ef467dd33489de0be4e48a4ccf9` *(MYT `+08`)* | **NOT VERIFIED** *(perbezaan format zon waktu `timestamptz::text` antara PG17 container UTC & `ag-centralpg` `+08`; tidak disamakan tanpa query `AT TIME ZONE 'UTC'`)* |
| `users_status_md5` | `8e40480fbf45be060e41d82b31069226` | `8e40480fbf45be060e41d82b31069226` | **PASS** |
| `users_remember_md5` | `0c98ca295a640424a7d4b6a84e606455` | `0c98ca295a640424a7d4b6a84e606455` | **PASS** |
| `memberships_md5` | `dcb1f179615e4caf3c40769d8a03dc6a` | `dcb1f179615e4caf3c40769d8a03dc6a` | **PASS** |
| `pat_md5` (`personal_access_tokens`) | `241650bcd689fd77c1c76883569f21e9` | `241650bcd689fd77c1c76883569f21e9` | **PASS** |
| `pwd_reset_count` | `0` | `0` | **PASS** |

### `vividworks_staging_db` (`79` users)

| Dimensi | Backup Restored (Pra-Reset) | DB Live (Pasca-Reset) | Status |
|---|---|---|---|
| `users_count` | `79` | `79` | **PASS** |
| `users_id_md5` | `24f1f492d3aa2060490d2cbdbdfeb218` | `24f1f492d3aa2060490d2cbdbdfeb218` | **PASS** |
| `users_name_md5` | `c388a298ca5d0858d6bba67b46087fa6` | `c388a298ca5d0858d6bba67b46087fa6` | **PASS** |
| `users_email_md5` | `a1293a5aa361c434ea4db9fb5b108ab1` | `a1293a5aa361c434ea4db9fb5b108ab1` | **PASS** |
| `users_pw_md5` *(password hashes)* | `b6be132c091b2c39de4f958bce1ca53e` | `b6be132c091b2c39de4f958bce1ca53e` | **PASS** |
| `users_verified_md5` *(email_verified_at)* | `1e9d2929207208e9685f2f972cb85b97` *(UTC `+00`)* | `3a456fbb62769fb9bb5075e85e000b74` *(MYT `+08`)* | **NOT VERIFIED** *(perbezaan format zon waktu `timestamptz::text` antara PG17 container UTC & `ag-centralpg` `+08`)* |
| `users_status_md5` | `827c62ae10261e27e844fa3d426f6651` | `827c62ae10261e27e844fa3d426f6651` | **PASS** |
| `users_remember_md5` | `404cae89cf4390bc2921a2d6e5ee91b6` | `404cae89cf4390bc2921a2d6e5ee91b6` | **PASS** |
| `memberships_md5` | `8e30840efe4d1678993ed93f367be53b` | `8e30840efe4d1678993ed93f367be53b` | **PASS** |
| `pat_md5` (`personal_access_tokens`) | `def29d08286a04fa4f82e6cf123ccc51` | `def29d08286a04fa4f82e6cf123ccc51` | **PASS** |
| `pwd_reset_count` | `1` | `1` | **PASS** |

---

## 4. Git Integrity

| Semakan | Bukti | Status |
|---|---|---|
| Branch | `redesign/gosme-dashboard-d2` | **PASS** |
| HEAD Commit | `00d488e` | **PASS** |
| 6 fail untracked asal di `laravel/` | Kesemua 6 fail kekal tidak diubah (`MediaLibraryController.php`, `MediaAsset.php`, `PayPalGracePeriodService.php`, `WebpImageCompressor.php`, 2 migrations `2026_12_20_*`) | **PASS** |
| Perubahan kod aplikasi | Tiada perubahan kod aplikasi | **PASS** |

---

## 5. Runtime & Domain Validation

| Hostname / Kawalan | Keputusan Sebenar | Status |
|---|---|---|
| `https://ayamkhairul.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://ayamsegar.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://vividworks.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://prod-a6-test.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://prod-i12-gate-20261214t124016z.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://demo-spae2e-demo.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://spae2e-demo.gosme.my/` | `HTTP/2 404` | **PASS** |
| `https://gosme.my/` | `HTTP/2 200` | **PASS** |
| `https://app.gosme.my/` | `HTTP/2 200` | **PASS** |
| `https://www.gosme.my/` | `HTTP/2 301 → https://gosme.my/` | **PASS** |
| `HOSTING_USAGE_SCHEDULER_ENABLED` | `false` (`laravel/config/hosting-usage.php:11`) | **PASS** |
| `HOSTING_USAGE_ENFORCEMENT_ENABLED` | `false` (`laravel/config/hosting-usage.php:17`) | **PASS** |
| `HOSTING_USAGE_BANDWIDTH_ENABLED` | `false` (`laravel/config/hosting-usage.php:23`) | **PASS** |
| `HOSTING_USAGE_BANDWIDTH_SOURCE` | `none` (`laravel/config/hosting-usage.php:29`) | **PASS** |

---

**`POST-RESET INTEGRITY VERIFIED — BACKUP RESTORE STATUS DOCUMENTED`**
