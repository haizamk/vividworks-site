# GOSME D2 — MODULE 2H: PRODUCTION ISOLATION & RUNTIME CONTROL REPORT

- **Branch / Baseline Commit:** `redesign/gosme-dashboard-d2` @ `2f70a13`
- **Tarikh & Masa Pengesahan (MYT):** 24 Disember 2026, ~23:57 MYT (`2026-12-24T15:57Z`)
- **Status Akhir:** **`VERIFIED — PRODUCTION UNCHANGED, ALL 5 FLAGS OFF`**

---

## 1. Pengesahan Sumber Cloudflare (Account `c94c29ad05e4f2515ebfe1163b150478` / Zone `gosme.my`)

| Komponen | Nilai Disahkan | Perbandingan Baseline | Status |
|---|---|---|---|
| Production Worker (`gosme-site-delivery-production`) | `etag: 81c3c6d47da0057356ae9310b2cd788383049feea4891f20ac4309fc75e94f31` · `modified_on: 2026-12-20T10:41:56.066531Z` | Tidak berubah sejak 20 Dis 2026 | `PASS` |
| Staging Worker (`gosme-site-delivery-staging`) | `etag: 834d615fbab902c30fae760471246ca583c687589e423bd9ebd3c6e99102f2a7` · `modified_on: 2026-12-24T15:47:44.943143Z` | Kekal pada deploy Module 2G (dikekalkan) | `PASS` |
| Worker Routes (`3` jumlah) | `*.gosme.my/*` → prod · `app.gosme.my/*` → `null` · `edge-staging.gosme.my/*` → staging | Tiada pertindihan laluan | `PASS` |
| DNS Records (`9` jumlah) | 8 rekod asal (`app`, `*.gosme.my`, `gosme.my`, `rsend`, `send`, `MX`, `_dmarc`, `resend._domainkey`) + `edge-staging.gosme.my` (`A 192.0.2.1`, proxied) | Tiada perubahan rekod produksi | `PASS` |
| Production KV (`7b71affcbee8403d8fb2bcd7f6ff9985`) | `0` keys | Tidak berubah | `PASS` |
| Staging KV (`00c24917ab1b43f987238912683a16ab`) | `1` key (`pub:gosme.my:edge-staging` → V1 `rel-2f-v1-20261224`) | Dipulihkan selepas smoke test V2 | `PASS` |
| Production R2 (`vividworks-site-releases-production`) | `1` objek (`media-library/fnb/hero-1797770577719-9q2kvvkv.jpg`, `767,446` B) | Aset media dikongsi terpelihara | `PASS` |
| Staging R2 (`vividworks-site-releases-staging`) | `7` objek fixture ujian V1 & V2 | Dikekalkan untuk ujian masa hadapan | `PASS` |

---

## 2. Pengesahan Pangkalan Data (`ag-centralpg` — Read-Only `SELECT count(*)`)

| Pangkalan Data | `users` | `tenants` | `projects` | `site_publications` | `site_releases` | Status |
|---|---:|---:|---:|---:|---:|---|
| `vividworks_production_db` | `4` | `3` | `0` | `0` | `0` | `PASS` (identik dengan baseline pasca-reset) |
| `vividworks_staging_db` | `79` | `34` | `0` | `0` | `0` | `PASS` (identik dengan baseline pasca-reset) |

---

## 3. Pengesahan Domain Teras (`curl`)

| URL | Status HTTP | Nota | Status |
|---|---|---|---|
| `https://gosme.my/` | `HTTP/2 200` | `cache-control: public, max-age=0` | `PASS` |
| `https://app.gosme.my/` | `HTTP/2 200` | `cache-control: public, max-age=0` | `PASS` |
| `https://www.gosme.my/` | `HTTP/2 301` | Redirect ke `https://gosme.my/` (`server: cloudflare`) | `PASS` |

---

## 4. Pengesahan Lima Kawalan Runtime (`OFF`)

Disahkan secara langsung dalam kod konfigurasi Laravel:

| Flag | Lokasi | Nilai Default | Status |
|---|---|---|---|
| `CUSTOM_DOMAINS_ENABLED` | `laravel/config/site-publishing.php:70` | `false` | `OFF` (`PASS`) |
| `HOSTING_USAGE_SCHEDULER_ENABLED` | `laravel/config/hosting-usage.php:11` | `false` | `OFF` (`PASS`) |
| `HOSTING_USAGE_ENFORCEMENT_ENABLED` | `laravel/config/hosting-usage.php:17` | `false` | `OFF` (`PASS`) |
| `HOSTING_USAGE_BANDWIDTH_ENABLED` | `laravel/config/hosting-usage.php:23` | `false` | `OFF` (`PASS`) |
| `HOSTING_USAGE_BANDWIDTH_SOURCE` | `laravel/config/hosting-usage.php:29` | `'none'` | `OFF` (`PASS`) |

---

## 5. Pengesahan Integriti Git & Fail Tidak Berkaitan

- **Branch:** `redesign/gosme-dashboard-d2`
- **Enam fail untracked asal dalam `laravel/`:** tidak disentuh, tidak dipadam, tidak di-stage:
  1. `laravel/app/Http/Controllers/Api/MediaLibraryController.php`
  2. `laravel/app/Models/MediaAsset.php`
  3. `laravel/app/Services/PayPalGracePeriodService.php`
  4. `laravel/app/Services/WebpImageCompressor.php`
  5. `laravel/database/migrations/2026_12_20_210000_create_media_assets_table.php`
  6. `laravel/database/migrations/2026_12_20_211000_add_grace_period_to_billing_subscriptions.php`
- **Tiada** merge ke `main`, tiada `git push`, tiada deployment produksi, tiada migration produksi dijalankan.
