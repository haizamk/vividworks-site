# GOSME D2 MODULE 2 — DOMAIN & SSL MANAGEMENT + EXISTING CUSTOMER SUBDOMAIN AUDIT

- **Tarikh Audit:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `d8e10e6` (`docs(audit): record owner partial acceptance for D2 Module 1B live GraphQL`)
- **Skop:** Audit teknikal **100% READ-ONLY** terhadap:
  1. Keseluruhan inventori subdomain pelanggan `*.gosme.my` sedia ada (DB produksi, DB staging, Cloudflare DNS, Worker routes, KV `SLUG_INDEX` & `SLUG_INDEX_STAGING`, Cloudflare GraphQL Analytics 7d & 30d, dan HTTP `HEAD` langsung).
  2. Kesediaan infrastruktur **Custom Domain & SSL** melalui **Cloudflare for SaaS** (`OD-02-05`).
  3. Keserasian **Cloudflare Worker, KV, R2**, **Bandwidth Metering (D2 Module 1B)**, dan **Disk Metering (D2 Module 1)**.
- **Kawalan Runtime & Produksi:** Tiada kod diubah, tiada migration, tiada perubahan DNS/Worker/KV/R2/DB. Semua kawalan D2 Module 1/1B kekal OFF (`HOSTING_USAGE_SCHEDULER_ENABLED=false`, `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_SOURCE=none`).
- **Status Akhir:** **`AUDIT COMPLETE — AWAITING OWNER ARCHITECTURE APPROVAL`**

---

## 1. Executive Summary

| Penemuan Utama | Status | Bukti Teknikal | Implikasi kepada D2 Module 2 & 1B |
|---|---|---|---|
| **KV vs DB Drift Kritikal (Production)** | **VERIFIED** | `vividworks_production_db.site_publications` = **0 baris** (`0` releases, `3` tenants), tetapi **Cloudflare Production KV (`SLUG_INDEX`)** mengandungi **5 laman LIVE (`HTTP 200`)**: `ayamkhairul`, `ayamsegar`, `vividworks`, `prod-a6-test`, `prod-i12-gate-20261214t124016z`. | Collector Bandwidth `HostnameTenantMapper` akan mengkuarantinkan semua 5 laman ini sebagai `no_active_publication` sehingga pemilikan DB diselaraskan/direkonsiliasi. |
| **KV Orphan Entries (Staging)** | **VERIFIED** | `vividworks_staging_db.site_publications` = **1 baris** (`demo-spae2e-demo`), tetapi **KV `SLUG_INDEX_STAGING`** mengandungi **3 entri** (2 daripadanya orphan: `pub:gosme.my:spae2e-demo` & `pub:staging.gosme.my:spae2e-demo`). | `spae2e-demo.gosme.my` kini mengembalikan `HTTP 404` kerana Worker hanya membaca KV staging jika slug bermula dengan `demo-`. |
| **Cloudflare for SaaS Belum Diaktifkan** | **VERIFIED** | `GET /zones/{zone}/custom_hostnames` → **HTTP `403` error `1404`** (*"No quota has been allocated for this zone or for this account"*). `fallback_origin` → **HTTP `401` error `1456`** (*"available with SSL for SaaS"*). | Custom Domains (OD-02-05) **tidak boleh** dilancarkan sehingga Cloudflare for SaaS / SSL for SaaS diaktifkan pada akaun/zon `gosme.my`. |
| **3-Way Reserved Slug Drift** | **VERIFIED** | Worker `src/slug.ts` (**24** slug), Laravel `site-publishing.php` (**28** slug), `HostnameTenantMapper.php` (**29** slug). `m`, `account`, `support`, `status`, `www` tidak seragam. | Perlu satu sumber autoritatif (single source of truth) sebelum Custom Domain & pengurusan subdomain dibina. |
| **Header `Cache-Control: immutable` Pada HTML** | **VERIFIED** | Semua 6 laman Worker `HTTP 200` mengembalikan `cache-control: public, max-age=31536000, immutable` pada `text/html`. | Pelawat/pelayar boleh menyimpan HTML lama sehingga 1 tahun selepas penerbitan semula atau pertukaran domain utama. |
| **Tiada Jadual Custom Domain dalam DB** | **VERIFIED** | `\dt public.*domain*` → **0 jadual** dalam kedua-dua `vividworks_production_db` dan `vividworks_staging_db`. | Memerlukan reka bentuk skema baharu yang diluluskan (berasingan daripada `site_publications`). |
| **Pengurusan Redirect `www` di Worker** | **VERIFIED** | `https://www.gosme.my/` mengembalikan `HTTP/2 301` → `https://gosme.my/` melalui Worker `gosme-site-delivery-production`. | Trafik `www.gosme.my` masih merekodkan 108 req (7d) & 170 req (30d) di Cloudflare Analytics (termasuk port `:8080` & `:8443`). |

---

## 2. Inventori Lengkap Subdomain & Infrastruktur Sedia Ada

### 2.1 Zon & DNS Cloudflare (`gosme.my` — `f9398de8615fb996429ce98c96a91e49`)

- **Pelan Zon:** `Free Website` (`$0`), Status: `active`.
- **Rekod DNS (8 rekod total, dibaca pada `2026-12-24T14:02:56Z`):**

| Name | Type | Content / Target | Proxy | TTL | Nota |
|---|---|---|---|---|---|
| `*.gosme.my` | `A` | `192.0.2.1` | **Proxied** | Auto | Wildcard dikendalikan oleh Worker (`gosme-site-delivery-production`) |
| `app.gosme.my` | `A` | `51.79.170.224` | DNS only | Auto | GOSME Studio; Worker route exclusion `app.gosme.my/* → null` |
| `gosme.my` | `A` | `51.79.170.224` | DNS only | Auto | Apex marketing site |
| `rsend.gosme.my` | `CNAME` | `rsend-apne1.forge.rmta.net` | DNS only | Auto | Email (Resend) |
| `send.gosme.my` | `CNAME` | `send.forge.rmta.net` | DNS only | Auto | Email (Resend) |
| `gosme.my` | `MX` | `receive-apne1.forge.rmta.net` (prio `10`) | DNS only | Auto | Email (Resend) |
| `_dmarc.gosme.my` | `TXT` | `v=DMARC1; p=none;` | DNS only | Auto | DMARC |
| `resend._domainkey.gosme.my` | `TXT` | `p=MIGfMA0...IDAQAB` | DNS only | Auto | DKIM |

### 2.2 Cloudflare Worker Routes (`gosme.my`)

| Route ID | Pattern | Script | Fail Open |
|---|---|---|---|
| `3a63559b7ce24ba3a093233285b8dd38` | `*.gosme.my/*` | `gosme-site-delivery-production` | `false` |
| `82cfa8cefb1b401f9cc7e2bb773bda63` | `app.gosme.my/*` | `null` (exclusion) | `false` |

### 2.3 Inventori Pangkalan Data (`ag-centralpg`)

| Database | `tenants` | `site_releases` | `site_publications` | Jadual `*domain*` |
|---|---:|---:|---:|---:|
| `vividworks_production_db` | `3` | **`0`** | **`0`** | **`0`** |
| `vividworks_staging_db` | `34` | `4` | `1` (`demo-spae2e-demo`) | **`0`** |

### 2.4 Inventori Cloudflare KV

**Production KV — `SLUG_INDEX` (`7b71affcbee8403d8fb2bcd7f6ff9985`) — 5 entri (`list_complete: true`):**

| KV Key | `release_id` | `updated_at` (UTC) | Padanan DB Prod |
|---|---|---|---|
| `pub:gosme.my:ayamkhairul` | `ddf91daa-c806-4701-b402-598d7c0f34d3` | `2026-12-14T13:55:51+00:00` | **TIADA dalam DB** |
| `pub:gosme.my:ayamsegar` | `6b0b0626-a793-416e-9ab9-aa2bd8947eea` | `2026-12-20T11:05:08+00:00` | **TIADA dalam DB** |
| `pub:gosme.my:prod-a6-test` | `f326a2d4-5913-4088-9275-1b29f64ad659` | `2026-12-21T04:49:29+00:00` | **TIADA dalam DB** |
| `pub:gosme.my:prod-i12-gate-20261214t124016z` | `c97b835e-9077-4591-a8d1-897593b63e70` | `2026-12-14T12:41:15+00:00` | **TIADA dalam DB** |
| `pub:gosme.my:vividworks` | `ce5b545f-c700-4f2d-b22b-abe4a52bcb38` | `2026-12-14T10:58:42+00:00` | **TIADA dalam DB** |

**Staging KV — `SLUG_INDEX_STAGING` (`00c24917ab1b43f987238912683a16ab`) — 3 entri (`list_complete: true`):**

| KV Key | `release_id` | `updated_at` (UTC) | Padanan DB Staging |
|---|---|---|---|
| `pub:gosme.my:demo-spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `2026-12-11T23:06:34+00:00` | **YA** (`tenant_id: 01a26542-...`) |
| `pub:gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `2026-12-11T17:32:07+00:00` | Orphan (tiada prefix `demo-`) |
| `pub:staging.gosme.my:spae2e-demo` | `fe55a256-0394-4766-be43-285e9248cb39` | `2026-12-11T17:49:26+00:00` | Orphan (`parent_host=staging.gosme.my`) |

### 2.5 Cloudflare GraphQL Analytics (`httpRequestsAdaptiveGroups` — 7d & 30d)

- **7 hari (`2026-12-17T16:00Z` → `2026-12-24T15:59Z`):** 23 hostname unik (termasuk port `:8080`, `:8443`).
- **30 hari (`2026-11-24T16:00Z` → `2026-12-24T15:59Z`):** Tambahan hostname ujian/pilot terdahulu (`gosme-prod-smoke-dec12`, `gosme-b3-smoke-20261214..16`, `gosme-pilot-followup-dec12`, `gosme-pilot-khairul-dec12`, `gosme-pilot-signoff-dec14`, `gosme-docker-e2e-20261212`, `khairul-haizam`, `spae2e-demo`).

---

## 3. Jadual `hostname → tenant → project → publication`

| Hostname Penuh | Slug | Parent Host | Tenant ID | Project ID | Status Pub | Active Release ID | DNS / Routing | Worker / KV | Akses Live (`HEAD`) | Status Bandwidth Metering |
|---|---|---|---|---|---|---|---|---|---|---|
| `ayamkhairul.gosme.my` | `ayamkhairul` | `gosme.my` | *Tidak dalam DB* | *Tidak dalam DB* | KV Live (No DB row) | `ddf91daa-c806-4701-b402-598d7c0f34d3` | `*.gosme.my` Proxied | `SLUG_INDEX` (prod) | `HTTP/2 200` (`production`) | **Quarantined** (`no_active_publication`) |
| `ayamsegar.gosme.my` | `ayamsegar` | `gosme.my` | *Tidak dalam DB* | *Tidak dalam DB* | KV Live (No DB row) | `6b0b0626-a793-416e-9ab9-aa2bd8947eea` | `*.gosme.my` Proxied | `SLUG_INDEX` (prod) | `HTTP/2 200` (`production`) | **Quarantined** (`no_active_publication`) |
| `vividworks.gosme.my` | `vividworks` | `gosme.my` | *Tidak dalam DB* | *Tidak dalam DB* | KV Live (No DB row) | `ce5b545f-c700-4f2d-b22b-abe4a52bcb38` | `*.gosme.my` Proxied | `SLUG_INDEX` (prod) | `HTTP/2 200` (`production`) | **Quarantined** (`no_active_publication`) |
| `prod-a6-test.gosme.my` | `prod-a6-test` | `gosme.my` | *Tidak dalam DB* | *Tidak dalam DB* | KV Live (No DB row) | `f326a2d4-5913-4088-9275-1b29f64ad659` | `*.gosme.my` Proxied | `SLUG_INDEX` (prod) | `HTTP/2 200` (`production`) | **Quarantined** (`no_active_publication`) |
| `prod-i12-gate-20261214t124016z.gosme.my` | `prod-i12-gate-20261214t124016z` | `gosme.my` | *Tidak dalam DB* | *Tidak dalam DB* | KV Live (No DB row) | `c97b835e-9077-4591-a8d1-897593b63e70` | `*.gosme.my` Proxied | `SLUG_INDEX` (prod) | `HTTP/2 200` (`production`) | **Quarantined** (`no_active_publication`) |
| `demo-spae2e-demo.gosme.my` | `demo-spae2e-demo` | `gosme.my` | `01a26542-219b-7135-af84-d23557cbe317` | `vw_spae2e_01m9jravcz6zsa2tfxkxk088g6` | Active (Staging DB) | `fe55a256-0394-4766-be43-285e9248cb39` | `*.gosme.my` Proxied | `SLUG_INDEX_STAGING` | `HTTP/2 200` (`staging`) | **Excluded** (`staging_prefix_excluded`) |
| `spae2e-demo.gosme.my` | `spae2e-demo` | `gosme.my` | — | — | Orphan KV | `fe55a256-...` (staging KV) | `*.gosme.my` Proxied | `SLUG_INDEX_STAGING` (orphan) | `HTTP/2 404` | **Quarantined** (`no_active_publication`) |
| `app.gosme.my` | `app` | `gosme.my` | — | — | Sistem | — | `A 51.79.170.224` DNS-only | Route excluded (`null`) | `HTTP/2 200` | **Excluded** (`reserved_subdomain`) |
| `gosme.my` | *(apex)* | `gosme.my` | — | — | Sistem | — | `A 51.79.170.224` DNS-only | Apex (no Worker) | `HTTP/2 200` | **Excluded** (`apex_host`) |
| `www.gosme.my` | `www` | `gosme.my` | — | — | Sistem | — | `*.gosme.my` Proxied | Worker 301 → apex | `HTTP/2 301` | **Excluded** (`reserved_subdomain`) |
| `m.gosme.my` | `m` | `gosme.my` | — | — | Sistem/Scan | — | `*.gosme.my` Proxied | KV miss → 404 | `HTTP/2 404` | **Excluded** (`reserved_subdomain`) |

---

## 4. Klasifikasi 5 Kategori Subdomain

1. **Active Customer Subdomain (LIVE di KV + R2, tetapi perlu rekonsiliasi DB `site_publications`):**
   - `ayamkhairul.gosme.my` (`HTTP/2 200`, 4 req / 15,121 B dlm 7d)
   - `ayamsegar.gosme.my` (`HTTP/2 200`, 5 req / 6,849 B dlm 7d)
   - `vividworks.gosme.my` (`HTTP/2 200`, 2 req / 6,133 B dlm 7d)
   - *Nota tegas:* Tiada satu pun daripada 3 laman ini wujud dalam `vividworks_production_db.site_publications` ketika audit ini dijalankan — **tiada pemilikan tenant diandaikan tanpa bukti DB**.

2. **Reserved / System Subdomain:**
   - `gosme.my` (apex), `app.gosme.my`, `www.gosme.my`, `m.gosme.my`, `api.gosme.my`, `billing.gosme.my`, `mail.gosme.my`, `staging.gosme.my`, `rsend.gosme.my`, `send.gosme.my`, `_dmarc.gosme.my`, `resend._domainkey.gosme.my`.
   - **Drift 3-hala dikesan:**
     - Worker (`src/slug.ts`): 24 slug (**tiada** `account`, `support`, `status`, `www`, `m`).
     - Laravel (`config/site-publishing.php`): 28 slug (**tiada** `m`).
     - Bandwidth Collector (`HostnameTenantMapper.php`): 29 slug (termasuk `m`).

3. **Staging / Demo / Test / Gate Subdomain:**
   - `demo-spae2e-demo.gosme.my` (aktif dalam `vividworks_staging_db` & `SLUG_INDEX_STAGING`, `HTTP 200`, `x-vividworks-delivery-env: staging`).
   - `prod-a6-test.gosme.my` & `prod-i12-gate-20261214t124016z.gosme.my` (masih LIVE dalam KV `SLUG_INDEX` produksi — `HTTP 200`, tiada dalam DB produksi; kelihatan seperti ujian/gate penerbitan Disember 2026).

4. **Unmapped / Unknown Subdomain (trafik diperhatikan di Cloudflare Analytics):**
   - `bisnesanda.gosme.my` (15 req / 7d), `kedai-repair-tv.gosme.my` (4 req / 7d), `khairul-haizam.gosme.my` (20 req / 30d), `notexistsapp.gosme.my` (1 req / 7d), `a.gosme.my` (2 req / 7d), `mn.gosme.my` (4 req / 7d), `www.gosme.my:8080` (6 req / 7d), `www.gosme.my:8443` (5 req / 7d).

5. **Inactive / Retired Subdomain (bukti KV orphan atau trafik 30d terdahulu):**
   - `spae2e-demo.gosme.my` (orphan dalam `SLUG_INDEX_STAGING`, kini `HTTP 404`).
   - `staging.gosme.my` (`pub:staging.gosme.my:spae2e-demo` dalam `SLUG_INDEX_STAGING`, kini trafik 7d = 1 req).
   - Hostname smoke/pilot Disember 2026 (tiada dalam KV/DB): `gosme-b3-smoke-20261214..20.gosme.my`, `gosme-prod-smoke-dec12.gosme.my`, `gosme-pilot-followup-dec12.gosme.my`, `gosme-pilot-khairul-dec12.gosme.my`, `gosme-pilot-signoff-dec14.gosme.my`, `gosme-docker-e2e-20261212.gosme.my`.

---

## 5. Rajah Aliran Subdomain Sedia Ada

```mermaid
flowchart TD
    Visitor["Pelawat (HTTPS)"] --> CF["Cloudflare Zone: gosme.my (Free)"]
    CF -->|"app.gosme.my / gosme.my (DNS-only)"| VPS["VPS Origin (51.79.170.224)"]
    CF -->|"*.gosme.my (Proxied)"| Worker["Worker: gosme-site-delivery-production"]
    Worker -->|"www.gosme.my"| Redir["301 -> https://gosme.my"]
    Worker -->|"SYSTEM_RESERVED_SUBDOMAINS"| R404["404 JSON"]
    Worker -->|"prefix demo-*"| KVS["KV: SLUG_INDEX_STAGING"]
    Worker -->|"slug biasa"| KVP["KV: SLUG_INDEX"]
    KVS --> R2S["R2: vividworks-site-releases-staging"]
    KVP --> R2P["R2: vividworks-site-releases-production"]
```

---

## 6. Seni Bina Sasaran: Subdomain GOSME + Custom Domain (Cloudflare for SaaS — `OD-02-05`)

```mermaid
flowchart TD
    Visitor["Pelawat (HTTP/HTTPS)"] --> Edge["Cloudflare Edge (gosme.my Zone + SSL for SaaS)"]
    Edge -->|"HTTP -> HTTPS Redirect"| Edge
    Edge -->|"*.gosme.my (Sedia Ada — Tidak Diubah)"| Worker["Worker: gosme-site-delivery-production"]
    Edge -->|"Custom Domain (CNAME -> fallback.gosme.my)"| Worker

    Worker --> CheckHost{"Jenis Hostname?"}
    CheckHost -->|"*.gosme.my"| SubPath["Laluan Subdomain Sedia Ada"]
    CheckHost -->|"Custom Domain"| CustomPath["KV: HOST_INDEX (host:{hostname})"]

    SubPath -->|"demo-*"| KVS["KV: SLUG_INDEX_STAGING -> R2 Staging"]
    SubPath -->|"slug biasa"| KVP["KV: SLUG_INDEX -> R2 Production"]

    CustomPath -->|"secondary / www mismatch"| RedirCanon["301 -> Canonical Primary Hostname"]
    CustomPath -->|"primary / active"| R2P["R2 Production (releases/{release_id}/...)"]
    CustomPath -->|"tiada / belum disahkan"| C404["404 Mesra Pelanggan"]
```

### Reka Bentuk Keserasian Wajib

- **Coexistence Serentak:** Satu `tenant` / `project` boleh memiliki `{slug}.gosme.my` (sentiasa aktif sebagai alamat asas GOSME) **dan** satu atau lebih Custom Domain (contoh: `example.com` + `www.example.com`) secara serentak.
- **Primary vs Alternate Domain:**
  - Medan `is_primary` pada jadual baharu `site_custom_domains` menentukan **canonical URL**.
  - Pilihan polisi redirect: `301` daripada alternate (`www` ↔ apex atau subdomain ↔ primary custom domain jika diaktifkan oleh pelanggan).
  - HTTP → HTTPS dikuatkuasakan secara edge di Cloudflare (Always Use HTTPS).
- **DCV & SSL Lifecycle:** Melalui **Cloudflare for SaaS Custom Hostnames** (TXT / HTTP DCV, status: `pending_validation` → `active`, SSL: `pending_issuance` → `active`, `expired`/`error`).
- **Pencegahan Pertindihan Hostname:** `UNIQUE (hostname)` global pada `site_custom_domains` + larangan mendaftarkan `*.gosme.my` atau `gosme.my` sebagai Custom Domain.
- **Removal / Replacement / Reassignment:**
  - Padam/ganti Custom Domain membuang rekod `HOST_INDEX` dan Custom Hostname Cloudflare; `{slug}.gosme.my` **kekal tidak terjejas**.
  - Reassignment ke tenant lain wajib merekodkan `assigned_from` / `assigned_to` dalam sejarah pemilikan hostname sebelum domain diaktifkan semula.

---

## 7. Analisis Keserasian Cloudflare Worker, KV & R2

| Komponen | Keadaan Semasa | Perubahan Diperlukan untuk Custom Domain | Kesan ke Atas `*.gosme.my` |
|---|---|---|---|
| **Worker (`src/index.ts`)** | Hanya memanggil `slugFromHost(host, "gosme.my")`; menolak semua host lain dengan `404`. | Tambah cawangan fallback **selepas** semakan `*.gosme.my`: jika host bukan `*.gosme.my`, semak KV baharu `HOST_INDEX` (`host:{normalized_hostname}`). | **Sifar kesan** — laluan `*.gosme.my` kekal pertama dan tidak diubah. |
| **KV `SLUG_INDEX`** | `pub:gosme.my:{slug}` → `{release_id, output_sha256, updated_at}`. | **Dikekalkan 100%**. Tambah namespace baharu `HOST_INDEX` khusus untuk Custom Domain (`host:{domain}` → `{release_id, tenant_id, canonical_host, redirect_mode, updated_at}`). | **Tiada perubahan struktur**. |
| **R2 Buckets** | `RELEASES` (prod) & `RELEASES_STAGING` (staging). | **Tiada perubahan**. Custom Domain hanya membaca `RELEASES` (production). Staging `demo-*` tidak dibenarkan guna Custom Domain produksi. | **Pemisahan staging/prod kekal ketat**. |
| **Cache-Control** | `public, max-age=31536000, immutable` pada **semua** fail termasuk HTML. | Cadangan: `text/html` guna `public, max-age=0, must-revalidate` (atau `s-maxage=60`); aset berhash kekal `immutable`. | Mengelakkan HTML lama tersangkut di browser/edge selepas republish atau tukar domain utama. |

---

## 8. Analisis Keserasian Bandwidth & Disk Metering (D2 Module 1 & 1B)

- **Bandwidth (`OD-02-05`):** Kerana Custom Domains menggunakan **Cloudflare for SaaS** di bawah zon `gosme.my`, semua trafik Custom Domain turut muncul dalam dataset `httpRequestsAdaptiveGroups` dengan `clientRequestHttpHost` = domain pelanggan.
- **Evolusi `HostnameTenantMapper`:**
  1. Kekalkan padanan sedia ada `*.gosme.my` → `site_publications` (`parent_host = 'gosme.my'`).
  2. Tambah cawangan kedua: hostname bukan `*.gosme.my` → `site_custom_domains` (`status = 'active'`).
  3. Kekalkan penolakan ketat `demo-*`, `reserved_slugs`, `apex_host`, dan pengkuarantinan `no_active_publication` / `unmapped_custom_domain`.
- **Zero Double Counting:** Redirect `301` hanya menghantar header kecil sekali di hostname asal dan HTML sekali di canonical hostname — `edgeResponseBytes` hanya mengira bait sebenar yang dihantar bagi setiap request.
- **Perlindungan Reassignment:** Wujudkan jadual sejarah `hostname_ownership_history (hostname, tenant_id, project_id, valid_from, valid_to)` sebelum reassignment domain/slug dibenarkan secara meluas.
- **Disk Space:** Tidak berubah (Custom Domain berkongsi `SiteRelease` yang sama; tiada penduaan fail R2).

---

## 9. Isu Keserasian & Risiko Migrasi

1. **Cloudflare for SaaS Belum Diprovision (`HIGH`):** HTTP `403` error `1404` / HTTP `401` error `1456` — memerlukan pengaktifan SSL for SaaS di Cloudflare sebelum sebarang pembangunan Custom Domain live boleh diuji.
2. **KV vs DB Production Drift (`HIGH`):** 5 laman LIVE dalam KV `SLUG_INDEX` tiada dalam `vividworks_production_db.site_publications`. Wajib disiasat & direkonsiliasi sebelum mengaktifkan Bandwidth Collector produksi.
3. **3-Way Reserved Slug Drift (`MEDIUM`):** Selaraskan senarai antara `workers/gosme-site-delivery/src/slug.ts`, `laravel/config/site-publishing.php`, dan `HostnameTenantMapper.php` (khususnya `m`, `account`, `support`, `status`, `www`).
4. **HTML `Cache-Control: immutable` (`MEDIUM`):** Risiko kandungan lama disimpan 1 tahun pada pelayar selepas kemas kini laman atau pertukaran canonical domain.
5. **Orphan Keys dalam `SLUG_INDEX_STAGING` (`LOW`):** `pub:gosme.my:spae2e-demo` & `pub:staging.gosme.my:spae2e-demo` (tiada kesan kepada laman produksi, tetapi perlu pembersihan terkawal kemudian dengan kelulusan pemilik).

---

## 10. Strategi Mengekalkan Semua Subdomain Pelanggan Sedia Ada

1. **Tiada perubahan** kepada `site_publications.slug`, `parent_host`, atau rekod KV `SLUG_INDEX` sedia ada.
2. **Additive-only Worker routing:** `*.gosme.my` kekal sebagai laluan utama sebelum cawangan `HOST_INDEX` Custom Domain ditambah.
3. **Feature-flagged rollout:** Urus keupayaan Custom Domain di belakang toggle baharu (`CUSTOM_DOMAINS_ENABLED=false` secara lalai).
4. **Fallback automatik:** Jika Custom Domain dipadam atau gagal SSL, `{slug}.gosme.my` kekal `HTTP 200` tanpa downtime.
5. **Rekonsiliasi baca-sahaja dahulu:** Kenal pasti pemilik sebenar 5 laman KV produksi sebelum sebarang pemetaan/backfill DB dilaksanakan (memerlukan kelulusan pemilik berasingan).

---

## 11. Acceptance Criteria (Jaminan Keselamatan Subdomain Sedia Ada)

1. Semua 5 laman `SLUG_INDEX` sedia ada (`ayamkhairul`, `ayamsegar`, `vividworks`, `prod-a6-test`, `prod-i12-gate-20261214t124016z`) terus memulangkan `HTTP/2 200` dengan `X-Vividworks-Release-Id` yang sama selepas perubahan Worker.
2. `demo-spae2e-demo.gosme.my` kekal dilayan oleh `SLUG_INDEX_STAGING` / `RELEASES_STAGING` dan dikecualikan daripada kuota bandwidth.
3. `app.gosme.my` dan `gosme.my` kekal tidak dipintas oleh Worker.
4. `www.gosme.my` terus redirect `301` → `https://gosme.my/`.
5. Senarai `reserved_slugs` diselaraskan 100% antara Worker, Laravel publishing config, dan Bandwidth Collector.
6. Custom Domain baharu (apabila SSL for SaaS aktif) boleh disambungkan, disahkan SSL, dan dipadam tanpa mengganggu `{slug}.gosme.my`.
7. Trafik Custom Domain direkodkan tepat ke `tenant_id` pemilik melalui `clientRequestHttpHost` tanpa double counting dan tanpa kebocoran silang tenant.

---

## 12. Owner Decisions Required (`GOSME-D2-OD-03`)

1. **OD-03-01 — Pengaktifan Cloudflare for SaaS:** Adakah pemilik meluluskan pengaktifan SSL for SaaS pada akaun Cloudflare untuk zon `gosme.my` (termasuk semakan kos 100 hostname percuma / kadar tambahan)?
2. **OD-03-02 — Rekonsiliasi 5 Laman KV Produksi:** Sahkan pemilik/tenant sebenar bagi `ayamkhairul`, `ayamsegar`, `vividworks`, dan sama ada `prod-a6-test` / `prod-i12-gate-20261214t124016z` harus dikekalkan atau ditamatkan kemudian.
3. **OD-03-03 — Penyeragaman Reserved Slugs:** Luluskan satu senarai autoritatif untuk menyelaraskan Worker (`src/slug.ts`), `config/site-publishing.php`, dan `HostnameTenantMapper.php` (termasuk `m`, `account`, `support`, `status`, `www`).
4. **OD-03-04 — Polisi `Cache-Control` HTML:** Luluskan penukaran `Cache-Control` bagi fail `text/html` daripada `max-age=31536000, immutable` kepada `max-age=0, must-revalidate` (aset berhash kekal `immutable`).
5. **OD-03-05 — Skema `site_custom_domains` & `hostname_ownership_history`:** Luluskan cadangan jadual baharu dan pembangunan berfasa (staging terlebih dahulu, feature flag OFF secara lalai).

---

**`AUDIT COMPLETE — AWAITING OWNER ARCHITECTURE APPROVAL`**
