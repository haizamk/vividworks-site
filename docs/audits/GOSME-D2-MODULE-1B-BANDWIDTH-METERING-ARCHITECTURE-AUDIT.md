# GOSME D2 MODULE 1B — BANDWIDTH METERING ARCHITECTURE AUDIT

- **Tarikh Audit:** 24 Disember 2026
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `5bb121f` (`test(backend): set joined_at in HostingUsageApiTest tenant membership helper`)
- **Skop:** Audit & cadangan seni bina sahaja (**read-only** terhadap production & infrastruktur Cloudflare/DB). Tiada kod Bandwidth Collector dibangunkan.
- **Kawalan Kekal Aktif:** `HOSTING_USAGE_SCHEDULER_ENABLED=false` · `HOSTING_USAGE_ENFORCEMENT_ENABLED=false` · `HOSTING_USAGE_BANDWIDTH_SOURCE=none`
- **Status Akhir:** **`GOSME-D2-OD-02 APPROVED (6/6) — LIVE GRAPHQL INTEGRATION: PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION`**

---

## 1. Executive Summary

| Penemuan Utama | Status | Implikasi Pengukuran Bandwidth |
|---|---|---|
| Semua laman pelanggan produksi `*.gosme.my` dilayan oleh **Cloudflare Worker (`gosme-site-delivery-production`) → KV (`SLUG_INDEX`) → R2 (`vividworks-site-releases-production`)**, memintas Laravel `SitePublishedHostController` sepenuhnya. | **VERIFIED** | Origin logging pada `SitePublishedHostController` akan mengira **0 bait** bagi trafik sebenar pelanggan produksi. |
| Zons `gosme.my` (pelan Cloudflare **Free Website / $0**) **menyokong** pertanyaan GraphQL `httpRequestsAdaptiveGroups` mengikut `clientRequestHttpHost` dan `cacheStatus` (diuji sehingga julat 7 hari). | **VERIFIED** | Pilihan 1 (**Cloudflare GraphQL Analytics**) boleh digunakan tanpa menaik taraf pelan Cloudflare buat permulaan. |
| Kedua-dua bucket R2 (`vividworks-site-releases-production` & `vividworks-site-releases-staging`) mempunyai **0 custom domain** dan `r2.dev` **dimatikan (`enabled: false`)**. | **VERIFIED** | Tiada laluan pintas awam terus ke R2 buat masa ini. |
| `api.vividworks.my` (`15.235.169.58`, DNS-only) masih mendedahkan laluan capability URL `GET /api/site-releases/{releaseId}/{filePath}` yang memintas zon Cloudflare `gosme.my`. | **VERIFIED** | Perlu keputusan pemilik sama ada trafik capability URL dikecualikan daripada kuota bandwidth pelanggan. |
| Trafik Worker `*.gosme.my` pada masa audit mengembalikan `cacheStatus: "none"` (`cachedBytes: 0`) kerana Worker tidak memanggil `caches.default`. | **VERIFIED** | Metrik `sum.edgeResponseBytes` merangkumi semua status cache (`hit`, `miss`, `none`, `dynamic`, `revalidated`) sebagai trafik sebenar edge → pelawat. |
| Subdomain staging `demo-*` berkongsi zon `gosme.my` bersama laman produksi (contoh trafik dilihat: `demo-spae2e-demo.gosme.my`). | **VERIFIED** | Collector wajib menapis keluar prefix `demo-*` dan subdomain sistem/tidak berdaftar. |
| Isu infrastruktur berasingan: `vividworks-platform-staging-api` masih menghala ke host Supabase lama (`aws-1-ap-northeast-1.pooler.supabase.com` — `ENOTFOUND`). | **VERIFIED** | Dilaporkan sahaja (tidak dibaiki dalam skop ini). |

**Cadangan ringkas:** Pilih **Pilihan 1 — Cloudflare GraphQL Analytics (`httpRequestsAdaptiveGroups` menggunakan `clientRequestHttpHost`)** sebagai sumber autoritatif Fasa 1B bagi `*.gosme.my`, dengan laluan evolusi ke **Workers Analytics Engine** (Pilihan 3) apabila skala trafik meningkat atau apabila Custom Domains (D2 Module 2) dilancarkan.

---

## 2. Actual Customer Traffic Flow

### 2.1 Laluan Penghantaran Produksi (`*.gosme.my`) — **VERIFIED**
- **Status:** `VERIFIED`
- **Bukti teknikal:**
  - Route Cloudflare pada zon `gosme.my` (`f9398de8615fb996429ce98c96a91e49`):
    - `*.gosme.my/*` → Worker `gosme-site-delivery-production`
    - `app.gosme.my/*` → `null` (dikecualikan daripada Worker)
  - `workers/gosme-site-delivery/src/index.ts` & `workers/gosme-site-delivery/wrangler.jsonc`:
    1. Pelawat meminta `https://{slug}.gosme.my/{path}`.
    2. `slugFromHost(host, "gosme.my")` mengekstrak `slug` dan menolak subdomain sistem (`SYSTEM_RESERVED_SUBDOMAINS` dalam `src/slug.ts`).
    3. Jika `slug` bermula dengan `STAGING_SLUG_PREFIX` (`"demo-"`), Worker memilih `SLUG_INDEX_STAGING` (`00c24917ab1b43f987238912683a16ab`) + `RELEASES_STAGING` (`vividworks-site-releases-staging`).
    4. Jika tidak, Worker memilih `SLUG_INDEX` (`7b71affcbee8403d8fb2bcd7f6ff9985`) + `RELEASES` (`vividworks-site-releases-production`).
    5. KV key: `pub:gosme.my:{slug}` → JSON `{ release_id, output_sha256, updated_at }`.
    6. R2 GET: `releases/{release_id}/{relativePath}` (`mapPublicPath()`).
    7. Respons dihantar terus dari Cloudflare Edge kepada pelawat dengan `Cache-Control: public, max-age=31536000, immutable`.
  - `laravel/app/Support/SitePublish/Cloudflare/SitePublishKvIndex.php` & `SiteReleaseR2Mirror.php` menyegerakkan R2 & KV semasa publish, rollback, atau unpublish.
- **Implikasi:** Trafik laman pelanggan **tidak melalui VPS/Laravel**. Pengukuran wajib dilakukan pada lapisan Cloudflare.

### 2.2 Pemetaan Hostname → Tenant / Website (Control Plane) — **VERIFIED**
- **Status:** `VERIFIED`
- **Bukti teknikal:**
  - Jadual `site_publications` (`laravel/app/Models/SitePublication.php`) menyimpan `(tenant_id, project_id, slug, parent_host, active_release_id)`.
  - Semakan *read-only* PostgreSQL pada `ag-centralpg`:
    - `vividworks_production_db`: `0` rekod `site_publications` (tiada custom domain).
    - `vividworks_staging_db`: `1` rekod dengan `parent_host = 'gosme.my'` (tiada custom domain).
- **Implikasi:** Pada masa ini 100% pemetaan hostname awam adalah unik melalui pasangan `(parent_host = 'gosme.my', slug)` → `tenant_id`. Walau bagaimanapun, tiada jadual sejarah pemilikan `slug` apabila sesebuah `slug` dipadam atau dipindahkan.

### 2.3 Laluan Origin Fallback (`SitePublishedHostController`) — **VERIFIED (TIDAK AKTIF UNTUK PRODUKSI `*.gosme.my`)**
- **Status:** `VERIFIED`
- **Bukti teknikal:**
  - `laravel/bootstrap/app.php` mendaftarkan `Route::domain('{publishSlug}.'.$publishParent)` → `routes/site-publish.php` → `SitePublishedHostController` → `SiteReleaseFileResponse::respond()`.
  - Direka untuk Fasa A (sebelum cutover Worker/R2 pada 2026-12-11 — rujuk `docs/operations/PUB-R2-WORKER-1-DESIGN-2026-12-11.md`).
  - Rekod DNS wildcard `*.gosme.my` kini menghala ke `A 192.0.2.1` (proxied placeholder untuk Worker), **bukan** IP VPS.
- **Implikasi:** `SitePublishedHostController` tidak menerima trafik produksi `*.gosme.my`.

### 2.4 Laluan Alternatif & Potensi Bypass — **VERIFIED**
- **Status:** `VERIFIED`
- **Bukti teknikal:**
  1. **`GET /api/site-releases/{releaseId}/{filePath}` (`SiteReleasePublicController`):**
     - Didaftarkan dalam `laravel/routes/api.php` (tanpa auth, throttle `240,1`).
     - Dihoskan pada `api.vividworks.my` (`A 15.235.169.58`, **DNS-only** — tidak melalui Cloudflare Proxy).
     - **Implikasi:** Trafik HTML/CSS/aset melalui capability URL ini memintas zon Cloudflare `gosme.my`.
  2. **R2 Bucket Public Domains:**
     - `vividworks-site-releases-production`: `custom domains = []`, managed `r2.dev` = `enabled: false`.
     - `vividworks-site-releases-staging`: managed `r2.dev` = `enabled: false`.
     - **Implikasi:** Tiada bypass awam terus ke R2 pada masa ini.
  3. **`MediaAsset` (`MediaLibraryController.php` — fail *untracked*):**
     - Merujuk `r2_bucket = 'vividworks-site-releases-production'` dan `r2_key`.
     - **Implikasi:** Jika akses awam R2 atau custom media domain dibuka kelak, trafik mesti melalui hostname yang diukur (bukan `r2.dev`).
  4. **Aset pihak ketiga (Google Fonts / CDN luaran):**
     - Di luar infrastruktur GOSME; **Status:** `VERIFIED` tidak sepatutnya dicaj kepada kuota bandwidth GOSME.

---

## 3. Cloudflare Proxy Coverage

### 3.1 Zon `gosme.my` (`f9398de8615fb996429ce98c96a91e49`, Pelan: `Free Website` / `$0`) — **VERIFIED**
| Rekod | Jenis | Sasaran | Mod Proxy | Worker Route | Implikasi |
|---|---|---|---|---|---|
| `*.gosme.my` | `A` | `192.0.2.1` | **Proxied** | `gosme-site-delivery-production` | **100% diliputi** oleh Cloudflare GraphQL |
| `app.gosme.my` | `A` | `51.79.170.224` | **DNS-only** | Dikecualikan (`null`) | Aplikasi Studio (bukan bandwidth laman pelanggan) |
| `gosme.my` | `A` | `51.79.170.224` | **DNS-only** | Tiada | Laman pemasaran utama (bukan pelanggan) |
| `rsend.gosme.my` / `send.gosme.my` / MX / TXT | CNAME/MX/TXT | Resend/Forge | **DNS-only** | Tiada | Infrastruktur e-mel sahaja |

### 3.2 Zon `vividworks.my` (`006efad9a34a517a463b199fcd802b75`) — **VERIFIED**
| Rekod | Jenis | Sasaran | Mod Proxy | Implikasi |
|---|---|---|---|---|
| `api.vividworks.my` | `A` | `15.235.169.58` | **DNS-only** | Memintas Cloudflare Proxy (mengandungi `/api/site-releases/*`) |
| `api-staging.vividworks.my` | `A` | `51.79.159.241` | **Proxied** | API staging sahaja |
| `api-platform-staging.vividworks.my` | `A` | `51.79.159.241` | **Proxied** | API platform staging |

### 3.3 Custom Domains Pelanggan (Masa Hadapan — D2 Module 2) — **NOT VERIFIED**
- **Status:** `NOT VERIFIED` (modul belum dibina; `0` custom domain dalam DB).
- **Implikasi:** Jika pelanggan kelak menyambungkan `www.bisnespelanggan.com` secara DNS terus ke VPS (luar Cloudflare), zon `gosme.my` tidak akan melihat trafik tersebut. Seni bina Custom Domain mesti menggunakan **Cloudflare for SaaS (Custom Hostnames)** pada zon `gosme.my` untuk mengekalkan liputan pengukuran yang seragam.

---

## 4. Cache Hit / Cache Miss Analysis

- **Status:** `VERIFIED`
- **Bukti teknikal:**
  - `workers/gosme-site-delivery/src/index.ts` menetapkan header `Cache-Control: public, max-age=31536000, immutable` tetapi **tidak** menggunakan `caches.default`.
  - Pertanyaan GraphQL langsung (24 jam terakhir pada `gosme.my`):
    - `httpRequestsAdaptiveGroups` mengembalikan:
      - `m.gosme.my` (`cacheStatus: "none"`, `count: 11`, `edgeResponseBytes: 6527`)
      - `www.gosme.my` (`cacheStatus: "none"`, `count: 14`, `edgeResponseBytes: 7161`)
      - `gosme.my` (`cacheStatus: "none"`, `count: 1`, `edgeResponseBytes: 2882`)
      - `demo-spae2e-demo.gosme.my` (`cacheStatus: "none"`, `count: 1`, `edgeResponseBytes: 2245`)
    - `httpRequests1dGroups` (23–24 Dis 2026) mengembalikan `cachedBytes: 0, cachedRequests: 0`.
  - Amaran API rasmi: medan `clientRequestHTTPHost` telah **deprecated**; gunakan medan kanonik **`clientRequestHttpHost`**.
- **Implikasi pengukuran:**
  - `sum.edgeResponseBytes` dalam `httpRequestsAdaptiveGroups` mengukur **bait sebenar yang dihantar dari Cloudflare Edge kepada pelawat**, tidak kira sama ada `cacheStatus` ialah `hit`, `miss`, `none`, `dynamic`, atau `revalidated`.
  - Kita boleh merekod pecahan `cache_hit_bytes` (`hit`/`revalidated`/`stale`) dan `cache_miss_bytes` (`miss`/`none`/`dynamic`/`expired`/`bypass`) sebagai metrik diagnostik tanpa mengira bait yang sama dua kali.

---

## 5. Bandwidth Measurement Options

| Kriteria | Pilihan 1: Cloudflare GraphQL (`httpRequestsAdaptiveGroups`) | Pilihan 2: Origin Byte Logging (`SitePublishedHostController`) | Pilihan 3: Hybrid (GraphQL + Workers Analytics Engine / Origin) |
|---|---|---|---|
| **Status Liputan Produksi `*.gosme.my`** | **VERIFIED — 100% (`*.gosme.my` proxied + Worker)** | **VERIFIED — 0%** (trafik tidak melalui Laravel!) | **VERIFIED — 100%** (jika dipartisi ketat) |
| **Pemetaan mengikut hostname → tenant** | Ya (`clientRequestHttpHost` → `site_publications`) | Tidak berguna untuk `*.gosme.my` (hanya relevan untuk `/api/site-releases/*`) | Ya (setiap sumber terhad kepada laluan masing-masing) |
| **Cache hit vs cache miss** | Ya (`dimensions.cacheStatus` + `edgeResponseBytes`) | Gagal mengukur cache hit edge | Ya (unsampled jika guna Analytics Engine) |
| **Kekerapan & ketepatan** | Diuji OK (24j, 3h, 7h). *Adaptive sampling* mungkin berlaku pada trafik tinggi (**UNKNOWN**) | Tepat pada bait origin sahaja | Paling tepat untuk skala besar (Analytics Engine direka untuk telemetry unsampled) |
| **Kesan prestasi & VPS** | Sifar latensi pelawat; 1 job polling ringan | Tambah I/O tulis DB pada setiap request fail statik | Sifar beban VPS; kos tambahan Worker AE hanya pada skala tinggi |
| **Kos & kebergantungan pelan CF** | **$0** (disahkan berfungsi pada zon Free Website `gosme.my`) | Kos DB/CPU VPS sahaja | Memerlukan peruntukan Workers Analytics Engine (kuota percuma wujud, skala besar berbayar — **UNKNOWN** kos tepat pada trafik GOSME) |
| **API Token / Konfigurasi** | Token read-only `Zone:Analytics:Read` pada zon `gosme.my` | Tiada token luaran | Binding Worker `ANALYTICS_ENGINE` + token baca SQL API |

### Nota Penting Pilihan 2
Pengukuran origin byte logging pada `SitePublishedHostController` **tidak sah** untuk trafik `*.gosme.my` kerana Worker membaca terus dari R2. Jika ia tetap dipasang, ia hanya akan merekod trafik laluan capability URL `/api/site-releases/*` (jika dipasang pada `SiteReleasePublicController`).

---

## 6. Double Counting Risk Analysis

| Risiko | Mekanisme Pencegahan Wajib | Status Reka Bentuk |
|---|---|---|
| **Trafik sama dikira dua kali** | Satu sumber autoritatif tunggal bagi setiap laluan/hostname (`source = 'cloudflare_graphql'` eksklusif untuk `*.gosme.my`). Jangan sekali-kali menambah metrik R2 GET egress dengan Cloudflare `edgeResponseBytes`. | **DESIGNED** |
| **Cache hit & origin response dikira berasingan** | Ukur **hanya di pinggir (edge → visitor)** melalui `edgeResponseBytes`. Pecahan `cache_hit_bytes` dan `cache_miss_bytes` hanya digunakan untuk pelaporan; jumlah wajib `SUM(edgeResponseBytes)` mengikut baldi. | **DESIGNED** |
| **Retry / pengulangan collector menambah bait berganda** | Gunakan `UNIQUE (tenant_id, usage_date, hostname, source)` dan strategi **upsert-overwrite** nilai baldi penuh daripada tetingkap masa tertentu — **dilarang** menggunakan `bytes_sent += delta` pada operasi retry. | **DESIGNED** |
| **Hostname tidak berdaftar / `demo-*` dimasukkan ke akaun salah** | Semak whitelist `site_publications` (`parent_host = 'gosme.my'` + tolak `SYSTEM_RESERVED_SUBDOMAINS` + tolak prefix `demo-`). Sebarang trafik tanpa padanan tenant diletakkan ke jadual/log kuarantin `unmapped_bytes` dan **tidak pernah** diagihkan kepada tenant rawak. | **DESIGNED** |
| **Data lewat masuk mengubah bulan yang sudah ditutup (OD-01)** | Selepas `tenant_hosting_usage_monthly` merekod `closed_at` bagi `period_key` (`YYYY-MM` MYT), baldi bulan tersebut **dikunci**. Lakukan *grace sync* akhir (contoh `00:15–00:30 MYT` pada 1hb) sebelum mengunci `period_key` bulan sebelumnya, atau log pelarasan lewat dalam lajur audit berasingan tanpa mengubah jumlah rasmi secara senyap. | **DESIGNED** |

---

## 7. Proposed Architecture

```text
Fasa 1B (Disyorkan — Pilihan 1):
Pelawat → Cloudflare Edge (*.gosme.my) → Worker (gosme-site-delivery-production) → KV + R2
                │
                ▼ (sum.edgeResponseBytes, clientRequestHttpHost, cacheStatus)
     Cloudflare GraphQL API (httpRequestsAdaptiveGroups)
                │
                ▼ (Read-only token: Zone:Analytics:Read)
     Laravel Command: hosting:sync-bandwidth (BELUM DIBINA / SCHEDULER OFF)
                │
                ├── Tapis: buang reserved slugs, www, m, gosme.my, app.gosme.my, demo-*
                ├── Peta: hostname → site_publications (parent_host, slug) → tenant_id
                ├── Upsert baldi harian: tenant_bandwidth_daily (overwrite, idempotent)
                ├── Agregat bulan MYT semasa → tenant_hosting_usage.bandwidth_used_bytes
                └── 1hb 00:00 MYT (selepas grace sync) → hosting:rollover-monthly-usage (OD-01)
```

### Laluan Evolusi Skala Tinggi (Pilihan 3 — Ditangguhkan Sehingga Perlu)
Apabila trafik `*.gosme.my` mencapai ambang di mana *adaptive sampling* GraphQL menjejaskan ketepatan, atau apabila Custom Domains (D2 Module 2) dilancarkan, tambahkan **Workers Analytics Engine** (`writeDataPoint` mengikut `release_id`/`slug` & bait respons) di dalam `workers/gosme-site-delivery/src/index.ts`. Tukar `source` mengikut tarikh peralihan tanpa mencampurkan kedua-dua sumber pada baldi hari yang sama.

### Keserasian OD-01 & Peraturan Kuota
- Kitaran seragam: **1 haribulan setiap bulan, `00:00 MYT (UTC+8)`** (`Asia/Kuala_Lumpur`).
- Kuota dikekalkan tanpa perubahan: **Starter `5 GB` · Grow `50 GB` · Pro `200 GB` · Elite / Agency `Custom`** (`null` **tidak** dianggap *unlimited*).
- Disk Space **tidak direset**.
- **Tiada** caj overage automatik dan **tiada** penggantungan website apabila bandwidth mencapai had.

---

## 8. Proposed Data Model (Serasi Dengan `2026_12_24_210200_create_tenant_hosting_usage_tables.php`)

### 8.1 Evolusi `tenant_bandwidth_daily` (Migration Baharu Akan Datang Selepas Kelulusan)
Jadual sedia ada `tenant_bandwidth_daily` mempunyai `UNIQUE (tenant_id, usage_date)` (tanpa `hostname`). Untuk audit yang teliti & deduplication per hostname, cadangan evolusi ialah:
- Tambah lajur:
  - `hostname` (`varchar(255)`)
  - `cache_hit_bytes` (`unsigned bigint default 0`)
  - `cache_miss_bytes` (`unsigned bigint default 0`)
  - `request_count` (`unsigned bigint default 0`)
  - `window_start` (`timestampTz nullable`)
  - `window_end` (`timestampTz nullable`)
  - `synced_at` (`timestampTz nullable`)
- Tukar unique index kepada: **`UNIQUE (tenant_id, usage_date, hostname, source)`**.
- Kekalkan `bytes_sent` sebagai jumlah rasmi `edgeResponseBytes` (`cache_hit_bytes + cache_miss_bytes`).

### 8.2 Rekod Kuarantin Hostname Tidak Berpadanan
- Jadual pilihan: `hosting_bandwidth_unmapped_daily` (`usage_date`, `hostname`, `source`, `bytes_sent`, `request_count`, `reason`, `synced_at`) untuk audit `m.gosme.my`, `www.gosme.my`, `demo-*`, dan trafik imbasan bot.

### 8.3 Sejarah Pemilikan Slug (`site_publication_host_history`)
- Dicadangkan apabila pemindahan/pemadaman slug mula dibenarkan: `(id, tenant_id, project_id, parent_host, slug, active_from, active_to)`.
- Mengelakkan trafik bersejarah disalah kreditkan kepada pemilik baharu sesuatu slug.

### 8.4 Agregasi & Integrasi Sedia Ada
- Selepas setiap upsert harian berjaya, kira semula:
  `tenant_hosting_usage.bandwidth_used_bytes = SUM(bytes_sent)` di mana `usage_date` berada dalam bulan `MYT` semasa (`period_start` hingga `period_end`).
- Pada 1hb jam `00:00 MYT` (selepas *grace sync* akhir bulan lepas), `hosting:rollover-monthly-usage` (OD-01) mengarkib `tenant_hosting_usage_monthly` (`UNIQUE (tenant_id, period_key)`) dan mereset `bandwidth_used_bytes = 0`.

---

## 9. Operational Cost and Limitations

| Aspek | Status | Butiran |
|---|---|---|
| **Kos Cloudflare GraphQL** | **VERIFIED ($0 semasa)** | `gosme.my` menggunakan pelan `Free Website` (`$0/bln`) dan pertanyaan `httpRequestsAdaptiveGroups` telah disahkan berjaya untuk tetingkap 24 jam, 3 hari, dan 7 hari. |
| **Had *retention* & *sampling* Free Plan** | **UNKNOWN** | Cloudflare mengenakan had retensi data dan *adaptive sampling* pada trafik tinggi bagi dataset `httpRequestsAdaptiveGroups`. **Mitigasi:** poll & simpan baldi harian ke PostgreSQL setiap jam/harian supaya kehilangan retensi 30 hari tidak memadam sejarah pelanggan. |
| **Had *rate limit* API GraphQL** | **UNKNOWN** | 1 pertanyaan setiap jam/hari untuk keseluruhan zon `gosme.my` (dikumpulkan mengikut `clientRequestHttpHost`) hanya menggunakan ~24–48 permintaan API sehari — jauh di bawah had lazim. |
| **Pengurusan `limit` GraphQL** | **NOT VERIFIED** | Apabila bilangan subdomain pelanggan melebihi `limit` satu pertanyaan (contoh `>1000` hostname aktif), collector wajib menggunakan penapisan pagination/kursor atau beralih kepada Workers Analytics Engine. |
| **Kos R2 & Worker** | **NOT VERIFIED** | Di luar skop audit bandwidth pelanggan; tidak menghalang pembacaan GraphQL. |

---

## 10. Risks and Unresolved Questions

1. **[ISU INFRASTRUKTUR BERASINGAN — TIDAK DIBAIKI]** `vividworks-platform-staging-api` pada `ag-coolify` masih mengkonfigurasi host Supabase lama (`aws-1-ap-northeast-1.pooler.supabase.com` — `FATAL: (ENOTFOUND) tenant/user laravel_staging.tnvjesekmmnvbfevlwmd not found`), sedangkan database staging sebenar berada di `ag-centralpg` (`vividworks_staging_db`). Perlu tiket ops berasingan.
2. **Penapisan `demo-*` Staging:** `demo-spae2e-demo.gosme.my` muncul dalam zon produksi `gosme.my` — **VERIFIED**. Collector wajib menapis keluar prefix `demo-*` supaya trafik QA staging tidak bercampur dengan rekod pelanggan produksi.
3. **Sejarah Pemilikan Slug:** `site_publications` ketika ini tidak menyimpan sejarah perubahan slug (`active_from`/`active_to`). Risiko rendah sekarang (`0` penerbitan produksi), tetapi perlu ditangani sebelum skala besar.
4. **Laluan `/api/site-releases/{releaseId}/{filePath}`:** Dihoskan pada `api.vividworks.my` (DNS-only). Trafiknya tidak dilihat oleh zon `gosme.my`.
5. **Custom Domains (D2 Module 2):** Belum dibina; jika diluluskan di luar Cloudflare for SaaS, pengukuran bandwidth tidak boleh bergantung kepada zon `gosme.my` sahaja.
6. **Sampling GraphQL Pada Trafik Tinggi:** Ketepatan tepat `edgeResponseBytes` di bawah beban tinggi pada pelan Free belum boleh dibuktikan sehingga ada trafik produksi sebenar (**UNKNOWN**).
7. **Ketiadaan Rekod `MediaAsset` Rasmi:** Fail *untracked* `MediaLibraryController.php` & `MediaAsset.php` masih belum dirasmikan; laluan penghantaran media awam pada masa hadapan wajib direka melalui hostname bermeter.

---

## 11. Recommendation

1. **Pilih Pilihan 1 — Cloudflare GraphQL Analytics (`httpRequestsAdaptiveGroups` dengan `clientRequestHttpHost` + `cacheStatus`)** sebagai sumber autoritatif Fasa 1B bagi `*.gosme.my` (`HOSTING_USAGE_BANDWIDTH_SOURCE=cloudflare` apabila dibina dan diluluskan kelak).
2. **Tapis ketat hostname:** hanya petakan hostname aktif `*.gosme.my` yang wujud dalam `site_publications` (`parent_host = 'gosme.my'`) serta tolak `demo-*` dan `SYSTEM_RESERVED_SUBDOMAINS`.
3. **Idempotent bucket upsert:** ubah suai `tenant_bandwidth_daily` kepada `UNIQUE (tenant_id, usage_date, hostname, source)` dengan semakan kunci bulan tutup (OD-01).
4. **Rancang laluan naik taraf ke Pilihan 3 (Workers Analytics Engine)** apabila bilangan laman aktif atau trafik bulanan meningkat sehingga *adaptive sampling* menjadi ketara, atau semasa reka bentuk Custom Domains (D2 Module 2).
5. **Kekalkan `bandwidth_source=none`, `scheduler_enabled=false`, dan `enforcement_enabled=false`** sehingga kesemua keputusan pemilik di bawah dimuktamadkan dan Bandwidth Collector dibina serta diuji di staging.

---

## 12. Owner Decisions (`GOSME-D2-OD-02` — `APPROVED`)

1. **OD-02-01 — Sumber Bandwidth Autoritatif:** **APPROVED** — Pilihan 1 (Cloudflare GraphQL `httpRequestsAdaptiveGroups`) untuk Fasa 1B.
2. **OD-02-02 — Token Cloudflare API:** **APPROVED** — Read-only `Zone:Analytics:Read` terhad kepada zon `gosme.my` sebagai secret persekitaran.
3. **OD-02-03 — Polisi Capability URL (`/api/site-releases/*`):** **APPROVED** — Dikecualikan daripada kuota bandwidth pelanggan.
4. **OD-02-04 — Final Sync Penutup Bulan (OD-01):** **APPROVED** — 1hb jam `00:15 MYT` (period baharu kekal bermula `00:00 MYT`).
5. **OD-02-05 — Polisi Custom Domain (D2 Module 2):** **APPROVED** — Wajib melalui Cloudflare for SaaS / Custom Hostnames.
6. **OD-02-06 — Tiket Ops Staging DB Host:** **APPROVED** — Ditangani melalui tiket ops berasingan.

---

**`GOSME-D2-OD-02 APPROVED — D2 MODULE 1B LIVE GRAPHQL INTEGRATION: PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION (2026-12-24)`**

> **Rekod Keputusan Pemilik (24 Disember 2026):** 10 item integrasi teras diterima sebagai `VERIFIED` (lihat `docs/audits/GOSME-D2-MODULE-1B-LIVE-CLOUDFLARE-GRAPHQL-STAGING-VERIFICATION.md`). **Active customer hostname-to-tenant mapping** kekal **`NOT VERIFIED`** sehingga publication pelanggan aktif tersedia atau diuji melalui dedicated approved staging publication. Fail secret sementara `/tmp/gosme-cf-analytics-ro.env` telah dipadam. Semua kawalan runtime kekal OFF (`scheduler_enabled=false`, `enforcement_enabled=false`, `bandwidth_enabled=false`, `bandwidth_source=none`); tiada pengaktifan production dibenarkan tanpa kelulusan berasingan.
