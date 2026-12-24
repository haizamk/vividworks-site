# GOSME D2 — MODULE 2H: FINAL REGRESSION & STAGING SMOKE REPORT

- **Branch / Baseline Commit:** `redesign/gosme-dashboard-d2` @ `2f70a13`
- **Tarikh & Masa (MYT):** 24 Disember 2026, ~23:57 MYT (`2026-12-24T15:57Z`)
- **Perubahan Kod Aplikasi:** **TIADA** (tiada regresi ditemui)
- **Status Akhir:** **`PASS — WITH 21 PRE-EXISTING ENVIRONMENT-SKIPPED PHPUNIT TESTS DOCUMENTED`**

---

## 1. Suite Ujian Tempatan (Node / TypeScript / Wrangler)

| Suite / Pemeriksaan | Perintah | Jumlah | Lulus | Gagal | Skip | Nota |
|---|---|---:|---:|---:|---:|---|
| `@vividworks/sitespec-renderer` | `npm --prefix packages/sitespec-renderer test` | 30 | **30** | 0 | 0 | Build `tsc` + semua template & test fingerprinting lulus (`1836ms`) |
| `shared/previewHtmlForEditor.test.mjs` | `node --test shared/previewHtmlForEditor.test.mjs` | 3 | **3** | 0 | 0 | Adaptasi CSS & HTML editor lulus (`1266ms`) |
| `@vividworks/gosme-site-delivery` typecheck | `npm --prefix workers/gosme-site-delivery run typecheck` | — | **PASS** | 0 | 0 | `tsc --noEmit` bersih tanpa ralat |
| `@vividworks/gosme-site-delivery` unit tests | `npm --prefix workers/gosme-site-delivery test` | 9 | **9** | 0 | 0 | Weak HTML ETag, RFC 9110, reserved parity, routing lulus (`3452ms`) |
| Wrangler staging bundle dry-run | `cd workers/gosme-site-delivery && npx wrangler deploy --env staging --dry-run` | — | **PASS** | 0 | 0 | `Total Upload: 8.05 KiB / gzip: 2.64 KiB`; hanya binding staging (`00c24917...`, `vividworks-site-releases-staging`, `STAGING_SLUG_PREFIX="edge-staging"`) |

---

## 2. Pengesahan PHP Lint & 12 Suite PHPUnit (`ag-coolify`, PHP `8.4.28`, SQLite `:memory:`)

### A. PHP Syntax Lint (`php -l`)

Kesemua **10** fail PHP berkaitan Module 1B/2C/2E disemak tanpa ralat sintaks:
- `app/Models/Project.php` — PASS
- `app/Models/SitePublication.php` — PASS
- `app/Models/Tenant.php` — PASS
- `app/Support/SitePublish/SitePublicationActivator.php` — PASS
- `app/Support/SiteRender/SiteReleaseFileResponse.php` — PASS
- `app/Services/Hosting/Bandwidth/HostnameTenantMapper.php` — PASS
- `app/Services/Hosting/Bandwidth/CloudflareBandwidthCollectorService.php` — PASS
- `app/Services/Hosting/Bandwidth/CloudflareGraphqlBandwidthClient.php` — PASS
- `config/site-publishing.php` — PASS
- `config/hosting-usage.php` — PASS

### B. Keputusan PHPUnit Mengikut Suite (12 Suite)

- **Jumlah Keseluruhan:** `Tests: 49, Passed: 28, Failed: 0, Skipped: 21, Assertions: 147` (`PHPUnit 12.5.40`, `PHP 8.4.28`, masa `0.734s`)
- **Direktori Sementara:** `/tmp/d2-2h-verify` telah dipadam selepas ujian (`CLEANUP_DONE=YES`).

| # | Suite PHPUnit | Jumlah | Lulus | Gagal | Skip | Status |
|---|---|---:|---:|---:|---:|---|
| 1 | `tests/Unit/Hosting/BandwidthCollectorUnitTest.php` | 6 | **6** | 0 | 0 | `PASS` |
| 2 | `tests/Feature/HostingBandwidthCollectorTest.php` | 5 | **5** | 0 | 0 | `PASS` |
| 3 | `tests/Feature/HostingUsageApiTest.php` | 4 | **4** | 0 | 0 | `PASS` |
| 4 | `tests/Unit/Hosting/ReservedSubdomainsParityTest.php` | 1 | **1** | 0 | 0 | `PASS` |
| 5 | `tests/Feature/SitePublicationUnpublishGuardTest.php` | 5 | **5** | 0 | 0 | `PASS` |
| 6 | `tests/Unit/SitePublishCloudflareDeliveryTest.php` | 3 | **3** | 0 | 0 | `PASS` |
| 7 | `tests/Unit/SitePublishSlugTest.php` | 3 | **3** | 0 | 0 | `PASS` |
| 8 | `tests/Unit/Hosting/SiteReleaseCacheHeaderTest.php` | 1 | **1** | 0 | 0 | `PASS` |
| 9 | `tests/Feature/SitePublicationHostTest.php` | 2 | 0 | 0 | **2** | `SKIPPED` *(perlu runtime renderer Node)* |
| 10 | `tests/Feature/SitePublicationRollbackTest.php` | 3 | 0 | 0 | **3** | `SKIPPED` *(perlu runtime renderer Node)* |
| 11 | `tests/Feature/SiteReleasePublishTest.php` | 3 | 0 | 0 | **3** | `SKIPPED` *(perlu runtime renderer Node)* |
| 12 | `tests/Feature/SiteRenderIntegrationTest.php` | 13 | 0 | 0 | **13** | `SKIPPED` *(perlu runtime renderer Node)* |

> **Nota Ketelusan:** 21 ujian yang dilangkau (`SKIPPED`) **TIDAK** dilaporkan sebagai lulus (`PASS`). Ia berlaku kerana kontena ujian PHP (`vividworks-platform-staging:20261128T142623Z`, SQLite `:memory:`) tidak memasang binari CLI renderer Node. Bukti kitaran hidup penerbitan/rollback telah pun dijalankan berasingan dalam Module 2D (isolated PG17) dan live edge staging (Module 2F/2G/2H).

---

## 3. Live Staging Final Smoke Test (`https://edge-staging.gosme.my/`)

| Langkah | Request | HTTP | `Cache-Control` | `ETag` Keluar | Bukti Tambahan | Status |
|---|---|---:|---|---|---|---|
| **S1** | `GET /` (V1 `rel-2f-v1-20261224`) | `200` | `public, max-age=0, must-revalidate` | *(tiada — diterima `OD-06-01`)* | HTML paut `assets/site.6204791eea05.css`; `x-vividworks-output-sha256: 5c823263...cc3c` | `PASS` (`OD-06-01`) |
| **S2** | `GET /manifest.json` (V1) | `200` | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` | `content-type: application/json; charset=utf-8` | `PASS` |
| **S3** | `GET /manifest.json` + `If-None-Match` | **`304`** | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` | Revalidation bersyarat berfungsi | `PASS` |
| **S4** | `GET /assets/site.6204791eea05.css` (V1) | `200` | `public, max-age=31536000, immutable` | `"5c823263...cc3c"` | CSS berhash menerima `immutable` + strong `ETag` | `PASS` |
| **S5** | `GET /assets/site.css` (legacy unhashed) | `200` | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` | **BUKAN** `immutable` | `PASS` |
| **S6** | Tukar KV → V2 (`rel-2f-v2-20261224`), `GET /` | `200` | `public, max-age=0, must-revalidate` | *(tiada — `OD-06-01`)* | HTML bertukar ke `assets/site.c9a31bdbf119.css`; CSS → `200 immutable` | `PASS` |
| **S7** | Rollback KV → V1 (`rel-2f-v1-20261224`), `GET /` | `200` | `public, max-age=0, must-revalidate` | *(tiada — `OD-06-01`)* | HTML kembali ke `assets/site.6204791eea05.css`; CSS → `200 immutable` | `PASS` |

*(Laluan `edge-staging.gosme.my`, Worker `gosme-site-delivery-staging`, dan KV/R2 staging dikekalkan hidup dan menunjuk kepada fixture V1 `rel-2f-v1-20261224`.)*
