# GOSME D2 — MODULE 2A: PRODUCTION HOSTNAME RECONCILIATION & ARCHITECTURE READINESS AUDIT

- **Tarikh Audit:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `ac4861e` (`docs(audit): add D2 Module 2 domain/SSL and existing subdomain audit`)
- **Skop:** Audit forensik **100% READ-ONLY** bagi menyiasat perbezaan (drift) antara **Cloudflare Production KV (`SLUG_INDEX`)** dan **`vividworks_production_db.site_publications`**, menyiasat 2 orphan KV staging, membandingkan 3 senarai *reserved slugs*, menganalisis polisi `Cache-Control` HTML, dan menyediakan pelan rekonsiliasi sebelum D2 Module 2 (Custom Domain).
- **Kawalan Runtime & Produksi:** Tiada perubahan DB, KV, R2, DNS, Worker, cache policy, kod aplikasi, atau 6 fail untracked dalam `laravel/`. Semua kawalan D2 Module 1/1B kekal OFF.
- **Status Akhir:** **`MODULE 2A AUDIT COMPLETE — PRODUCTION HOSTNAME RECONCILIATION PLAN AWAITING OWNER APPROVAL`**

---

## 1. Executive Summary

| Penemuan Utama | Status | Bukti Teknikal |
|---|---|---|
| **Punca KV/DB Drift Disahkan (`pg_stat_user_tables`)** | **VERIFIED** | `vividworks_production_db` menunjukkan rekod **pernah dimasukkan dan kemudian dipadam**: `site_publications` (`4` ins, `34` upd, `4` del, `0` live), `site_releases` (`22` ins, `22` del, `0` live), `projects` (`15` ins, `14` del, `1` live), `tenants` (`13` ins, `10` del, `3` live), `users` (`18` ins, `14` del, `4` live). Pemadaman berlaku **tanpa** unpublish/pembersihan Cloudflare KV (`SLUG_INDEX`) dan R2. |
| **5 Hostname KV Produksi Berasal Daripada 3 Projek Sahaja** | **VERIFIED** | Berdasarkan `manifest.json` di edge & R2: **(1)** `ayamkhairul` (`vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq`), **(2)** `ayamsegar` + `prod-a6-test` (**projek & `output_sha256` yang sama**: `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r`), **(3)** `vividworks` + `prod-i12-gate-20261214t124016z` (**projek & `output_sha256` yang sama**: `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j`). |
| **Tiada Pelanggan Luaran Aktif Terjejas** | **VERIFIED** | Dokumentasi sign-off & `manifest.json` membuktikan kesemua 5 laman ialah pilot pemilik / dogfood / ujian gate (`2026-12-14` hingga `2026-12-21`). Pemilikan tenant **tidak** diandaikan daripada nama hostname semata-mata. |
| **2 Orphan KV Staging Tidak Lagi Digunakan** | **VERIFIED** | `pub:gosme.my:spae2e-demo` & `pub:staging.gosme.my:spae2e-demo` merujuk `release_id` yang sama (`fe55a256-...`) seperti `demo-spae2e-demo`, dicipta sebelum peralihan ke prefix `demo-` (`2026-12-11/12`). |
| **3-Way Reserved Slug Drift** | **VERIFIED** | Worker `src/slug.ts` (**24**), Laravel `site-publishing.php` (**28**), `HostnameTenantMapper.php` (**29**). 5 slug tidak seragam: `m`, `account`, `support`, `status`, `www`. |
| **HTML `Cache-Control: immutable` Berisiko Tinggi** | **VERIFIED** | Semua 6 laman Worker `HTTP/2 200` menghantar `cache-control: public, max-age=31536000, immutable` pada `text/html`, menyebabkan kandungan lama boleh tersimpan sehingga 1 tahun selepas publish baharu/rollback/unpublish. |

---

## 2. Bukti Bagi Setiap Lima Hostname Production

Semua bukti diperoleh secara **read-only** daripada Cloudflare KV (`SLUG_INDEX` `7b71affcbee8403d8fb2bcd7f6ff9985`), R2 (`vividworks-site-releases-production`), `https://{host}/manifest.json`, `https://{host}/`, `vividworks_production_db`, dan rekod operasi dalam repositori.

| # | Hostname | Release ID (KV & R2) | `project_id` (`manifest.json`) | `template_id` & `<title>` | `output_sha256` (Prefix) | R2 Objek / Bait / Masa (UTC) | HTTP | Status DB Prod | Rujukan Dokumentasi |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `ayamkhairul.gosme.my` | `ddf91daa-c806-4701-b402-598d7c0f34d3` | `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` | `corporate-pro` · *Laman Utama — Ayam Segar Khairul* | `8168b943...71897` | `3` obj / `5,885` B · `2026-12-14T13:55:49Z`–`50Z` | `200` (`production`) | **Tiada** row dalam `site_publications` / `site_releases` / `projects` | `GOSME-PILOT-SIGNOFF-ayamkhairul-2026-12-14.md` (owner pilot, `gen_id: 147aff11-...`) |
| 2 | `ayamsegar.gosme.my` | `6b0b0626-a793-416e-9ab9-aa2bd8947eea` | `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` | `servis-aircond` · *Utama — khairul Fresh Chicken* | `b488e41c...903c` | `3` obj / `8,193` B · `2026-12-20T11:05:05Z`–`07Z` | `200` (`production`) | **Tiada** row publication/release; tenant `prod-a6-test` (`01a28caa-...`) **masih wujud** | Tiada fail sign-off khusus; berkongsi `project_id` & `output_sha256` tepat dengan `prod-a6-test` |
| 3 | `prod-a6-test.gosme.my` | `f326a2d4-5913-4088-9275-1b29f64ad659` | `vw_proda6te_01ma9hkfh1v467wt05bfm3wq5r` | `servis-aircond` · *Utama — khairul Fresh Chicken* | `b488e41c...903c` | `3` obj / `8,193` B · `2026-12-21T04:49:27Z`–`29Z` | `200` (`production`) | **Tiada** row publication/release; tenant `prod-a6-test` (`01a28caa-...`, dibuat `2026-12-19`) **masih wujud** (projek semasa ialah `Dapur Warisan Selera` dibuat `2026-12-24`) | Rekod tenant `prod-a6-test` dalam `vividworks_production_db` |
| 4 | `vividworks.gosme.my` | `ce5b545f-c700-4f2d-b22b-abe4a52bcb38` | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` | `corporate-pro` · *Laman Utama — I2 Prod E2E 20261208T073012Z* | `3e545205...1102` | `3` obj / `5,180` B · `2026-12-14T10:58:41Z`–`42Z` | `200` (`production`) | **Tiada** row dalam `site_publications` / `site_releases` / `projects` | `GOSME-PILOT-SIGNOFF-VIVIDWORKS-DOGFOOD-2026-12-14.md` (dogfood pilot, `gen_id: 249469d8-...`) |
| 5 | `prod-i12-gate-20261214t124016z.gosme.my` | `c97b835e-9077-4591-a8d1-897593b63e70` | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` | `corporate-pro` · *Laman Utama — I2 Prod E2E 20261208T073012Z* | `3e545205...1102` | `3` obj / `5,180` B · `2026-12-14T12:41:13Z`–`15Z` | `200` (`production`) | **Tiada** row dalam `site_publications` / `site_releases` / `projects` | `GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md` (`KEEP_PUBLISHED=1` gate test) |

**Nota Penting:** Setiap release R2 hanya mengandungi 3 fail: `manifest.json`, `assets/site.css`, dan `pages/index.html`.

---

## 3. Root Cause Analysis (`VERIFIED` vs `UNVERIFIED`)

### Fakta `VERIFIED`

1. **Rekod pernah wujud dalam `vividworks_production_db` dan kemudian dipadam:**
   Bukti langsung daripada `pg_stat_user_tables` (`vividworks_production_db` di `ag-centralpg`):

   | Jadual | `n_live_tup` | `n_dead_tup` | `n_tup_ins` | `n_tup_upd` | `n_tup_del` |
   |---|---:|---:|---:|---:|---:|
   | `site_publications` | `0` | `38` | `4` | `34` | **`4`** |
   | `site_releases` | `0` | `22` | `22` | `0` | **`22`** |
   | `projects` | `1` | `14` | `15` | `0` | **`14`** |
   | `tenants` | `3` | `11` | `13` | `1` | **`10`** |
   | `users` | `4` | `23` | `18` | `25` | **`14`** |

   *(Nota: `last_vacuum` & `last_autovacuum` kedua-duanya `NULL`, jadi kaunter mencerminkan sejarah mutasi sebenar tanpa reset autovacuum.)*

2. **Cloudflare KV & R2 tidak dipadam apabila rekod DB dipadam:** Semua 5 entri KV (`SLUG_INDEX`) dan 5 prefix R2 (`releases/{id}/`) kekal hidup (`HTTP 200`).
3. **Production API tidak menghala ke `ag-coolify`:** Kontainer API di `ag-coolify` hanya untuk staging (`cuasxybe...` → `vividworks_staging_db`; `vividworks-platform-staging-api` → Supabase lama `ENOTFOUND`). Production `api.vividworks.my` dihoskan berasingan (VM100 / `15.235.169.58`).
4. **Hanya 3 tenant kekal hidup dalam `vividworks_production_db`:** `prod-a6-test` (`2026-12-19`), `khairul-haizam` (`2026-12-22`), dan `siti-norhazwah` (`2026-12-23`), dengan 1 projek aktif (`Dapur Warisan Selera` dibuat `2026-12-24 06:26:36+08`).

### Hipotesis `UNVERIFIED`

- **Siapa / skrip mana yang memadam 4 `site_publications`, 22 `site_releases`, 14 `projects`, dan 10 `tenants`:** Tiada jadual audit SQL kekal untuk memverifikasi pelaksana atau masa tepat pemadaman. Hipotesis paling munasabah ialah **pembersihan manual / reset akaun ujian dengan `ON DELETE CASCADE`** (yang memadam rekod DB tanpa memanggil API unpublish Cloudflare KV/R2).
- **Perbezaan `4` insert `site_publications` vs `5` entri KV:** Kemungkinan 1 entri KV ditulis oleh larian luar transaksi/DB sebelumnya atau selepas restore DB (`vividworks_restore_verify_20261204t085246z` wujud di `ag-centralpg`), **belum disahkan** tanpa log API produksi VM100.

---

## 4. Staging Orphan Investigation

Kedua-dua entri orphan dalam `SLUG_INDEX_STAGING` (`00c24917ab1b43f987238912683a16ab`):

| KV Key | `release_id` | `updated_at` (UTC) | Status R2 Staging | Status Akses Live | Asal-Usul (`VERIFIED`) |
|---|---|---|---|---|---|
| `pub:gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `2026-12-11T17:32:07Z` | `3` obj / `5,571` B (wujud) | **`HTTP 404`** (Worker guna `SLUG_INDEX` prod tanpa prefix `demo-`) | Ujian awal `2026-12-11` **sebelum** `SITE_PUBLISH_SLUG_PREFIX=demo-` diperkenalkan (`GOSME-STAGING-DEMO-PREFIX-2026-12-12.md`) |
| `pub:staging.gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `2026-12-11T17:49:26Z` | `3` obj / `5,571` B (wujud) | Tiada laluan aktif (`*.staging.gosme.my` dibuang `2026-12-12`) | Ujian sementara `*.staging.gosme.my` **sebelum** dibatalkan kerana ACM berbayar |

- **Entri aktif yang sah:** `pub:gosme.my:demo-spae2e-demo` (`2026-12-11T23:06:34Z`, `HTTP 200` `staging`, dipadankan dalam `vividworks_staging_db.site_publications`).
- **Keperluan masa hadapan:** Kedua-dua orphan **tidak lagi diperlukan** untuk operasi semasa, tetapi **tidak dipadam** dalam audit ini (menunggu kelulusan pemilik).

---

## 5. Reserved Slug Comparison & Consolidation Proposal

### Perbandingan 3-Hala (`VERIFIED`)

| Slug | Worker `src/slug.ts` (24) | Laravel `site-publishing.php` (28) | Collector `HostnameTenantMapper.php` (29) | Catatan |
|---|:-:|:-:|:-:|---|
| 24 slug teras (`api`, `app`, `admin`, `studio`, `auth`, `login`, `register`, `billing`, `dashboard`, `staging`, `preview`, `sites`, `sites-staging`, `mail`, `panel`, `cdn`, `static`, `health`, `webhook`, `webhooks`, `callback`, `coolify`, `n8n`, `gosme`) | ✅ | ✅ | ✅ | Seragam |
| `account` | ❌ | ✅ | ✅ | **Drift** |
| `support` | ❌ | ✅ | ✅ | **Drift** |
| `status` | ❌ | ✅ | ✅ | **Drift** |
| `www` | ❌ *(dikendalikan awal oleh 301 redirect)* | ✅ | ✅ | **Drift** |
| `m` | ❌ | ❌ | ✅ | **Drift** (dilihat 49 req / 7d!) |

### Cadangan Sumber Autoritatif Tunggal

1. Wujudkan satu fail kanonik: `shared/reserved-subdomains.json` (mengandungi kesemua **29** slug di atas + sebarang tambahan yang diluluskan pemilik).
2. Worker `src/slug.ts` mengimport JSON tersebut semasa build Wrangler.
3. Laravel `config/site-publishing.php` membaca fail JSON yang sama (dengan fallback selamat untuk container terasing).
4. `HostnameTenantMapper.php` membuang senarai duplikat `RESERVED_SLUGS` dan membaca `config('site-publishing.reserved_slugs')` sahaja.
5. Tambah **automated parity unit test** dalam PHPUnit & Worker test untuk memastikan ketiga-tiga senarai sentiasa 100% identikal.

---

## 6. HTML Cache Analysis & Separated Cache Policy Proposal

Keadaan semasa (`workers/gosme-site-delivery/src/index.ts:53`):
```http
Cache-Control: public, max-age=31536000, immutable
```
Dihantar untuk **semua** fail termasuk `pages/index.html` (`text/html; charset=utf-8`).

### Kesan Operasi Semasa

| Operasi | Kesan `max-age=31536000, immutable` pada HTML |
|---|---|
| **Publish baharu** | Pelayar yang pernah melawat laman boleh memaparkan HTML **lama** sehingga 1 tahun (tiada revalidation). |
| **Rollback** | Pengunjung lama terus melihat versi bermasalah yang dicache oleh pelayar walaupun KV telah ditukar. |
| **Unpublish** | HTML terus boleh diakses daripada cache pelayar tempatan sehingga 1 tahun walaupun Worker sudah memulangkan `404`. |
| **Perubahan kandungan / domain utama** | Tag `<link rel="canonical">` atau kandungan yang diubah tidak sampai kepada pelawat ulangan. |
| **Cache invalidation** | Tiada mekanisme purge cache pelayar bagi direktif `immutable`. |

### Cadangan Polisi Cache Berasingan (Belum Dilaksanakan)

| Jenis Fail | `Cache-Control` Cadangan | Header Tambahan |
|---|---|---|
| `text/html` (`pages/*.html`) | `public, max-age=0, must-revalidate` *(atau `s-maxage=60, stale-while-revalidate=300` jika guna edge cache)* | `ETag: "{output_sha256}"` (sokong `304 Not Modified`) |
| `manifest.json` | `public, max-age=0, must-revalidate` | `ETag: "{output_sha256}"` |
| Aset statik berhash (`assets/*`) | `public, max-age=31536000, immutable` | Kekalkan `X-Content-Type-Options: nosniff` |

---

## 7. Reconciliation Options

| Pilihan | Penerangan | Kesan Laman Pelanggan | Kesan Tenant/Project | Kesan Bandwidth Metering | Risiko Kehilangan Pub | Kaedah Rollback | Bukti Diperlukan Sebelum Laksana |
|---|---|---|---|---|---|---|---|
| **A — Biarkan (Status Quo)** | Tiada tindakan pada KV/DB. | Tiada perubahan; 5 laman kekal `200`. | DB kekal tidak selari. | Semua 5 laman kekal `Quarantined` (`no_active_publication`). | Rendah (tetapi drift kekal). | Tiada. | — |
| **B — Bersihkan Entri Ujian, Backfill Pilot Sah (DISYORKAN)** | Arkib & nyahaktifkan 2 slug ujian (`prod-a6-test`, `prod-i12-gate-...`) + 1 duplikat (`ayamsegar` jika tidak diperlukan); **kekalkan & backfill** `ayamkhairul` dan `vividworks` (jika pemilik sahkan) ke tenant yang betul + tambah guard `unpublish` pada delete cascade. | `ayamkhairul` & `vividworks` kekal `200`; slug ujian dinyahaktifkan hanya selepas kelulusan pemilik. | Rekod DB & KV/R2 100% selari. | Trafik laman sah dipetakan tepat; trafik ujian tidak mencemarkan kuota. | Rendah (backup snapshot KV JSON + R2 dikekalkan 30 hari). | Restore snapshot JSON ke KV `SLUG_INDEX` (<60s propagation) + soft-delete DB. | Pengesahan bertulis pemilik: tenant ID sasaran bagi setiap slug yang dikekalkan/ditamatkan. |
| **C — Backfill Semua 5 ke DB** | Cipta semula rekod `site_publications` untuk kelima-lima slug dalam `vividworks_production_db`. | Semua 5 kekal `200`. | Mencemarkan DB produksi dengan slug ujian (`prod-a6-test`, `prod-i12-gate-...`). | Memasukkan trafik ujian ke akaun tenant. | Sifar kehilangan URL. | Padam semula rekod backfill. | Tidak disyorkan untuk jangka panjang kecuali kesemua 5 dikehendaki aktif. |

---

## 8. Recommended Implementation Sequence

1. **Owner Sign-Off (`OD-04`):** Pemilik membuat keputusan ke atas setiap 5 slug KV produksi dan 2 orphan KV staging.
2. **Backup Snapshot Read-Only:** Eksport penuh `SLUG_INDEX` & `SLUG_INDEX_STAGING` ke fail backup bertarikh (di luar repo atau dalam storan ops).
3. **Preventive Code Fix (Branch Berasingan):**
   - Pastikan pemadaman `SitePublication` / `Project` / `Tenant` memanggil unpublish KV (atau blok hard-delete semasa publication aktif).
   - Selaraskan `reserved_slugs` melalui satu sumber autoritatif + parity test.
   - Kemas kini polisi `Cache-Control` Worker untuk `text/html` & `manifest.json`.
4. **Reconciliation Terkawal (Staging Dahulu → Production Selepas Kelulusan):** Laksanakan Pilihan B secara satu-persatu dengan semakan `HTTP 200`/`404`.
5. **Re-Verify D2 Module 1B Active Mapping:** Jalankan semula ujian pemetaan hostname pelanggan aktif terhadap `tenant_bandwidth_daily` bagi menutup item `NOT VERIFIED` dari `d8e10e6`.
6. **Mulakan D2 Module 2 (Custom Domain):** Selepas Cloudflare for SaaS (`OD-03-01`) diaktifkan dan KV/DB selari 100%.

---

## 9. Rollback Strategy

- **KV `SLUG_INDEX` / `SLUG_INDEX_STAGING`:** Simpan JSON snapshot pra-perubahan (`key → value`). Sebarang pemadaman silap boleh dipulihkan melalui `PUT` balik ke KV dalam < 60 saat (R2 release objects **tidak** dipadam semasa langkah KV).
- **Database:** Gunakan `INSERT` dengan ID terkawal & transaksi; simpan skrip rollback `DELETE` berdasarkan ID rekod backfill sahaja.
- **Worker `Cache-Control`:** Deploy versi Worker terdahulu melalui Cloudflare Workers version rollback dalam < 30 saat.
- **R2 Objects:** Polisi retention minimum **30 hari** sebelum sebarang pembersihan objek R2 lama dibenarkan.

---

## 10. Acceptance Criteria

1. Setiap hostname dalam `SLUG_INDEX` produksi mempunyai padanan 1:1 dalam `vividworks_production_db.site_publications` (`active_release_id IS NOT NULL`), **atau** telah dinyahaktifkan dengan kelulusan bertulis pemilik.
2. Semua laman yang diputuskan kekal aktif memulangkan `HTTP/2 200` dengan `X-Vividworks-Release-Id` yang sama sebelum dan selepas rekonsiliasi.
3. Hard-delete `tenant` / `project` tidak lagi meninggalkan entri KV yatim tanpa amaran/unpublish.
4. `src/slug.ts`, `config/site-publishing.php`, dan `HostnameTenantMapper.php` berkongsi satu senarai `reserved_slugs` (parity test PASS).
5. `text/html` & `manifest.json` tidak lagi menggunakan `immutable` (mengembalikan `max-age=0, must-revalidate` + `ETag`).
6. D2 Module 1B Bandwidth Collector memetakan sekurang-kurangnya 1 active customer hostname sebenar ke `tenant_bandwidth_daily` tanpa duplikasi.

---

## 11. Outstanding Owner Decisions

1. **OD-04-01 — Keputusan 5 Hostname KV Produksi:**
   - `ayamkhairul.gosme.my` (owner pilot): **Kekalkan & backfill** atau **Tamatkan**?
   - `vividworks.gosme.my` (dogfood pilot): **Kekalkan & backfill** atau **Tamatkan**?
   - `ayamsegar.gosme.my` (duplikat `prod-a6-test`): **Kekalkan** atau **Tamatkan**?
   - `prod-a6-test.gosme.my` (ujian): **Tamatkan** atau **Kekalkan**?
   - `prod-i12-gate-20261214t124016z.gosme.my` (gate test): **Tamatkan** atau **Kekalkan**?
2. **OD-04-02 — Pembersihan 2 Orphan KV Staging:** Luluskan pemadaman `pub:gosme.my:spae2e-demo` & `pub:staging.gosme.my:spae2e-demo` (backup snapshot dahulu)?
3. **OD-04-03 — Single Source of Truth `reserved_slugs`:** Luluskan `shared/reserved-subdomains.json` dengan kesemua **29** slug (termasuk `m`, `account`, `support`, `status`, `www`)?
4. **OD-04-04 — Polisi `Cache-Control` HTML:** Luluskan `public, max-age=0, must-revalidate` + `ETag` untuk `text/html` & `manifest.json` (aset berhash kekal `immutable`)?
5. **OD-04-05 — Guard Unpublish Sebelum Cascade Delete:** Luluskan penambahan perlindungan supaya pemadaman projek/tenant mengemas kini/memadam KV terlebih dahulu (atau menyekat pemadaman)?

---

**`MODULE 2A AUDIT COMPLETE — PRODUCTION HOSTNAME RECONCILIATION PLAN AWAITING OWNER APPROVAL`**
