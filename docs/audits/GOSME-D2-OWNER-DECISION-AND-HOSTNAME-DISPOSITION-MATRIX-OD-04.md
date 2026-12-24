# GOSME D2 — OWNER DECISION & HOSTNAME DISPOSITION MATRIX (OD-04)

- **Projek:** GOSME Studio
- **Branch:** `redesign/gosme-dashboard-d2`
- **Rujukan HEAD:** `68f74d9`
- **Tarikh Dokumen:** 24 Disember 2026 (MYT / `UTC+8`)
- **Rujukan Audit:**
  - `docs/audits/GOSME-D2-MODULE-2-DOMAIN-SSL-AND-SUBDOMAIN-AUDIT.md` (`ac4861e`)
  - `docs/audits/GOSME-D2-MODULE-2A-PRODUCTION-HOSTNAME-RECONCILIATION-AUDIT.md` (`68f74d9`)
- **Tujuan:** Menyatukan penemuan audit Module 2 dan Module 2A kepada satu matriks keputusan pemilik OD-04 yang memisahkan dengan tegas:
  1. **Fakta Disahkan (`VERIFIED`)**
  2. **Pengesahan Pemilik Diperlukan (`AWAITING OWNER APPROVAL`)**
  3. **Tindakan Pasca-Kelulusan**
- **Had Operasi:** Dokumentasi dan penyelarasan keputusan sahaja. **Tiada** perubahan DB, KV, R2, DNS, Custom Hostnames, Worker, polisi cache, kod aplikasi, atau 6 fail untracked dalam `laravel/`. Semua kawalan runtime D2 Module 1/1B kekal **OFF**.
- **Status Akhir:** **`OD-04 DECISION MATRIX PREPARED — AWAITING OWNER REVIEW`**

---

# BAHAGIAN A — FAKTA DISAHKAN (`VERIFIED`)

## A.1 Ringkasan Penemuan Infrastruktur (`VERIFIED`)

| Bidang | Fakta Disahkan (`VERIFIED`) | Rujukan |
|---|---|---|
| **Cloudflare Production KV (`SLUG_INDEX`)** | Namespace `7b71affcbee8403d8fb2bcd7f6ff9985` mengandungi **5 entri** (`list_complete: true`), dan kesemuanya memulangkan **`HTTP/2 200`** (`x-vividworks-delivery-env: production`) dengan `3` objek R2 setiap satu. | Module 2 §2.4, Module 2A §2 |
| **Cloudflare Staging KV (`SLUG_INDEX_STAGING`)** | Namespace `00c24917ab1b43f987238912683a16ab` mengandungi **3 entri** (`list_complete: true`): 1 aktif (`pub:gosme.my:demo-spae2e-demo`) dan 2 orphan (`pub:gosme.my:spae2e-demo`, `pub:staging.gosme.my:spae2e-demo`). | Module 2 §2.4, Module 2A §4 |
| **`vividworks_production_db` (`ag-centralpg`)** | `0` baris `site_publications`, `0` baris `site_releases`, `3` baris `tenants` (`prod-a6-test`, `khairul-haizam`, `siti-norhazwah`), `1` baris `projects` (`Dapur Warisan Selera`, dibuat `2026-12-24 06:26:36+08`), `4` baris `users`, `0` jadual `*domain*`. | Module 2 §2.3, Module 2A §3 |
| **`vividworks_staging_db` (`ag-centralpg`)** | `1` baris `site_publications` (`demo-spae2e-demo.gosme.my`, `tenant_id: 01a26542-219b-7135-af84-d23557cbe317`, `active_release_id: fe55a256-0394-4766-be43-285e9248cb39`), `4` `site_releases`, `34` `tenants`, `0` jadual `*domain*`. | Module 2 §2.3 |
| **Cloudflare for SaaS (Custom Hostnames)** | **Belum diprovision** pada zon `gosme.my` (`Free Website`): `GET /custom_hostnames` → HTTP `403` error `1404`; `GET /custom_hostnames/fallback_origin` → HTTP `401` error `1456`. | Module 2 §1, §9 |
| **Reserved Slug 3-Way Drift** | Worker `src/slug.ts` (**24** slug), Laravel `config/site-publishing.php` (**28** slug), Bandwidth Collector `HostnameTenantMapper.php` (**29** slug). 5 slug tidak seragam: `account`, `support`, `status`, `www`, `m`. | Module 2A §5 |
| **Polisi `Cache-Control` Worker** | Semua 6 laman Worker `HTTP/2 200` memulangkan `cache-control: public, max-age=31536000, immutable` bagi fail `text/html; charset=utf-8` (`pages/index.html`). | Module 2 §1, Module 2A §6 |
| **Pemetaan Bandwidth D2 Module 1B** | Semua 5 hostname `SLUG_INDEX` produksi dikuarantinkan oleh `HostnameTenantMapper` sebagai `no_active_publication` kerana ketiadaan baris dalam `vividworks_production_db.site_publications`. | Module 2 §3, Live GraphQL `d8e10e6` |

## A.2 Bukti Agregat `pg_stat_user_tables` vs Hipotesis `UNVERIFIED`

Data berikut ialah statistik **peringkat jadual secara agregat** daripada `vividworks_production_db` (`last_vacuum` dan `last_autovacuum` kedua-duanya `NULL`):

| Jadual | `n_live_tup` | `n_dead_tup` | `n_tup_ins` | `n_tup_upd` | `n_tup_del` |
|---|---:|---:|---:|---:|---:|
| `site_publications` | `0` | `38` | `4` | `34` | `4` |
| `site_releases` | `0` | `22` | `22` | `0` | `22` |
| `projects` | `1` | `14` | `15` | `0` | `14` |
| `tenants` | `3` | `11` | `13` | `1` | `10` |
| `users` | `4` | `23` | `18` | `25` | `14` |

> [!WARNING]
> **Batasan Bukti & Pemisahan Fakta vs Hipotesis:**
> - **Fakta `VERIFIED`:** Statistik ini hanya membuktikan aktiviti mutasi agregat (`INSERT`, `UPDATE`, `DELETE`) pernah berlaku pada jadual-jadual tersebut sejak statistik dikumpulkan atau direset.
> - **Perkara `UNVERIFIED` (TIDAK dibuktikan oleh `pg_stat_user_tables`):**
>   1. **Pelaksana** (pengguna/servis/skrip) yang memadam rekod.
>   2. **Masa tepat** setiap pemadaman.
>   3. **Skrip atau proses** tertentu yang digunakan (termasuk hipotesis reset/cleanup ujian).
>   4. **Mekanisme `ON DELETE CASCADE`** sebagai punca pemadaman.
>   5. Punca perbezaan antara `4` insert `site_publications` dan `5` entri dalam KV `SLUG_INDEX`.
>
> Semua perkara `UNVERIFIED` di atas kekal tidak disahkan sehingga bukti tambahan yang sah (cth. log DB/API produksi atau rekod audit) diperiksa.

---

## A.3 Penilaian Individu Lima Hostname Produksi

> **Prinsip wajib:** Setiap hostname dinilai **secara berasingan**. Perkongsian `project_id`, `release_id`, atau `output_sha256` **tidak** boleh dijadikan alasan tunggal untuk menamatkan mana-mana hostname.

### Matriks Ringkasan Individu

| # | Hostname | HTTP | `release_id` | `project_id` | `output_sha256` (Prefix) | DB Prod Row | Status Disposition |
|---|---|---|---|---|---|---|---|
| 1 | `ayamkhairul.gosme.my` | `200` (`production`) | `ddf91daa-c806-4701-b402-598d7c0f34d3` | `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` | `8168b943...71897` | Tiada | **PENDING OWNER DECISION** |
| 2 | `ayamsegar.gosme.my` | `200` (`production`) | `6b0b0626-a793-416e-9ab9-aa2bd8947eea` | `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` | `b488e41c...903c` | Tiada (`tenant` `prod-a6-test` wujud) | **PENDING OWNER DECISION** |
| 3 | `vividworks.gosme.my` | `200` (`production`) | `ce5b545f-c700-4f2d-b22b-abe4a52bcb38` | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` | `3e545205...1102` | Tiada | **PENDING OWNER DECISION** |
| 4 | `prod-a6-test.gosme.my` | `200` (`production`) | `f326a2d4-5913-4088-9275-1b29f64ad659` | `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` | `b488e41c...903c` | Tiada (`tenant` `prod-a6-test` wujud) | **PENDING OWNER DECISION** |
| 5 | `prod-i12-gate-20261214t124016z.gosme.my` | `200` (`production`) | `c97b835e-9077-4591-a8d1-897593b63e70` | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` | `3e545205...1102` | Tiada | **PENDING OWNER DECISION** |

---

### 1. `ayamkhairul.gosme.my`

- **Status HTTP & Penghantaran:** `HTTP/2 200`, `content-type: text/html; charset=utf-8`, `cache-control: public, max-age=31536000, immutable`, `x-vividworks-delivery-env: production`, `x-vividworks-release-id: ddf91daa-c806-4701-b402-598d7c0f34d3`.
- **`project_id` & `release_id` (`VERIFIED`):** `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` / `ddf91daa-c806-4701-b402-598d7c0f34d3`.
- **Tenant / Pemilik yang Dapat Dikenal Pasti:** Menurut `GOSME-PILOT-SIGNOFF-ayamkhairul-2026-12-14.md`, ini ialah pilot pemilik (`haizamk@gmail.com` / user ID `01a2748b-3e6b-71ee-b44c-9cfac4047c7e`, `gen_id: 147aff11-a2b1-4426-b399-2ab64edf2a07`). Tiada pemadanan langsung dalam `vividworks_production_db` semasa.
- **Hubungan DB, KV & R2:** **KV:** `pub:gosme.my:ayamkhairul` (`updated_at: 2026-12-14T13:55:51+00:00`). **R2:** `vividworks-site-releases-production/releases/ddf91daa-.../` (`3` objek, `5,885` bait, `2026-12-14T13:55:49Z`–`50Z`). **DB:** Tiada rekod dalam `site_publications`, `site_releases`, atau `projects`.
- **Kandungan / `output_sha256`:** `template_id: corporate-pro`, `<title>Laman Utama — Ayam Segar Khairul</title>`, `output_sha256: 8168b94306cf7db67ad9317ccb9565f7e22c2d68d70591723de8574304b71897`.
- **Bukti Penggunaan:** Dirujuk dalam skrip pemantauan (`gosme-redundancy-http-check.sh`), dokumen sign-off pilot pemilik, dan trafik 7d (`4` req / `15,121` B) & 30d (`10` req / `7,630` B).
- **Risiko Jika Dikekalkan:** Drift DB↔KV berterusan dan trafik terus dikuarantinkan sebagai `no_active_publication` dalam Bandwidth Collector sehingga dibackfill.
- **Risiko Jika Ditamatkan:** Memutuskan pautan pilot pemilik sedia ada dan pemeriksaan `gosme-redundancy-http-check.sh`; berisiko HTML lama masih tersimpan pada pelayar akibat header `immutable`.
- **Maklumat Belum Disahkan (`UNVERIFIED`):** `tenant_id` semasa dalam `vividworks_production_db` yang sepatutnya memiliki rekod ini jika dibackfill; sama ada URL masih digunakan secara luaran.
- **Cadangan Disposition:** **`PENDING OWNER DECISION`** *(pilihan: Kekalkan & backfill selepas pengesahan `tenant_id` / Kekalkan sementara read-only / Tamatkan selepas backup)*.

---

### 2. `ayamsegar.gosme.my`

- **Status HTTP & Penghantaran:** `HTTP/2 200`, `content-type: text/html; charset=utf-8`, `cache-control: public, max-age=31536000, immutable`, `x-vividworks-delivery-env: production`, `x-vividworks-release-id: 6b0b0626-a793-416e-9ab9-aa2bd8947eea`.
- **`project_id` & `release_id` (`VERIFIED`):** `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` / `6b0b0626-a793-416e-9ab9-aa2bd8947eea`.
- **Tenant / Pemilik yang Dapat Dikenal Pasti:** **Belum dapat dipastikan secara langsung** daripada DB atau dokumen sign-off. Tiada fail sign-off khusus untuk `ayamsegar` dalam `docs/operations/`. *(Catatan: `manifest.json` berkongsi `project_id` yang sama dengan `prod-a6-test.gosme.my`, tetapi pemilikan tidak boleh diandaikan semata-mata daripada perkongsian tersebut.)*
- **Hubungan DB, KV & R2:** **KV:** `pub:gosme.my:ayamsegar` (`updated_at: 2026-12-20T11:05:08+00:00`). **R2:** `releases/6b0b0626-.../` (`3` objek, `8,193` bait, `2026-12-20T11:05:05Z`–`07Z`). **DB:** Tiada rekod dalam `site_publications`, `site_releases`, atau `projects`.
- **Kandungan / `output_sha256`:** `template_id: servis-aircond`, `<title>Utama — khairul Fresh Chicken</title>`, `output_sha256: b488e41cfeb2111604272427116f567126742a8e30b67f74f330a44e27f9903c`.
- **Bukti Penggunaan:** Trafik 7d (`5` req / `6,849` B). Berkongsi kandungan & `project_id` dengan `prod-a6-test.gosme.my`, tetapi **perkongsian ini tidak membuktikan** `ayamsegar.gosme.my` tidak lagi digunakan atau boleh ditamatkan.
- **Risiko Jika Dikekalkan:** Drift DB↔KV berterusan dan trafik dikuarantinkan oleh Bandwidth Collector sehingga dipadankan dengan tenant yang disahkan.
- **Risiko Jika Ditamatkan:** Jika URL ini telah dikongsi kepada pelanggan atau digunakan sebagai hostname jenama/alias aktif, penamatan akan memutuskan akses laman sebenar.
- **Maklumat Belum Disahkan (`UNVERIFIED`):** Pemilik/tenant rasmi, tujuan sebenar penerbitan `2026-12-20`, dan sama ada terdapat pautan/pengguna luaran yang aktif.
- **Cadangan Disposition:** **`PENDING OWNER DECISION`** *(jangan tamatkan hanya kerana berkongsi kandungan dengan `prod-a6-test.gosme.my`)*.

---

### 3. `vividworks.gosme.my`

- **Status HTTP & Penghantaran:** `HTTP/2 200`, `content-type: text/html; charset=utf-8`, `cache-control: public, max-age=31536000, immutable`, `x-vividworks-delivery-env: production`, `x-vividworks-release-id: ce5b545f-c700-4f2d-b22b-abe4a52bcb38`.
- **`project_id` & `release_id` (`VERIFIED`):** `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` / `ce5b545f-c700-4f2d-b22b-abe4a52bcb38`.
- **Tenant / Pemilik yang Dapat Dikenal Pasti:** Menurut `GOSME-PILOT-SIGNOFF-VIVIDWORKS-DOGFOOD-2026-12-14.md`, ini ialah laman dogfood pemilik (Khairul Haizam, `gen_id: 249469d8-635e-45bb-9dc1-ea611d0b7bcf`, `GOSME_PILOT_KEEP_PUBLISHED=1`). Tiada pemadanan semasa dalam `vividworks_production_db`.
- **Hubungan DB, KV & R2:** **KV:** `pub:gosme.my:vividworks` (`updated_at: 2026-12-14T10:58:42+00:00`). **R2:** `releases/ce5b545f-.../` (`3` objek, `5,180` bait, `2026-12-14T10:58:41Z`–`42Z`). **DB:** Tiada rekod dalam `site_publications`, `site_releases`, atau `projects`.
- **Kandungan / `output_sha256`:** `template_id: corporate-pro`, `<title>Laman Utama — I2 Prod E2E 20261208T073012Z</title>`, `output_sha256: 3e54520561b1fad75f4e006a97dfb4e86ef3c7f6e96ee61212fe793800eb1102`.
- **Bukti Penggunaan:** Dirujuk sebagai laman dogfood `LAUNCH-READY-1` (`2026-12-14`), trafik 7d (`2` req / `6,133` B) & 30d (`30` req / `35,220` B).
- **Risiko Jika Dikekalkan:** Drift DB↔KV berterusan dan trafik dikuarantinkan oleh Bandwidth Collector; kandungan `<title>` masih memaparkan label E2E (`I2 Prod E2E 20261208T073012Z`).
- **Risiko Jika Ditamatkan:** Memutuskan rujukan dogfood/demo dalam runbook operasi sedia ada.
- **Maklumat Belum Disahkan (`UNVERIFIED`):** Sama ada pemilik masih mahu mengekalkan laman ini sebagai dogfood rasmi dan `tenant_id` mana yang sepatutnya menerimanya dalam DB produksi.
- **Cadangan Disposition:** **`PENDING OWNER DECISION`** *(dinilai berasingan daripada `prod-i12-gate-20261214t124016z.gosme.my`)*.

---

### 4. `prod-a6-test.gosme.my`

- **Status HTTP & Penghantaran:** `HTTP/2 200`, `content-type: text/html; charset=utf-8`, `cache-control: public, max-age=31536000, immutable`, `x-vividworks-delivery-env: production`, `x-vividworks-release-id: f326a2d4-5913-4088-9275-1b29f64ad659`.
- **`project_id` & `release_id` (`VERIFIED`):** `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` / `f326a2d4-5913-4088-9275-1b29f64ad659`.
- **Tenant / Pemilik yang Dapat Dikenal Pasti:** Tenant `prod-a6-test` (`01a28caa-1aa3-70b2-97cc-eab526835463`, nama `Prod A6 Test`, dibuat `2026-12-19 12:58:07+08`) **masih wujud** dalam `vividworks_production_db`, tetapi projek semasanya ialah `Dapur Warisan Selera` (`vw_proda6te_01majg6wh3h8b30mwe1m861r9f`, dibuat `2026-12-24 06:26:36+08`), bukan projek `manifest.json`.
- **Hubungan DB, KV & R2:** **KV:** `pub:gosme.my:prod-a6-test` (`updated_at: 2026-12-21T04:49:29+00:00`). **R2:** `releases/f326a2d4-.../` (`3` objek, `8,193` bait, `2026-12-21T04:49:27Z`–`29Z`). **DB:** Tiada rekod dalam `site_publications` atau `site_releases`.
- **Kandungan / `output_sha256`:** `template_id: servis-aircond`, `<title>Utama — khairul Fresh Chicken</title>`, `output_sha256: b488e41cfeb2111604272427116f567126742a8e30b67f74f330a44e27f9903c`.
- **Bukti Penggunaan:** Trafik 7d (`7` req / `8,133` B) & 30d (`10` req / `24,290` B). Nama slug dan tenant mengandungi `test`, namun belum ada pengesahan rasmi pemilik sama ada hostname ini masih digunakan untuk QA/rujukan.
- **Risiko Jika Dikekalkan:** Trafik ujian boleh kekal tercampur dalam pemantauan zon produksi atau dikuarantinkan sebagai `no_active_publication`.
- **Risiko Jika Ditamatkan:** Jika masih digunakan dalam ujian penerbitan berulang untuk tenant `prod-a6-test`, penamatan akan memecahkan ujian tersebut.
- **Maklumat Belum Disahkan (`UNVERIFIED`):** Sama ada ujian A6 masih aktif dan sama ada hostname ini perlu dipisahkan daripada `ayamsegar.gosme.my`.
- **Cadangan Disposition:** **`PENDING OWNER DECISION`** *(dinilai berasingan daripada `ayamsegar.gosme.my`)*.

---

### 5. `prod-i12-gate-20261214t124016z.gosme.my`

- **Status HTTP & Penghantaran:** `HTTP/2 200`, `content-type: text/html; charset=utf-8`, `cache-control: public, max-age=31536000, immutable`, `x-vividworks-delivery-env: production`, `x-vividworks-release-id: c97b835e-9077-4591-a8d1-897593b63e70`.
- **`project_id` & `release_id` (`VERIFIED`):** `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` / `c97b835e-9077-4591-a8d1-897593b63e70`.
- **Tenant / Pemilik yang Dapat Dikenal Pasti:** Menurut `GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md`, diterbitkan melalui skrip `prod-gosme-pilot-e2e.sh` dengan `KEEP_PUBLISHED=1` untuk pengesahan gate `2026-12-14`. Tiada baris DB semasa.
- **Hubungan DB, KV & R2:** **KV:** `pub:gosme.my:prod-i12-gate-20261214t124016z` (`updated_at: 2026-12-14T12:41:15+00:00`). **R2:** `releases/c97b835e-.../` (`3` objek, `5,180` bait, `2026-12-14T12:41:13Z`–`15Z`). **DB:** Tiada rekod dalam `site_publications`, `site_releases`, atau `projects`.
- **Kandungan / `output_sha256`:** `template_id: corporate-pro`, `<title>Laman Utama — I2 Prod E2E 20261208T073012Z</title>`, `output_sha256: 3e54520561b1fad75f4e006a97dfb4e86ef3c7f6e96ee61212fe793800eb1102`.
- **Bukti Penggunaan:** Bukti gate penerbitan `2026-12-14`. Tiada trafik direkodkan dalam tetingkap 7d dan 30d yang diambil semasa audit Module 2.
- **Risiko Jika Dikekalkan:** Menambah entri KV tanpa padanan DB dan kekal dikuarantinkan oleh Bandwidth Collector sekiranya menerima trafik.
- **Risiko Jika Ditamatkan:** Memutuskan pautan bukti gate `2026-12-14` dalam runbook `GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md` jika masih digunakan sebagai rujukan audit langsung.
- **Maklumat Belum Disahkan (`UNVERIFIED`):** Sama ada pemilik masih memerlukan URL langsung ini sebagai bukti audit hidup (vs cukup dengan rekod log/artifak).
- **Cadangan Disposition:** **`PENDING OWNER DECISION`** *(dinilai berasingan daripada `vividworks.gosme.my`)*.

---

## A.4 Orphan KV Staging (Kekal Tidak Disentuh)

| KV Key (`SLUG_INDEX_STAGING`) | `release_id` | Status R2 Staging | Status Akses Live | Status Semasa |
|---|---|---|---|---|
| `pub:gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `3` objek / `5,571` B (wujud) | `HTTP/2 404` | **TIDAK DISENTUH** |
| `pub:staging.gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `3` objek / `5,571` B (wujud) | Tiada laluan aktif (`*.staging.gosme.my` dibuang `2026-12-12`) | **TIDAK DISENTUH** |

**Syarat wajib sebelum pembersihan boleh dipertimbangkan:**
1. Snapshot penuh KV `SLUG_INDEX_STAGING` telah dieksport dan disahkan integritinya.
2. Hubungan kedua-dua kunci dengan `release_id` (`fe55a256-0394-4766-be43-285e9248cb39`) dan entri aktif `pub:gosme.my:demo-spae2e-demo` telah disahkan.
3. Prosedur pemulihan (`PUT` balik snapshot JSON ke KV dalam `< 60s`) telah didokumenkan.
4. Pemilik projek memberikan kelulusan bertulis khusus.

---

# BAHAGIAN B — PENGESAHAN PEMILIK DIPERLUKAN (`OD-04`)

| ID | Keputusan | Status Kelulusan |
|---|---|---|
| `OD-04-01` | Status kekal atau penamatan bagi setiap lima hostname produksi | **`AWAITING OWNER APPROVAL`** |
| `OD-04-02` | Kelulusan pembersihan dua orphan KV staging selepas persediaan pemulihan | **`AWAITING OWNER APPROVAL`** |
| `OD-04-03` | Kelulusan `shared/reserved-subdomains.json` sebagai sumber reserved slug autoritatif tunggal bersama parity test | **`AWAITING OWNER APPROVAL`** |
| `OD-04-04` | Kelulusan polisi `Cache-Control` berasingan untuk HTML & `manifest.json`, termasuk ujian staging | **`AWAITING OWNER APPROVAL`** |
| `OD-04-05` | Kelulusan reka bentuk guard unpublish bagi mengendalikan KV sebelum cascade delete tenant/project | **`AWAITING OWNER APPROVAL`** |

---

### `OD-04-01` — Status Kekal / Penamatan Bagi Setiap Lima Hostname Produksi

- **Ringkasan Isu:** Kelima-lima hostname dalam KV `SLUG_INDEX` produksi hidup (`HTTP 200`), tetapi tiada satu pun mempunyai baris sepadan dalam `vividworks_production_db.site_publications`.
- **Bukti yang Menyokong:** §A.1 dan penilaian individu §A.3 (KV, R2, `manifest.json`, HTTP `HEAD`, DB, dan rekod sign-off).
- **Risiko:** Penamatan silap boleh memutuskan laman aktif atau pautan luar; pengekal tanpa rekonsiliasi mengekalkan drift DB↔KV dan menghalang pengesahan active customer mapping D2 Module 1B.
- **Pilihan Keputusan (bagi SETIAP hostname secara individu):**
  - *(a)* **Kekalkan & backfill** ke `tenant_id` yang disahkan pemilik.
  - *(b)* **Kekalkan sementara (read-only)** sementara siasatan pemilikan dilengkapkan.
  - *(c)* **Tamatkan** (selepas backup snapshot KV & retention R2 minimum 30 hari).
- **Cadangan Teknikal:** Sahkan pemilik dan tujuan sebenar bagi **setiap satu** hostname sebelum memilih *(a)*, *(b)*, atau *(c)*. Jangan tamatkan `ayamsegar.gosme.my` atau mana-mana hostname semata-mata kerana perkongsian kandungan.
- **Status Kelulusan Pemilik:** **`AWAITING OWNER APPROVAL`**
- **Prasyarat Sebelum Pelaksanaan:** Pengesahan bertulis pemilik bagi setiap satu daripada 5 hostname + snapshot penuh KV `SLUG_INDEX`.

### `OD-04-02` — Pembersihan Dua Orphan KV Staging

- **Ringkasan Isu:** `pub:gosme.my:spae2e-demo` dan `pub:staging.gosme.my:spae2e-demo` masih berada dalam `SLUG_INDEX_STAGING` walaupun laluan aktif telah berpindah ke `pub:gosme.my:demo-spae2e-demo`.
- **Bukti yang Menyokong:** Module 2A §4 dan §A.4 di atas (`HTTP 404`, kedua-duanya merujuk `release_id` yang sama `fe55a256-...`).
- **Risiko:** Rendah bagi trafik produksi (tiada laluan aktif), tetapi pemadaman tanpa snapshot boleh menghilangkan jejak sejarah ujian `2026-12-11`.
- **Pilihan Keputusan:** *(a)* Rancang pembersihan selepas snapshot & prosedur pemulihan siap · *(b)* Kekalkan kedua-dua orphan buat sementara waktu.
- **Cadangan Teknikal:** Lulus secara prinsip untuk **merancang** pembersihan dahulu; **jangan padam** sehingga kesemua 4 syarat §A.4 dipenuhi dan kelulusan khusus diberikan.
- **Status Kelulusan Pemilik:** **`AWAITING OWNER APPROVAL`**
- **Prasyarat Sebelum Pelaksanaan:** Snapshot KV staging disahkan, hubungan `release_id` disahkan, prosedur pemulihan didokumenkan, dan kelulusan khusus pemilik.

### `OD-04-03` — Sumber Reserved Slug Autoritatif Tunggal & Parity Test

- **Ringkasan Isu:** Terdapat 3 senarai *reserved slugs* berbeza antara Worker (`24`), Laravel `site-publishing.php` (`28`), dan Bandwidth Collector `HostnameTenantMapper.php` (`29`).
- **Bukti yang Menyokong:** Module 2A §5 (drift pada `account`, `support`, `status`, `www`, `m`).
- **Risiko:** Tanpa penyelarasan, subdomain sistem seperti `m` atau `account` berisiko ditangani secara tidak konsisten antara penghantaran laman dan bandwidth metering.
- **Pilihan Keputusan:** *(a)* Wujudkan `shared/reserved-subdomains.json` (29 slug) + automated parity tests · *(b)* Kekalkan senarai berasingan.
- **Cadangan Teknikal:** Luluskan *(a)* supaya Worker, Laravel publishing config, dan Bandwidth Collector membaca sumber tunggal dengan parity test dalam PHPUnit dan Worker test suite.
- **Status Kelulusan Pemilik:** **`AWAITING OWNER APPROVAL`**
- **Prasyarat Sebelum Pelaksanaan:** Semakan senarai akhir 29 slug oleh pemilik; pelaksanaan dimulakan di staging/branch dahulu.

### `OD-04-04` — Polisi `Cache-Control` Berasingan untuk HTML & `manifest.json`

- **Ringkasan Isu:** Worker menghantar `Cache-Control: public, max-age=31536000, immutable` bagi semua fail termasuk `text/html`.
- **Bukti yang Menyokong:** Module 2A §6 dan HTTP `HEAD` live bagi kesemua 6 laman Worker `HTTP/2 200`.
- **Risiko:** Pelayar/proxy boleh menyimpan HTML lama sehingga 1 tahun selepas publish baharu, rollback, unpublish, atau pertukaran canonical domain.
- **Pilihan Keputusan:** *(a)* Tukar `text/html` & `manifest.json` kepada `public, max-age=0, must-revalidate` + `ETag: "{output_sha256}"` (aset berhash kekal `immutable`) dan uji di staging · *(b)* Kekalkan polisi semasa.
- **Cadangan Teknikal:** Luluskan *(a)* untuk **kajian dan ujian staging sahaja** terlebih dahulu; perubahan produksi memerlukan kelulusan berasingan.
- **Status Kelulusan Pemilik:** **`AWAITING OWNER APPROVAL`**
- **Prasyarat Sebelum Pelaksanaan:** Ujian staging (`demo-spae2e-demo.gosme.my`) bagi publish baharu, rollback, unpublish, dan revalidation `ETag`.

### `OD-04-05` — Reka Bentuk Guard Unpublish Sebelum Cascade Delete

- **Ringkasan Isu:** Statistik DB menunjukkan mutasi pemadaman telah berlaku sementara entri KV `SLUG_INDEX` dan R2 kekal hidup (`HTTP 200`).
- **Bukti yang Menyokong:** §A.1 dan §A.2 (drift DB↔KV). *(Nota: Mekanisme pemadaman lampau kekal `UNVERIFIED`.)*
- **Risiko:** Tanpa guard aplikasi, sebarang pemadaman tenant/project/publication pada masa hadapan berisiko mencipta semula entri KV yatim.
- **Pilihan Keputusan:** *(a)* Reka bentuk & uji guard (sekat hard-delete jika publication aktif atau panggil unpublish KV terkawal terlebih dahulu) · *(b)* Kekalkan kelakuan semasa.
- **Cadangan Teknikal:** Luluskan *(a)* pada peringkat **reka bentuk dan ujian staging** terlebih dahulu sebelum mempertimbangkan pelaksanaan produksi.
- **Status Kelulusan Pemilik:** **`AWAITING OWNER APPROVAL`**
- **Prasyarat Sebelum Pelaksanaan:** Spesifikasi reka bentuk guard, pelan rollback, dan ujian kegagalan API KV di persekitaran staging terasing.

---

# BAHAGIAN C — TINDAKAN PASCA-KELULUSAN (SUSUNAN 3 FASA)

> **Jangan melangkau fasa atau memulakan D2 Module 2B** sehingga prasyarat dan kelulusan pemilik bagi fasa sebelumnya dipenuhi.

## Fasa 1 — Ownership Reconciliation
- Sahkan identiti, pemilik dan status **lima hostname produksi secara berasingan** (`OD-04-01`).
- Lengkapkan jurang bukti pemilikan (khususnya `ayamsegar.gosme.my`, `prod-a6-test.gosme.my`, dan sasaran `tenant_id` jika dibackfill).
- Muktamadkan matriks disposition dengan kelulusan bertulis pemilik.
- **Larangan fasa ini:** Tiada hostname ditamatkan, dipadam, atau diubah.

## Fasa 2 — Staging & Policy Preparation
- Sediakan snapshot penuh & prosedur pemulihan bagi 2 orphan KV staging (`OD-04-02`).
- Sediakan `shared/reserved-subdomains.json` bersama parity test PHPUnit & Worker (`OD-04-03`).
- Sediakan dan uji polisi `Cache-Control` berasingan di staging (`OD-04-04`).
- **Larangan fasa ini:** Tiada perubahan produksi.

## Fasa 3 — Implementation Readiness
- Sediakan reka bentuk terperinci guard unpublish sebelum cascade delete (`OD-04-05`).
- Sediakan pelan migrasi, prosedur rollback (`< 60s` KV snapshot restore; retention R2 minimum 30 hari), dan acceptance criteria.
- Tetapkan pintu kelulusan pemilik sebelum sebarang pelaksanaan pada `vividworks_production_db`, KV produksi, Worker produksi, atau D2 Module 2B (Custom Domain + Cloudflare for SaaS).

---

## Pengesahan Had Operasi & Kawalan Runtime

Semua had operasi dipatuhi sepenuhnya:
- **Tiada perubahan:** production DB, staging DB, Cloudflare KV, R2, DNS, Custom Hostnames, Worker, polisi cache, migration, cleanup, unpublish, merge, push, atau deployment.
- **Tiada sentuhan:** 6 fail untracked sedia ada dalam `laravel/`.
- **Semua kawalan runtime D2 Module 1/1B kekal OFF:**
  - `HOSTING_USAGE_SCHEDULER_ENABLED=false`
  - `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_SOURCE=none`

---

**`OD-04 DECISION MATRIX PREPARED — AWAITING OWNER REVIEW`**
