# GOSME D2 MODULE 1B — BANDWIDTH COLLECTOR IMPLEMENTATION

- **Tarikh:** 24 Disember 2026
- **Branch:** `redesign/gosme-dashboard-d2`
- **Decision ID:** `GOSME-D2-OD-02` (`APPROVED`)
- **Rujukan Audit:** `docs/audits/GOSME-D2-MODULE-1B-BANDWIDTH-METERING-ARCHITECTURE-AUDIT.md` (`3403b2d`)
- **Rujukan D2 Module 1:** `5bb121f`

---

## 1. Kawalan Persekitaran (Semua Kekal OFF)

```env
HOSTING_USAGE_SCHEDULER_ENABLED=false
HOSTING_USAGE_ENFORCEMENT_ENABLED=false
HOSTING_USAGE_BANDWIDTH_SOURCE=none
HOSTING_USAGE_BANDWIDTH_ENABLED=false
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_ZONE_ID=
```

### Penyediaan Secret Cloudflare (Tanpa Nilai Token)
- Cipta API token *read-only* dengan skop minimum: **`Zone:Analytics:Read`** pada zon **`gosme.my`** sahaja.
- Simpan `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ZONE_ID` sebagai *environment secret* pada platform deployment (Coolify / staging secret manager).
- **Dilarang** menyimpan token dalam source code, database, fail `.env` yang di-commit, atau log. `CloudflareGraphqlBandwidthClient` menapis/redact nilai token sekiranya ia muncul dalam mesej ralat.

---

## 2. Seni Bina & Keputusan Rasmi (`GOSME-D2-OD-02`)

| Keputusan | Status | Implementasi |
|---|---|---|
| **OD-02-01** — Cloudflare GraphQL (`httpRequestsAdaptiveGroups`) | `APPROVED` | `CloudflareGraphqlBandwidthClient` menggunakan medan kanonik `clientRequestHttpHost`, `cacheStatus`, `sum.edgeResponseBytes`, `count`. |
| **OD-02-02** — Token `Zone:Analytics:Read` (`gosme.my` sahaja) | `APPROVED` | Dibaca dari env `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ZONE_ID`; jika tiada, mengembalikan `MISSING_CONFIG` / `SKIPPED`. |
| **OD-02-03** — Capability URL `/api/site-releases/*` dikecualikan | `APPROVED` | Dihoskan pada `api.vividworks.my` (luar zon `gosme.my`). Tiada *origin byte logging* ditambah untuk mencampurkannya ke kuota pelanggan. |
| **OD-02-04** — Final sync bulan lepas pada 1hb, `00:15 MYT` | `APPROVED` | `CloudflareBandwidthCollectorService::runMonthEndFinalSyncAndRollover()` & `hosting:sync-bandwidth --final-month-end`. Tempoh baharu tetap bermula `00:00 MYT`. |
| **OD-02-05** — Custom Domains wajib melalui Cloudflare for SaaS | `APPROVED` | Dasar reka bentuk untuk D2 Module 2; tiada laluan terus ke VPS tanpa pengukuran. |
| **OD-02-06** — Isu DB `vividworks-platform-staging-api` berasingan | `APPROVED` | Tidak disentuh dalam tugas ini; perlu tiket ops berasingan. |

---

## 3. Komponen Utama Yang Dibina

- **Migration:** `laravel/database/migrations/2026_12_24_220000_evolve_tenant_bandwidth_daily_for_cloudflare_graphql.php`
  - Mengevolusikan `tenant_bandwidth_daily` kepada `UNIQUE (tenant_id, usage_date, hostname, source)` dengan `hostname`, `cache_hit_bytes`, `cache_miss_bytes`, `unknown_cache_bytes`, `request_count`, `window_start`, `window_end`, `synced_at`.
  - Mencipta `hosting_bandwidth_unmapped_daily` (`UNIQUE (usage_date, hostname, source)`) untuk kuarantin hostname tidak berpadanan (`demo-*`, `app.gosme.my`, `www.gosme.my`, `m.gosme.my`, reserved subdomains, foreign host, unknown host).
  - Mencipta `hosting_bandwidth_sync_runs` untuk audit status operasi (`SUCCESS` | `PARTIAL` | `FAILED` | `SKIPPED` | `INCOMPLETE`).
- **Models:** `TenantBandwidthDaily`, `HostingBandwidthUnmappedDaily`, `HostingBandwidthSyncRun`.
- **Services (`App\Services\Hosting\Bandwidth\`):**
  - `BandwidthFetchResult`
  - `CacheStatusClassifier` (`hit`/`revalidated`/`stale` → hit; `miss`/`none`/`dynamic`/`expired`/`bypass`/`updating` → miss; lain → `unknown` & dilog)
  - `HostnameTenantMapper` (strict `parent_host = 'gosme.my'`, `active_release_id IS NOT NULL`, tolak `demo-*` & reserved)
  - `CloudflareGraphqlBandwidthClient` (timeout, bounded retry, truncation → `INCOMPLETE`, token redaction)
  - `CloudflareBandwidthCollectorService` (idempotent **upsert-overwrite**, tiada `+=`, perlindungan bulan tertutup `OD-01`, *grace sync* `00:15 MYT`)
- **Command & Scheduler Guard:**
  - `php artisan hosting:sync-bandwidth [--date=YYYY-MM-DD] [--final-month-end] [--force]`
  - Dijadualkan dalam `laravel/routes/console.php` **hanya** apabila `HOSTING_USAGE_SCHEDULER_ENABLED=true` **dan** `HOSTING_USAGE_BANDWIDTH_ENABLED=true`.
- **API Guard (`TenantHostingUsageController`):**
  - `bandwidth.available` hanya `true` apabila `HOSTING_USAGE_BANDWIDTH_ENABLED=true` dan `HOSTING_USAGE_BANDWIDTH_SOURCE` ialah `'cloudflare_graphql'` (atau `'cloudflare'`).

---

## 4. Runbook Operasi Staging (Manual)

### Jalankan Sync Harian Secara Manual
```bash
php artisan hosting:sync-bandwidth --date=2026-12-24 --force
```

### Jalankan Final Sync & Rollover OD-01 Secara Manual
```bash
php artisan hosting:sync-bandwidth --final-month-end --force
```

### Semak Rekod Daily Buckets & Monthly Aggregation (SQL Read-Only)
```sql
SELECT usage_date, hostname, source, bytes_sent, cache_hit_bytes, cache_miss_bytes, unknown_cache_bytes, request_count
FROM tenant_bandwidth_daily
ORDER BY usage_date DESC, hostname ASC
LIMIT 50;

SELECT period_key, tenant_id, disk_used_bytes, bandwidth_used_bytes, closed_at
FROM tenant_hosting_usage_monthly
ORDER BY closed_at DESC
LIMIT 20;

SELECT hostname, reason, bytes_sent, request_count
FROM hosting_bandwidth_unmapped_daily
ORDER BY usage_date DESC
LIMIT 30;

SELECT started_at, mode, status, usage_date, hostname_count, tenant_count, records_inserted, records_updated, records_skipped, unmapped_records, error_message
FROM hosting_bandwidth_sync_runs
ORDER BY started_at DESC
LIMIT 20;
```

### Pengendalian Failed Final Sync
1. Jika `--final-month-end` gagal (`FAILED` atau `INCOMPLETE`), rollover **tidak dijalankan** dan bulan sebelumnya **tidak ditutup**.
2. Data sah sedia ada kekal terpelihara (tiada overwrite kepada `0`).
3. Semak `error_message` dalam `hosting_bandwidth_sync_runs`.
4. Setelah sambungan/token pulih, jalankan semula `php artisan hosting:sync-bandwidth --final-month-end --force` — proses adalah **idempotent**.

---

## 5. Batasan Sumber Data & Nota Masa Hadapan
- **Retention & Adaptive Sampling:** Dataset `httpRequestsAdaptiveGroups` pada pelan Cloudflare Free mempunyai had retensi dan potensi *adaptive sampling* pada trafik tinggi. Poll berkala ke PostgreSQL mengurangkan risiko kehilangan retensi; naik taraf ke **Workers Analytics Engine** disyorkan apabila trafik produksi membesar.
- **Sejarah Pemilikan Slug:** Sistem belum menyimpan sejarah pemindahan slug (`active_from`/`active_to`); cadangan berasingan diperlukan sebelum pemindahan slug dibenarkan secara meluas.
- **Pengecualian Capability URL (`OD-02-03`):** Trafik `GET /api/site-releases/{releaseId}/{filePath}` pada `api.vividworks.my` sengaja dikecualikan daripada kuota pelanggan dan bukan data yang hilang.
- **Kuota Produk:** Starter `5 GB` · Grow `50 GB` · Pro `200 GB` · Elite `Custom` (`null` bermaksud Custom, **bukan** unlimited).
