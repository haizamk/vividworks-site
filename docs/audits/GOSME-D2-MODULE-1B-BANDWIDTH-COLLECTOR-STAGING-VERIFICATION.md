# GOSME D2 MODULE 1B — BANDWIDTH COLLECTOR STAGING VERIFICATION

- **Tarikh:** 24 Disember 2026
- **Branch:** `redesign/gosme-dashboard-d2`
- **Persekitaran:** PHP `8.4.28` (`vividworks-platform-staging:20261128T142623Z`) + klon terasing PostgreSQL 15 daripada *read-only* `pg_dump` `vividworks_staging_db` (DB staging langsung & DB production tidak disentuh).
- **Live GraphQL Integration:** **`PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION`** *(lihat [GOSME-D2-MODULE-1B-LIVE-CLOUDFLARE-GRAPHQL-STAGING-VERIFICATION.md](GOSME-D2-MODULE-1B-LIVE-CLOUDFLARE-GRAPHQL-STAGING-VERIFICATION.md) untuk keputusan rasmi 24 Disember 2026; ujian awal di bawah menggunakan mock GraphQL responses).*

---

## 1. Migration Verification (`PG15 Staging Clone`)

```text
=== MIGRATE UP ===
  2026_12_24_220000_evolve_tenant_bandwidth_daily_for_cloudflare_graphql  37.01ms DONE

=== ROLLBACK STEP=1 ===
  2026_12_24_220000_evolve_tenant_bandwidth_daily_for_cloudflare_graphql  40.48ms DONE

=== RE-MIGRATE ===
  2026_12_24_220000_evolve_tenant_bandwidth_daily_for_cloudflare_graphql  46.47ms DONE
```

**Schema & Index Disahkan:**
- `tenant_bandwidth_daily`: `UNIQUE (tenant_id, usage_date, hostname, source)` (`tenant_bandwidth_daily_tenant_date_host_src_unique`), index `(tenant_id, usage_date, source)`, kolum `bigint` (`bytes_sent`, `cache_hit_bytes`, `cache_miss_bytes`, `unknown_cache_bytes`, `request_count`), FK `tenant_id -> tenants(id) ON DELETE CASCADE`.
- `hosting_bandwidth_unmapped_daily`: `UNIQUE (usage_date, hostname, source)`.
- `hosting_bandwidth_sync_runs`: index `(usage_date, status)` & `(period_key, mode)`.

---

## 2. Syntax Check (`php -l`) & Real PHPUnit Results

- **`php -l`:** **16/16 fail baharu/diubah — `No syntax errors detected`.**
- **Bug ditangkap & dibaiki semasa ujian:** `HostnameTenantMapper::normalizeHostname()` awalnya membuang port `:443` sebelum membuang titik hujung `.`. Susunan ditukar (`rtrim($host, '.')` sebelum `preg_replace('/:\d+$/', '', $host)`).
- **PHPUnit Suite (`15 passed, 98 assertions, 0.56s`):**

```text
   PASS  Tests\Unit\Hosting\BandwidthCollectorUnitTest
  ✓ graphql query uses canonical client request http host field          0.09s
  ✓ hostname normalization handles case port and trailing dot            0.01s
  ✓ cache status classifier groups hit miss and unknown statuses         0.01s
  ✓ client returns missing config when token or zone absent              0.01s
  ✓ client parses valid response and detects truncated window            0.02s
  ✓ client redacts token on graphql error and handles http failure       0.01s

   PASS  Tests\Feature\HostingBandwidthCollectorTest
  ✓ mapping filters reserved demo foreign and quarantines unmapped host… 0.19s
  ✓ cache accounting counts edge response bytes once and logs unknown s… 0.02s
  ✓ idempotent upsert overwrite and multi hostname monthly aggregation   0.03s
  ✓ od 02 04 final sync failure blocks rollover and retry succeeds idem… 0.02s
  ✓ scope controls default to disabled                                   0.01s

   PASS  Tests\Feature\HostingUsageApiTest
  ✓ returns unavailable honestly when tenant has no measured usage       0.02s
  ✓ returns disk usage with observe only enforcement by default          0.01s
  ✓ od 01 monthly rollover is idempotent and never resets disk           0.01s
  ✓ isolates hosting usage strictly per tenant                           0.01s

  Tests:    15 passed (98 assertions)
  Duration: 0.56s
```

---

## 3. Manual CLI Smoke Tests (`PG15 Clone`)

```text
=== MANUAL CLI TEST (DISABLED) ===
Bandwidth collector is disabled (HOSTING_USAGE_BANDWIDTH_ENABLED=false). Use --force for manual staging runs.
=== MANUAL CLI TEST (--force, NO TOKEN) ===
Bandwidth sync date=2026-12-24 status=SKIPPED hostnames=0 tenants=0 inserted=0 updated=0 skipped=0 unmapped=0
```

- Kontainer, rangkaian, dan direktori sementara (`d2-1b-pg`, `d2-1b-net`, `/tmp/d2-1b-verify`) telah dibersihkan sepenuhnya.

---

## 4. Pengesahan Kawalan Skop
- `HOSTING_USAGE_SCHEDULER_ENABLED=false`
- `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`
- `HOSTING_USAGE_BANDWIDTH_SOURCE=none`
- `HOSTING_USAGE_BANDWIDTH_ENABLED=false`
- Tiada perubahan production, tiada migration production, tiada merge ke `main`, tiada deployment.
- **Isu Infrastruktur Berasingan (`OD-02-06`):** `vividworks-platform-staging-api` masih menghala ke host Supabase lama (`ENOTFOUND`) berbanding `ag-centralpg` / `vividworks_staging_db` — tidak diubah dalam tugas ini.

---

## 5. Live GraphQL Integration — Owner Partial Acceptance (24 Disember 2026)

- **Status Rasmi:** **`PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION`**
- **Rekod Bukti Rasmi:** `docs/audits/GOSME-D2-MODULE-1B-LIVE-CLOUDFLARE-GRAPHQL-STAGING-VERIFICATION.md`
- **Diterima sebagai `VERIFIED` (10/10):**
  1. Live Cloudflare GraphQL connectivity.
  2. Canonical query schema (`clientRequestHttpHost`, `cacheStatus`, `sum.edgeResponseBytes`, `count`).
  3. Read-only token boundary (GraphQL `200`, DNS records `403`).
  4. Isolated PostgreSQL 15 staging clone.
  5. Exclusion and quarantine logic.
  6. Byte aggregation accuracy (`18,192` bytes / `30` requests pada `2026-12-23` MYT).
  7. Cache accounting (`edgeResponseBytes` dikira sekali; tiada double counting).
  8. Clone write accuracy.
  9. Idempotency (2 larian berturut-turut, tiada duplikasi).
  10. Failure handling (8/8 senario lulus).
- **Kekal `NOT VERIFIED` (Outstanding Verification Item):**
  - **Active customer hostname-to-tenant mapping:** Tiada active non-`demo-` customer publication dalam isolated staging clone; tiada synthetic mapping direka. Boleh diuji semula apabila publication pelanggan aktif tersedia atau melalui dedicated approved staging publication.
- **Kebersihan Secret:** Fail secret sementara `/tmp/gosme-cf-analytics-ro.env` di `ag-coolify` telah **dipadam** (`TEMP_SECRET_DELETED=YES`); tiada nilai token dicetak atau dilog.
- **Sempadan Produksi:** **Tiada production activation dibenarkan.** Sebarang pengaktifan production memerlukan kelulusan pemilik berasingan selepas semakan pelan operasi, jadual sync, data validation, dan kesediaan customer mapping.
- **Kawalan Runtime Kekal OFF:** `HOSTING_USAGE_SCHEDULER_ENABLED=false`, `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_SOURCE=none`.
