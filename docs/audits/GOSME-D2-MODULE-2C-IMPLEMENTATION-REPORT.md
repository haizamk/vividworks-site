# GOSME D2 — MODULE 2C IMPLEMENTATION REPORT

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Starting Commit:** `be388b2` (`docs(audit): add D2 Module 2B domain and hosting readiness audit`)
- **Rekod Keputusan:** `docs/decisions/GOSME-D2-OD-05-OWNER-DECISIONS.md`
- **Status Akhir:** **`MODULE 2C IMPLEMENTATION COMPLETE — CUSTOM DOMAINS DEFERRED PENDING CLOUDFLARE FOR SAAS`**

---

## 1. Ringkasan Pelaksanaan Mengikut Skop `OD-05`

| Skop | Keputusan | Status | Ringkasan |
|---|---|---|---|
| **1. Reserved Slug Consolidation** | `OD-05-02` `APPROVED` | **DONE & VERIFIED** | `shared/reserved-subdomains.json` (`29` slug) diintegrasikan ke Worker (`src/slug.ts`), Laravel (`config/site-publishing.php`), dan Bandwidth Collector (`HostnameTenantMapper.php`) dengan parity tests. |
| **2. Cache Policy (Staging Test)** | `OD-05-03` `APPROVED FOR STAGING TEST` | **DONE & TESTED LOCALLY** | `text/html` & `manifest.json` → `public, max-age=0, must-revalidate` + `ETag: "{output_sha256}"` (`304 Not Modified`); aset berhash → `immutable`. **Belum dideploy ke produksi.** |
| **3. Custom Domain Schema** | `OD-05-04` `APPROVED FOR DESIGN` | **DESIGN DOCUMENTED** | Reka bentuk penuh `site_custom_domains` & `hostname_ownership_history` di §3. **Tiada migration dicipta atau dijalankan.** |
| **4. Unpublish Guard** | `OD-05-05` `APPROVED` | **DONE & VERIFIED** | Hook Eloquent `deleting` pada `SitePublication`, `Project`, & `Tenant` + pembersihan kunci KV lama semasa tukar slug dalam `SitePublicationActivator::activate()`. |
| **5. Cloudflare for SaaS Blocker** | `OD-05-01` `DEFERRED` | **`NOT READY`** | `CUSTOM_DOMAINS_ENABLED=false` ditambah dalam `config/site-publishing.php`. Tiada DNS/Custom Hostnames mutation dan tiada bypass terus ke VPS. |

---

## 2. Keputusan Ujian Automatik (100% PASS)

### A. Cloudflare Worker (`@vividworks/gosme-site-delivery`)

- **Typecheck (`tsc --noEmit`):** **0 ralat**
- **Tests (`node --import tsx --test test/**/*.test.ts`):** **`9 passed, 0 failed`** (`7491ms`):
  - `OD-05-03 cache policy: HTML & manifest revalidate with ETag; hashed assets stay immutable` (**PASS**) — initial publish `200`, `manifest.json` `200`, CSS `immutable`, `If-None-Match` → `304`, content update → `200` ETag baharu, rollback → `200` ETag asal.
  - `Worker SYSTEM_RESERVED_SUBDOMAINS matches shared/reserved-subdomains.json (OD-05-02)` (**PASS** — `29` slug).
  - `www.gosme.my redirects to apex SaaS host` (**PASS**).
  - `app.gosme.my is rejected as a system subdomain without touching customer KV` (**PASS**).
  - 5 ujian asal `slug.test.ts` (**PASS**).

### B. Laravel PHPUnit (`PHP 8.4.28`, `PHPUnit 12.5.40`, `ag-coolify` isolated container, SQLite `:memory:`)

- **Suite:** `ReservedSubdomainsParityTest`, `SitePublicationUnpublishGuardTest`, `SitePublishSlugTest`, `SitePublishCloudflareDeliveryTest`, `BandwidthCollectorUnitTest`, `HostingBandwidthCollectorTest`, `HostingUsageApiTest`
- **Keputusan:** **`OK (27 tests, 143 assertions)` — Time: `00:00.570`**
- Kontainer & direktori sementara `/tmp/d2-2c-verify` telah dibersihkan (`CLEANUP_OK=YES`).

---

## 3. Reka Bentuk Skema Custom Domain (`OD-05-04` — Tiada Migration Dicipta)

### 3.1 Jadual `site_custom_domains`

| Kolum | Jenis | Kekangan / Default | Tujuan |
|---|---|---|---|
| `id` | `uuid` | PK | Identiti unik rekod domain |
| `tenant_id` | `uuid` | NOT NULL, FK → `tenants.id` (`ON DELETE RESTRICT` / guard unpublish) | Pemilik tenant |
| `project_id` | `varchar(64)` | NOT NULL | Projek GOSME berkaitan |
| `publication_id` | `uuid` | NULL, FK → `site_publications.id` (`ON DELETE SET NULL`) | Pautan ke rekod publication |
| `hostname` | `varchar(255)` | NOT NULL, **`UNIQUE`** (lowercase, tanpa port/trailing dot) | Hostname penuh (`www.domain.com` / `domain.com`) |
| `is_primary` | `boolean` | NOT NULL, default `false` | Penanda canonical domain |
| `redirect_to_hostname` | `varchar(255)` | NULL | Sasaran `301` bagi domain alternatif |
| `status` | `varchar(32)` | NOT NULL, default `'pending_validation'` | `pending_validation` \| `pending_ssl` \| `active` \| `suspended` \| `error` \| `removed` |
| `cloudflare_custom_hostname_id` | `varchar(64)` | NULL, `UNIQUE` | ID Custom Hostname Cloudflare for SaaS |
| `dcv_method` | `varchar(16)` | NULL | `http` \| `txt` |
| `dcv_status` | `varchar(32)` | NOT NULL, default `'pending'` | Status pengesahan pemilikan domain |
| `ssl_status` | `varchar(32)` | NOT NULL, default `'pending'` | Status sijil SSL Cloudflare for SaaS |
| `last_error` | `text` | NULL | Mesej ralat tersanitasi (tiada secret) |
| `verified_at`, `activated_at`, `suspended_at`, `removed_at` | `timestamptz` | NULL | Jejak kitaran hayat |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | Timestamps |

- **Indexes:** `UNIQUE (hostname)`, `UNIQUE (cloudflare_custom_hostname_id)`, `INDEX (tenant_id, status)`, `INDEX (project_id, is_primary)`.
- **Validasi Aplikasi:** Tolak `gosme.my`, `*.gosme.my`, dan mana-mana subdomain `demo-*` / reserved daripada didaftarkan sebagai Custom Domain.

### 3.2 Jadual `hostname_ownership_history`

| Kolum | Jenis | Kekangan / Default | Tujuan |
|---|---|---|---|
| `id` | `uuid` | PK | Identiti unik rekod sejarah |
| `hostname` | `varchar(255)` | NOT NULL | Hostname normalized |
| `hostname_type` | `varchar(16)` | NOT NULL | `subdomain` \| `custom_domain` |
| `tenant_id` | `uuid` | NOT NULL, FK → `tenants.id` | Pemilik pada tempoh tersebut |
| `project_id` | `varchar(64)` | NOT NULL | Projek pemilik |
| `valid_from` | `timestamptz` | NOT NULL | Mula pemilikan |
| `valid_to` | `timestamptz` | NULL | Tamat pemilikan (`NULL` = aktif semasa) |
| `reason` | `varchar(64)` | NOT NULL | `registered` \| `transferred` \| `removed` \| `retired` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | Timestamps |

- **Indexes:** `INDEX (hostname, valid_from, valid_to)`, `INDEX (tenant_id, valid_from)`.
- **Kegunaan:** Menghalang trafik bandwidth lama daripada dikreditkan kepada tenant baharu selepas reassignment domain/slug.

---

## 4. Audit Unpublish Guard (`OD-05-05`)

- **`UnpublishProjectController` & `SitePublicationActivator::unpublish()`:** Sah menukar `active_release_id = null` dan memanggil `SitePublishKvIndex::removeIfEnabled()` sambil **mengekalkan** `site_releases`, `projects`, `tenants`, `users`, dan objek R2.
- **Guard Baharu:**
  - `SitePublication::deleting` → memanggil `SitePublishKvIndex::removeIfEnabled($publication)`.
  - `Project::deleting` → memanggil `removeIfEnabled()` bagi setiap `SitePublication` projek tersebut sebelum DB cascade.
  - `Tenant::deleting` → memanggil `removeIfEnabled()` bagi setiap `SitePublication` tenant tersebut sebelum DB cascade.
  - `SitePublicationActivator::activate()` → memadam kunci KV lama apabila `slug` atau `parent_host` sedia ada ditukar.
- **Batasan yang Belum Disahkan / Di Luar Skop Eloquent:** Pemadaman terus melalui raw SQL (`DELETE FROM tenants` / `DELETE FROM users`) di luar Eloquent masih boleh memintas hook `deleting` kerana FK `ON DELETE CASCADE` di PostgreSQL. Untuk perlindungan penuh terhadap raw SQL, pertimbangkan `ON DELETE RESTRICT` pada migration berasingan apabila diluluskan pemilik.

---

## 5. Senarai Fail Berubah

- **Baharu:**
  - `shared/reserved-subdomains.json`
  - `workers/gosme-site-delivery/test/reserved-parity.test.ts`
  - `workers/gosme-site-delivery/test/cache-policy.test.ts`
  - `laravel/tests/Unit/Hosting/ReservedSubdomainsParityTest.php`
  - `laravel/tests/Feature/SitePublicationUnpublishGuardTest.php`
  - `docs/decisions/GOSME-D2-OD-05-OWNER-DECISIONS.md`
  - `docs/audits/GOSME-D2-MODULE-2C-IMPLEMENTATION-REPORT.md`
- **Diubah:**
  - `workers/gosme-site-delivery/tsconfig.json`
  - `workers/gosme-site-delivery/src/slug.ts`
  - `workers/gosme-site-delivery/src/index.ts`
  - `laravel/config/site-publishing.php`
  - `laravel/app/Services/Hosting/Bandwidth/HostnameTenantMapper.php`
  - `laravel/app/Models/SitePublication.php`
  - `laravel/app/Models/Project.php`
  - `laravel/app/Models/Tenant.php`
  - `laravel/app/Support/SitePublish/SitePublicationActivator.php`

---

## 6. Perkara Belum Disahkan & Kawalan Sempadan

- **Cloudflare for SaaS (`NOT READY`):** Custom Domains kekal ditangguhkan (`CUSTOM_DOMAINS_ENABLED=false`).
- **Deploy Worker `Cache-Control` ke staging/produksi:** Ujian unit/integrasi Worker lulus secara tempatan; tiada deploy dibuat dalam tugasan ini.
- **Kawalan Runtime Kekal OFF:**
  - `CUSTOM_DOMAINS_ENABLED=false`
  - `HOSTING_USAGE_SCHEDULER_ENABLED=false`
  - `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_SOURCE=none`
- **Tiada sentuhan:** 6 fail untracked sedia ada dalam `laravel/`, production DB, staging DB, Cloudflare DNS/KV/R2. Tiada merge, push, atau deployment.

---

**`MODULE 2C IMPLEMENTATION COMPLETE — CUSTOM DOMAINS DEFERRED PENDING CLOUDFLARE FOR SAAS`**
