# GOSME D2 — MODULE 2B: DOMAIN & HOSTING ARCHITECTURE READINESS AUDIT

- **Tarikh Audit:** 24 Disember 2026 (MYT / `UTC+8`, `checked_at_utc: 2026-12-24T14:57:17.394Z`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Starting Commit:** `e99c105` (`docs(audit): record durable backup retention and UTC timestamp verification`)
- **Skop:** Audit kesiapsiagaan seni bina domain, hostname, SSL dan hosting secara **100% READ-ONLY** selepas penutupan Module 2, Module 2A, dan pembersihan subdomain demo.
- **Kawalan Runtime & Operasi:** Tiada perubahan DB, KV, R2, DNS, Worker, cache policy, SSL provisioning, migration, merge, push, atau deployment. Semua 4 runtime controls kekal **OFF**.
- **Status Akhir:** **`MODULE 2B READINESS AUDIT COMPLETE — AWAITING OWNER REVIEW`**

---

## 1. Current-State Architecture (Post-Reset `VERIFIED`)

```mermaid
flowchart TD
    V["Pelawat (HTTPS)"] --> CF["Cloudflare Zone: gosme.my (Free Website, active)"]
    CF -->|"gosme.my / app.gosme.my (DNS-only A 51.79.170.224)"| Origin["VPS Origin (Marketing & Studio)"]
    CF -->|"*.gosme.my/* (Proxied A 192.0.2.1)"| Worker["Worker: gosme-site-delivery-production"]
    Worker -->|"www.gosme.my"| R301["301 -> https://gosme.my/"]
    Worker -->|"SYSTEM_RESERVED_SUBDOMAINS (24 slugs)"| R404S["404 JSON"]
    Worker -->|"demo-*"| KVS["KV: SLUG_INDEX_STAGING (0 keys)"]
    Worker -->|"slug biasa"| KVP["KV: SLUG_INDEX (0 keys)"]
    KVS --> R2S["R2: vividworks-site-releases-staging (0 objs)"]
    KVP --> R2P["R2: vividworks-site-releases-production (1 obj: media-library)"]
```

| Komponen | Keadaan Sebenar Pasca-Reset (`VERIFIED`) |
|---|---|
| **Zon Cloudflare** | `gosme.my` (`f9398de8615fb996429ce98c96a91e49`), pelan **`Free Website`** (`$0`), status `active`. |
| **DNS Records (`8` rekod)** | `*.gosme.my` (`A 192.0.2.1`, **Proxied**), `app.gosme.my` (`A 51.79.170.224`, DNS-only), `gosme.my` (`A 51.79.170.224`, DNS-only), `rsend` & `send` (`CNAME`, Resend), `MX`, `_dmarc`, `resend._domainkey`. |
| **Worker Routes (`2` laluan)** | `*.gosme.my/*` → `gosme-site-delivery-production`; `app.gosme.my/*` → `null` (exclusion). |
| **Live HTTP Status** | `https://gosme.my/` → **`200`** · `https://app.gosme.my/` → **`200`** · `https://www.gosme.my/` → **`301 → https://gosme.my/`**. |
| **KV `SLUG_INDEX` (Prod)** | Namespace `7b71affcbee8403d8fb2bcd7f6ff9985` → **`0` kunci** (bersih). |
| **KV `SLUG_INDEX_STAGING`** | Namespace `00c24917ab1b43f987238912683a16ab` → **`0` kunci** (bersih). |
| **R2 Production** | `vividworks-site-releases-production` → **`1` objek** (`media-library/fnb/hero-1797770577719-9q2kvvkv.jpg`, `767,446` B). |
| **R2 Staging** | `vividworks-site-releases-staging` → **`0` objek** (bersih). |
| **DB `vividworks_production_db`** | `users=4`, `tenants=3`, `projects=0`, `site_publications=0`, `site_releases=0`, `domain_tables=0`. |
| **DB `vividworks_staging_db`** | `users=79`, `tenants=34`, `projects=0`, `site_publications=0`, `site_releases=0`, `domain_tables=0`. |
| **Laravel Publish/Unpublish** | `UnpublishProjectController` → `SitePublicationActivator::unpublish()` → `SitePublishKvIndex::removeIfEnabled()` (memadam kunci KV `pub:{parent_host}:{slug}` sahaja; **tidak** memadam `SiteRelease`, `Project`, `Tenant`, `User`, atau objek R2). |
| **DB Schema (`site_publications`)** | `UNIQUE (parent_host, slug)`, `UNIQUE (project_id)`, FK `active_release_id → site_releases(id) ON DELETE SET NULL`, FK `tenant_id → tenants(id) ON DELETE CASCADE`, FK `created_by_user_id → users(id) ON DELETE CASCADE`. |
| **DB Schema (`site_releases`)** | Index `(generation_id)` & `(tenant_id, project_id)`, FK `tenant_id ON DELETE CASCADE`, FK `created_by_user_id ON DELETE CASCADE`. |

---

## 2. Verified Findings

1. **Infrastruktur Pasca-Reset Bersih (`VERIFIED`):** Semua KV (`0`/`0`), R2 staging (`0`), dan jadual projek/publication/release (`0`) bersih tanpa sisa demo. Domain utama `gosme.my`, `app.gosme.my`, dan `www.gosme.my` beroperasi normal.
2. **Cloudflare for SaaS Belum Diprovision (`VERIFIED`):** `GET /zones/{zone}/custom_hostnames` → **HTTP `403` error `1404`** (*No quota has been allocated*); `fallback_origin` → **HTTP `401` error `1456`** (*available with SSL for SaaS*).
3. **3-Way Reserved Slug Drift (`VERIFIED`):** Worker `src/slug.ts` (**24** slug) ≠ Laravel `config/site-publishing.php` (**28** slug) ≠ `HostnameTenantMapper.php` (**29** slug). Perbezaan pada `account`, `support`, `status`, `www`, `m`.
4. **`Cache-Control: immutable` Pada HTML (`VERIFIED`):** `workers/gosme-site-delivery/src/index.ts:53` menetapkan `public, max-age=31536000, immutable` untuk semua jenis fail termasuk `text/html` dan `manifest.json`.
5. **Jurang Cascade Delete (`VERIFIED`):** `site_publications` dan `site_releases` mempunyai `ON DELETE CASCADE` ke atas `tenants` dan `users`. Pemadaman terus `Tenant`/`User` akan memintas `SitePublishKvIndex::removeIfEnabled()` dan berisiko mewujudkan kunci KV yatim semula.
6. **Ketiadaan Skema Custom Domain (`VERIFIED`):** Tiada jadual `site_custom_domains` atau `hostname_ownership_history` dalam mana-mana DB.

---

## 3. Blockers

| # | Blocker | Bukti | Laluan Penyelesaian Patuh `OD-02-05` |
|---|---|---|---|
| **B1** | **Cloudflare for SaaS / SSL for SaaS belum diaktifkan** pada zon `gosme.my`. | HTTP `403` error `1404` & HTTP `401` error `1456` (`2026-12-24T14:57Z`). | Aktifkan Cloudflare for SaaS pada akaun Cloudflare (pakej asas percuma merangkumi 100 custom hostnames apabila diaktifkan; perlukan pengesahan billing/pelan pemilik). **Alternatif sementara:** Lancarkan subdomain `*.gosme.my` sahaja dan kekalkan Custom Domain UI di belakang feature flag (`CUSTOM_DOMAINS_ENABLED=false`). **DILARANG:** Laluan Custom Domain terus ke VPS/origin yang memintas Cloudflare for SaaS (melanggar `OD-02-05`). |
| **B2** | **Tiada fallback origin DNS record (`fallback.gosme.my`)** untuk Custom Hostnames. | Hanya `*.gosme.my`, `app.gosme.my`, `gosme.my` wujud. | Cipta `fallback.gosme.my` (Proxied `A 192.0.2.1` atau Worker target) selepas **B1** diluluskan. |
| **B3** | **Isu infrastruktur staging API lama (`OD-02-06`)** masih menunjuk ke host Supabase yang telah ditamatkan. | Dilaporkan dalam Module 1B. | Selesaikan melalui tiket ops berasingan sebelum ujian end-to-end staging penuh. |

---

## 4. Proposed Architecture

### 4.1 Custom Domain & SSL Flow (Patuh `OD-02-05`)

- Pelanggan menghalakan `CNAME` domain mereka ke `fallback.gosme.my`.
- Backend mendaftarkan hostname melalui **Cloudflare Custom Hostnames API** (`ssl.method: "http"` atau `"txt"`, `validation_records` dipaparkan dalam UI Studio).
- Pengesahan pemilikan (DCV) & pengeluaran/pembaharuan SSL dikendalikan secara automatik oleh Cloudflare for SaaS (`pending_validation` → `active` / `error`).
- **Worker `gosme-site-delivery-production`** mengekalkan laluan `*.gosme.my` (`SLUG_INDEX`) sebagai cawangan utama dan menambah cawangan kedua untuk hostname bukan `*.gosme.my` melalui KV baharu **`HOST_INDEX`** (`host:{hostname}` → `{release_id, tenant_id, canonical_host, redirect_mode, updated_at}`).
- **Pemetaan Bandwidth (`D2 Module 1B`):** Semua trafik Custom Domain melalui zon `gosme.my` → muncul dalam `httpRequestsAdaptiveGroups` dengan `clientRequestHttpHost` = domain pelanggan. `HostnameTenantMapper` dilanjutkan untuk membaca `site_custom_domains` (`status = 'active'`) apabila host bukan `*.gosme.my`.
- **Kegagalan & Pemulihan:** Status `pending_validation`/`expired`/`error` tidak mengganggu `{slug}.gosme.my`; retry backoff terkawal dan amaran pelanggan disediakan dalam UI Studio.

### 4.2 Reserved Subdomain Policy

- **Satu sumber autoritatif:** `shared/reserved-subdomains.json` (**29** slug: 24 teras + `account`, `support`, `status`, `www`, `m`).
- Diimport oleh Worker (`src/slug.ts`), dibaca oleh Laravel (`config/site-publishing.php`), dan digunakan semula oleh `HostnameTenantMapper.php`.
- **Automated parity tests:** Unit test PHPUnit + Worker memastikan ketiga-tiga komponen sentiasa 100% sepadan.

### 4.3 Separated Cache Policy

| Jenis Fail | `Cache-Control` Cadangan | Header Tambahan |
|---|---|---|
| `text/html` (`pages/*.html`) | `public, max-age=0, must-revalidate` | `ETag: "{output_sha256}"` |
| `manifest.json` | `public, max-age=0, must-revalidate` | `ETag: "{output_sha256}"` |
| Aset statik berhash (`assets/*`) | `public, max-age=31536000, immutable` | `X-Content-Type-Options: nosniff` |

### 4.4 Publication & Domain Lifecycle (8 Peringkat)

1. **Domain Registration:** Pelanggan mendaftar hostname; semak format, larang `gosme.my`/`*.gosme.my`, semak keunikan global.
2. **Domain Verification (DCV):** Cipta Custom Hostname di Cloudflare; pelanggan pasang `CNAME`/TXT; poll status.
3. **SSL Provisioning:** Cloudflare mengeluarkan & memperbaharui sijil secara automatik (`pending_issuance` → `active`).
4. **Publication Activation:** Tulis entri KV `HOST_INDEX` (`host:{hostname}`) hanya apabila `verification=active`, `ssl=active`, dan `active_release_id IS NOT NULL`. Rekod `hostname_ownership_history`.
5. **Domain Suspension:** Padam/nyahaktifkan entri `HOST_INDEX` tanpa memadam rekod `site_releases`, `projects`, `users`, atau objek R2.
6. **Unpublish:** Kosongkan `active_release_id` dan padam kunci KV (`SLUG_INDEX` + `HOST_INDEX` berkaitan). **Wajib kekalkan** `site_releases`, `projects`, `users`, dan objek R2 supaya boleh republish atau rollback.
7. **Domain Removal:** Buang `HOST_INDEX` & Custom Hostname Cloudflare, tutup `valid_to` dalam `hostname_ownership_history`; `{slug}.gosme.my` kekal aktif.
8. **Recovery & Rollback:** Tukar pointer `release_id` dalam KV (`< 60s` propagation); retention R2 minimum 30 hari.

### 4.5 Data Model Readiness (Cadangan — Tiada Migration Dicipta)

**`site_custom_domains`**
- `id` (`uuid`, PK)
- `tenant_id` (`uuid`, FK → `tenants.id`)
- `project_id` (`varchar(64)`, FK logik / padanan `site_publications.project_id`)
- `publication_id` (`uuid`, nullable, FK → `site_publications.id` `ON DELETE SET NULL`)
- `hostname` (`varchar(255)`, **`UNIQUE`** lowercase normalized)
- `is_primary` (`boolean`, default `false`)
- `redirect_to_hostname` (`varchar(255)`, nullable)
- `status` (`varchar(32)`: `pending_validation` | `pending_ssl` | `active` | `suspended` | `error` | `removed`)
- `cloudflare_custom_hostname_id` (`varchar(64)`, nullable, unique)
- `dcv_status` / `ssl_status` (`varchar(32)`)
- `last_error` (`text`, nullable)
- `verified_at`, `activated_at`, `suspended_at`, `removed_at`, `created_at`, `updated_at` (`timestamptz`)
- Index: `(tenant_id, status)`, `(project_id, is_primary)`.

**`hostname_ownership_history`**
- `id` (`uuid`, PK)
- `hostname` (`varchar(255)`, indexed)
- `hostname_type` (`varchar(16)`: `subdomain` | `custom_domain`)
- `tenant_id` (`uuid`, FK → `tenants.id`)
- `project_id` (`varchar(64)`)
- `valid_from` (`timestamptz`, not null)
- `valid_to` (`timestamptz`, nullable — `NULL` bermaksud pemilik semasa)
- `reason` (`varchar(64)`: `registered` | `transferred` | `removed` | `retired`)
- Index: `(hostname, valid_from, valid_to)`, `(tenant_id, valid_from)`.

---

## 5. Required Owner Decisions (`OD-05`)

1. **OD-05-01 — Pengaktifan Cloudflare for SaaS:** Luluskan pengaktifan SSL for SaaS pada zon `gosme.my` (atau kekalkan `CUSTOM_DOMAINS_ENABLED=false` buat masa ini).
2. **OD-05-02 — `shared/reserved-subdomains.json`:** Luluskan penyelarasan 29 reserved slugs + automated parity tests.
3. **OD-05-03 — Separated Cache Policy:** Luluskan ujian staging bagi `max-age=0, must-revalidate` + `ETag` untuk HTML & `manifest.json`.
4. **OD-05-04 — Skema `site_custom_domains` & `hostname_ownership_history`:** Luluskan reka bentuk §4.5 sebelum sebarang migration dicipta.
5. **OD-05-05 — Guard Unpublish Sebelum Delete:** Luluskan perubahan FK/service supaya pemadaman `Tenant`/`User`/`Project` menyekat atau menyahaktifkan KV terlebih dahulu (tiada KV yatim).

---

## 6. Dependencies

- Pengaktifan Cloudflare for SaaS pada akaun Cloudflare (`B1`).
- Rekod DNS `fallback.gosme.my` (`B2`).
- Namespace KV baharu `HOST_INDEX` (prod & staging).
- Lanjutan `HostnameTenantMapper.php` (D2 Module 1B) untuk menyokong `site_custom_domains`.
- Penyelesaian tiket ops staging API DB host (`OD-02-06`).

---

## 7. Implementation Sequence (Selepas Kelulusan `OD-05`)

1. **Fasa 1 (Kod Tanpa Cloudflare for SaaS):** `shared/reserved-subdomains.json` + parity tests, polisi `Cache-Control` berasingan (uji di staging), dan guard unpublish sebelum cascade delete.
2. **Fasa 2 (Data Model & API):** Migration `site_custom_domains` & `hostname_ownership_history` (staging dahulu), API pengurusan domain dengan feature flag `CUSTOM_DOMAINS_ENABLED=false`.
3. **Fasa 3 (Cloudflare for SaaS & Worker):** Provision `fallback.gosme.my` + `HOST_INDEX` KV, kemas kini Worker `gosme-site-delivery` secara additive-only.
4. **Fasa 4 (Metering & Studio UI):** Sambung `HostnameTenantMapper` ke `site_custom_domains` + `hostname_ownership_history`, dan bina UI Domain & SSL Management di GOSME Studio.

---

## 8. Rollback & Acceptance Criteria

### Rollback
- **Feature Flag:** Tetapkan `CUSTOM_DOMAINS_ENABLED=false` untuk menghentikan pendaftaran/perubahan baharu tanpa menjejaskan `*.gosme.my`.
- **Worker:** Cloudflare Worker version rollback (`< 30s`).
- **KV `HOST_INDEX` / `SLUG_INDEX`:** Restore daripada snapshot JSON (`< 60s`).
- **Database:** `php artisan migrate:rollback` bagi migration baharu (berasingan daripada `site_publications`/`users`).

### Acceptance Criteria
1. `*.gosme.my` kekal beroperasi tanpa perubahan laluan atau struktur `SLUG_INDEX`.
2. Reserved slugs 100% seragam merentas Worker, Laravel publishing config, dan Bandwidth Collector (parity test PASS).
3. `text/html` & `manifest.json` menghantar `max-age=0, must-revalidate` + `ETag` (aset berhash kekal `immutable`).
4. Unpublish hanya menukar status & memadam kunci KV — **zero deletion** bagi `site_releases`, `projects`, `users`, atau R2.
5. Custom Domain aktif disahkan melalui Cloudflare for SaaS (`SSL active`), dipetakan tepat dalam `tenant_bandwidth_daily`, dan boleh dibuang tanpa menjejaskan `{slug}.gosme.my`.
6. Semua 4 runtime controls D2 Module 1/1B kekal OFF sehingga kelulusan pengaktifan berasingan.

---

**`MODULE 2B READINESS AUDIT COMPLETE — AWAITING OWNER REVIEW`**
