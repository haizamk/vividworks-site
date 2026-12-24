# GOSME D2 — MODULE 2E: ASSET FINGERPRINTING REPORT

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `d52e6ad` (`docs(audit): add D2 Module 2D staging validation and lifecycle evidence reports`)
- **Status Komponen:** **`PASS — VERIFIED (LOCAL/ISOLATED); LIVE EDGE PENDING SEPARATE STAGING WORKER`**

---

## 1. Fasa A — Audit Renderer Sedia Ada (Sebelum Pembaikan)

- `packages/sitespec-renderer/src/render/engine.ts` menulis CSS ke nama fail statik **`assets/site.css`** dan memautkan `../assets/site.css` dalam setiap halaman HTML.
- `workers/gosme-site-delivery/src/index.ts` memberikan `Cache-Control: public, max-age=31536000, immutable` kepada semua laluan selain `.html` dan `manifest.json` — termasuk `assets/site.css`.
- `laravel/app/Support/SiteRender/SiteReleaseFileResponse.php` juga menghantar `public, max-age=31536000, immutable` kepada **semua** fail (termasuk HTML & CSS tidak berhash).

## 2. Fasa B — Pembaikan CSS Content Fingerprinting

| Fail | Perubahan |
|---|---|
| `packages/sitespec-renderer/src/render/engine.ts` | Kira `cssHash = sha256Hex(css).slice(0, 12)` → output **`assets/site.${cssHash}.css`**, rekod dalam `manifest.json`, dan pautkan `../assets/site.${cssHash}.css` dalam setiap HTML release. |
| `workers/gosme-site-delivery/src/index.ts` | Tambah `isFingerprintedAssetPath()` (`/^assets\/.+[.-][a-f0-9]{8,64}\.[a-z0-9]+$/i`). Hanya aset berhash menerima `immutable`; HTML, `manifest.json`, dan aset tidak berhash (cth. legacy `assets/site.css`) menerima `public, max-age=0, must-revalidate`. |
| `laravel/app/Support/SiteRender/SiteReleaseFileResponse.php` | Selaraskan `cacheControlFor()` supaya hanya aset berhash menerima `immutable`. |
| `packages/sitespec-renderer/test/render-golden.test.js` | Semak `assets/site.<12-hex>.css` dalam manifest & HTML; tambah ujian perubahan warna tema menghasilkan nama fail CSS dan `output_sha256` baharu. |
| `workers/gosme-site-delivery/test/cache-policy.test.ts` | Liputi semua 7 kes: initial publish, `manifest.json`, fingerprinted CSS (`immutable`), legacy unhashed CSS (`must-revalidate`), `If-None-Match` → `304`, republish V2 (`css1` → `404` bawah V2), rollback V1 (`css2` → `404` bawah V1). |
| `laravel/tests/Unit/Hosting/SiteReleaseCacheHeaderTest.php` | Ujian unit baharu mengesahkan `SiteReleaseFileResponse::cacheControlFor()`. |
| `laravel/tests/Feature/SiteReleasePublishTest.php` & `SiteRenderIntegrationTest.php` | Kemas kini semakan path CSS dinamik daripada `manifest.json` + pengesahan header `Cache-Control`. |

## 3. Keputusan Ujian Automatik (Fasa D)

- **`@vividworks/sitespec-renderer` (`npm run test`):** `tsc` build OK · **`30 passed, 0 failed, 0 skipped`** (`2.58s`).
- **`shared/previewHtmlForEditor.test.mjs`:** **`3 passed, 0 failed`** (`2.27s`).
- **`@vividworks/gosme-site-delivery` (`typecheck` + `test` + `wrangler --dry-run`):** `0` ralat TS · **`9 passed, 0 failed`** (`6.74s`) · bundle **`7.46 KiB` (`2.50 KiB` gzip)**.
- **Laravel PHPUnit (`PHP 8.4.28`, `11` suites):** **`Tests: 36, Assertions: 147, Passed: 28, Failed: 0, Skipped: 8`** · `php -l`: **`0` ralat**.

## 4. Kesan & Nota Keserasian

- `packages/sitespec-renderer/dist/` tidak dijejak Git (`untracked`/ignored); bina semula diperlukan semasa CI/deployment renderer VM100 sebelum publish release baharu.
- Sebarang release lama yang masih menggunakan `assets/site.css` secara automatik menerima `public, max-age=0, must-revalidate` (selamat — tidak lagi tersangkut `immutable`).
- **Belum disahkan di Cloudflare edge sebenar:** lihat `GOSME-D2-MODULE-2E-STAGING-EDGE-READINESS.md`.
