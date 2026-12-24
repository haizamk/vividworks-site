# GOSME D2 — MODULE 2D: STAGING VALIDATION REPORT

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `e5ddeab` (`feat(domain): implement D2 Module 2C reserved slugs, cache policy, and unpublish guards (OD-05)`)
- **Persekitaran Ujian:** Local Node/Wrangler (`wrangler 4.173.1`), `ag-coolify` ephemeral PHP `8.4.28` + isolated PostgreSQL 17 clone (`d2-2d-pg` / `vividworks_2d_clone`, dipulihkan daripada backup tahan lama `vividworks_staging_db.dump`).
- **Perubahan Kod / DB Produksi / Cloudflare:** **Tiada.** 6 fail untracked di `laravel/` tidak disentuh.
- **Status Akhir:** **`MODULE 2D PARTIALLY VERIFIED — RESIDUAL BLOCKERS REMAIN`**

---

## 1. Ringkasan Eksekutif (Section 11 Matrix)

| Komponen | Status | Kaedah Pengesahan & Catatan |
|---|---|---|
| Baseline audit | **VERIFIED** | Branch `redesign/gosme-dashboard-d2`, HEAD `e5ddeab`, 6 untracked `laravel/` intact, semua 5 flags OFF |
| Reserved slug parity | **PASS** | `shared/reserved-subdomains.json` (`29` slug) sepadan merentas Worker, Laravel config, & Collector |
| Worker build | **PASS** | `wrangler deploy --env staging --dry-run` (`7.22 KiB`, gzip `2.41 KiB`), `EXPECTED_SLUGS=29`, `MISSING_IN_BUNDLE=[]` |
| Staging HTML cache | **BLOCKED** | Ujian automatik Worker **PASS** (`public, max-age=0, must-revalidate`); ujian **live Cloudflare edge** disekat kerana `demo-*.gosme.my` berkongsi `gosme-site-delivery-production` (deploy Worker produksi dilarang) |
| Manifest cache | **BLOCKED** | Ujian automatik Worker **PASS** (`public, max-age=0, must-revalidate` + `ETag`); live edge disekat oleh sebab yang sama |
| Hashed assets | **FAIL** *(gap reka bentuk)* | Header `immutable` berfungsi dalam kod Worker, tetapi renderer semasa menjana path tidak berhash (`assets/site.css`) — berisiko CSS lama dicache 1 tahun selepas republish |
| ETag revalidation | **BLOCKED** | Ujian automatik Worker **PASS** (`If-None-Match` → `304`; update/rollback → `200` ETag baharu); live edge disekat oleh sebab yang sama |
| Publish/update | **PASS** | Diuji sebenar pada isolated PG17 clone (`STEP_1_PUBLISH` & `STEP_2_UPDATE`) dengan mock KV transport |
| Rollback | **PASS** | Diuji sebenar pada isolated PG17 clone (`STEP_3_ROLLBACK` mengembalikan `release_id` V1 & KV `PUT`) |
| Unpublish | **PASS** | Diuji sebenar pada isolated PG17 clone (`STEP_4_UNPUBLISH`: `active_release_id=NULL`, `DELETE` KV, `releases=2` & `project` dikekalkan) |
| Slug/parent host change | **PASS** | Diuji sebenar pada isolated PG17 clone (`STEP_5_SLUG_CHANGE` & `STEP_6_PARENT_HOST_CHANGE`: kunci lama `DELETE`, kunci baharu `PUT`) |
| Cascade validation | **PASS** *(Eloquent)* / **Residual Risk** *(Raw SQL)* | Eloquent `delete()` memanggil KV `DELETE`; raw SQL `DELETE FROM tenants` memintas hook (`kv_calls=[]`) |
| Regression tests | **PASS** | Worker: `9/9 PASS` (`0` fail, `0` skip) · Laravel PHPUnit: `35 tests, 27 passed, 0 failed, 8 skipped, 143 assertions` · `php -l`: `0` ralat |

---

## 2. Fasa A — Baseline Audit

- **VERIFIED:** Branch `redesign/gosme-dashboard-d2`, HEAD `e5ddeab` (16 fail dalam Module 2C), 6 fail untracked di `laravel/` kekal tidak berubah, semua 5 flags (`CUSTOM_DOMAINS_ENABLED`, `HOSTING_USAGE_SCHEDULER_ENABLED`, `HOSTING_USAGE_ENFORCEMENT_ENABLED`, `HOSTING_USAGE_BANDWIDTH_ENABLED`, `HOSTING_USAGE_BANDWIDTH_SOURCE`) kekal OFF (`false` / `none`).
- **VERIFIED:** `shared/reserved-subdomains.json` mengandungi 29 slug kanonik.
- **VERIFIED:** `workers/gosme-site-delivery/src/index.ts` melaksanakan `cacheControlForPath()`, `ETag: "{output_sha256}"`, dan `If-None-Match` → `304`.
- **VERIFIED:** Hook `deleting` wujud pada `SitePublication`, `Project`, dan `Tenant`.
- **BLOCKED:** Pengesahan HTTP langsung di edge `demo-*.gosme.my` (memerlukan deploy ke Worker `gosme-site-delivery-production` yang dilarang oleh skop Module 2D).

---

## 3. Fasa B — Reserved Slug Parity & Worker Build

- **Real Wrangler Dry-Run Build:**
  - Command: `npx wrangler deploy --env staging --dry-run --outdir /tmp/d2-2d-worker-bundle`
  - Output: `Total Upload: 7.22 KiB / gzip: 2.41 KiB` (`BUNDLE_BYTES=7392`), **`EXPECTED_SLUGS=29`, `MISSING_IN_BUNDLE=[]`, `BUNDLE_CHECK_OK=YES`**.
- **Laravel & Collector Parity:** `ReservedSubdomainsParityTest` **PASS** (29 slug sepadan, case-insensitive, `config('site-publishing.custom_domains_enabled') === false`).
- **Nota Deployment Path:** `laravel/config/site-publishing.php` menggunakan fallback 29 slug yang sama sekiranya `../shared/reserved-subdomains.json` tiada dalam container build terasing.

---

## 4. Fasa C — Cache Policy & Hashed Assets Finding

- **HTML & `manifest.json`:** Keputusan reka bentuk Module 2C (`OD-05-03`) mengesahkan kedua-duanya menggunakan `public, max-age=0, must-revalidate` + `ETag: "{output_sha256}"`. Ujian automatik Worker mengesahkan `200` (publish awal), `304` (`If-None-Match` sepadan), `200` ETag baharu (update), dan `200` ETag asal (rollback).
- **Live Edge Staging:** **BLOCKED** — tiada Worker staging berasingan dengan route aktif (`demo-*` berkongsi `gosme-site-delivery-production`).
- **Gap Sebenar Dikesan (`FAIL` pada keperluan hashed assets):** Release semasa menyimpan fail CSS sebagai path statik tidak berhash (`assets/site.css`). Dengan `public, max-age=31536000, immutable` pada `assets/*`, perubahan CSS dalam release baharu boleh tersangkut pada cache pelayar sehingga 1 tahun. **Cadangan:** Sama ada hash nama fail aset (`assets/site.<sha256>.css`) atau turunkan `assets/site.css` kepada `must-revalidate` sehingga hashing dilaksanakan.

---

## 5. Fasa E — Unpublish Guard & Raw-SQL Cascade Proof

- **Eloquent hooks (`PASS`):** `SitePublicationUnpublishGuardTest` membuktikan `SitePublication::delete()`, `Project::delete()`, dan `Tenant::delete()` kesemuanya memanggil KV `DELETE`.
- **Raw SQL Cascade Bypass (`STEP_7_RAW_SQL_CASCADE` pada PG17 clone):**
  - `DELETE FROM tenants WHERE id = ?` → **`pub_remaining=0`, `rel_remaining=0`, `kv_calls=[]`**.
  - **Residual Risk (Tinggi):** PostgreSQL `ON DELETE CASCADE` memintas Eloquent `deleting` hooks apabila pemadaman dibuat secara raw SQL. **Cadangan:** Tukar FK `site_publications.tenant_id` / `created_by_user_id` kepada `ON DELETE RESTRICT` dalam migration berasingan selepas kelulusan pemilik.

---

## 6. Fasa F — Regression Tests

- **Worker (`tsc --noEmit` + `npm test`):** `0` TypeScript errors · **`9 passed, 0 failed, 0 skipped`** (`5795ms`).
- **PHP Syntax (`php -l`):** **`0` ralat** merentas semua 8 fail PHP Module 2C.
- **Laravel PHPUnit (`PHP 8.4.28`, SQLite `:memory:`, 10 suites):** **`Tests: 35, Assertions: 143, Passed: 27, Failed: 0, Skipped: 8`** (`00:00.646`).
  - *Nota:* 8 ujian yang `skipped` berasal daripada feature test sedia ada (`SitePublication*` / `SiteReleasePublishTest`) yang memerlukan persekitaran luaran/renderer penuh.
- **Pembersihan:** `d2-2d-pg`, `d2-2d-net`, dan `/tmp/d2-2d-verify` telah dipadam sepenuhnya (`NONE` berbaki).

---

## 7. Residual Risks & Cadangan Seterusnya

1. **Tinggi — Unhashed `assets/site.css` + header `immutable`:** Hash nama fail aset atau tukar header `assets/site.css` sebelum deploy Worker produksi.
2. **Tinggi — Raw SQL `ON DELETE CASCADE` bypass:** Pertimbangkan migration `ON DELETE RESTRICT` dengan kelulusan pemilik.
3. **Sederhana — Live Cloudflare Edge validation belum dijalankan:** Memerlukan kelulusan deploy Worker (atau laluan Worker staging berasingan) untuk menguji header HTTP sebenar di edge.
4. **Sederhana — Cloudflare for SaaS (`OD-05-01`):** Kekal **`DEFERRED` / `NOT READY`**.
5. **Kelayakan Penerimaan Module 2D:** Layak diterima secara **separa (`PARTIALLY VERIFIED`)** untuk asas kod, parity, build Worker, dan lifecycle DB PG17. Tidak boleh ditandakan `COMPLETE` sehingga live edge cache test dan isu `assets/site.css` diselesaikan.

---

**`MODULE 2D PARTIALLY VERIFIED — RESIDUAL BLOCKERS REMAIN`**
