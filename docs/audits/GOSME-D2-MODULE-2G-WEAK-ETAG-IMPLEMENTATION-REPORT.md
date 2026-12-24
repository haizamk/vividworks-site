# GOSME D2 — MODULE 2G: WEAK ETAG IMPLEMENTATION REPORT

- **Tarikh & Masa (MYT):** 24 Disember 2026, ~23:49 MYT (`UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `22fdded` (`feat(staging-edge): isolate staging Worker route and record Module 2F live verification`)
- **Status Akhir:** **`MODULE 2G PARTIALLY COMPLETE — CLOUDFLARE ETAG LIMITATION REMAINS`**

---

## 1. Phase A — Read-Only Investigation

- Sebelum Module 2G, `workers/gosme-site-delivery/src/index.ts` menjana strong `ETag: "${index.output_sha256}"` untuk semua laluan (termasuk `.html`).
- `ifNoneMatchMatches()` tidak menolak lowercase `w/` atau entity-tag tidak berpetik/kosong secara ketat mengikut RFC 9110.
- Staging Worker `gosme-site-delivery-staging` (`edge-staging.gosme.my/*`) disahkan 100% terasing daripada `gosme-site-delivery-production`.

## 2. Phase B — Perubahan Implementasi

| Fail | Perubahan |
|---|---|
| `workers/gosme-site-delivery/src/index.ts` | Tambah `etagForPath()`: `.html` menjana weak **`W/"<output_sha256>"`**, manakala `manifest.json` & `.css` kekal strong **`"<output_sha256>"`**. Tambah `parseOpaqueTag()` dan ketatkan `ifNoneMatchMatches()` mengikut semantik RFC 9110 weak comparison (case-sensitive `W/`, petikan wajib, reject empty/malformed, sokong senarai comma-separated & `*`). Polisi `Cache-Control` dan CSS fingerprinting **tidak diubah**. |
| `workers/gosme-site-delivery/test/cache-policy.test.ts` | Tambah/kemas kini ujian bagi kesemua 8 senario wajib (weak HTML `ETag`, matching weak `If-None-Match` → `304`, matching strong `If-None-Match` → `304` GET/HEAD, non-matching/malformed/lowercase `w/` → `200`, updated HTML V2 → `200` ETag baharu, rollback V1 → `200` ETag asal, `manifest.json` strong `ETag` + `304`, fingerprinted CSS strong `ETag` + `immutable`). |

## 3. Phase C — Keputusan Ujian Automatik

| Suite | Keputusan Sebenar |
|---|---|
| `@vividworks/gosme-site-delivery` (`tsc --noEmit` + `npm test`) | `0` TS errors · **`9 passed, 0 failed, 0 skipped`** (`4.37s`) |
| Wrangler staging dry-run | **`8.05 KiB` / gzip `2.64 KiB`** (0 production bindings) |
| `@vividworks/sitespec-renderer` (`npm run build && test`) | **`30 passed, 0 failed, 0 skipped`** (`0.21s`) |
| `shared/previewHtmlForEditor.test.mjs` | **`3 passed, 0 failed`** (`0.16s`) |
| Laravel PHPUnit (`PHP 8.4.28`, `11` suites) | **`Tests: 36, Assertions: 147, Passed: 28, Failed: 0, Skipped: 8`** (`0.67s`, `CLEANUP_2G_OK=YES`) |

## 4. Ringkasan Dapatan Staging

- Deployment `gosme-site-delivery-staging` berjaya (`etag: 834d615fbab902c30fae760471246ca583c6e99102f2a7`).
- **Cloudflare Edge tetap menanggalkan header keluar `ETag` bagi `text/html` walaupun dalam format weak `W/"..."`**, manakala `manifest.json` dan `.css` mengekalkannya. Tiada workaround tetapan zon dibuat mengikut arahan.
