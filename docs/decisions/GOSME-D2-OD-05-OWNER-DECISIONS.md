# GOSME D2 — `OD-05` OWNER DECISIONS

- **Tarikh Keputusan:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Commit Rujukan:** `be388b2` (`docs(audit): add D2 Module 2B domain and hosting readiness audit`)
- **Status Umum:** **APPROVED FOR MODULE 2C IMPLEMENTATION — CUSTOM DOMAINS DEFERRED**

---

## Rekod Keputusan Pemilik (`OD-05`)

| ID | Bidang | Keputusan Pemilik | Implikasi & Batasan |
|---|---|---|---|
| **OD-05-01** | **Cloudflare for SaaS** | **`DEFERRED` — `CUSTOM_DOMAINS_ENABLED=false`** | Custom Domains kekal **`NOT READY`**. Cloudflare for SaaS **tidak boleh** diaktifkan atau digantikan dengan laluan terus ke VPS/origin (mematuhi `OD-02-05`). |
| **OD-05-02** | **Reserved Slug Policy** | **`APPROVED`** | `shared/reserved-subdomains.json` (`29` slug kanonik) menjadi satu sumber autoritatif merentas Worker, Laravel `config/site-publishing.php`, dan Bandwidth Collector `HostnameTenantMapper.php`, dengan automated parity tests. |
| **OD-05-03** | **Cache Policy** | **`APPROVED FOR STAGING TEST`** | `text/html` & `manifest.json` menggunakan `Cache-Control: public, max-age=0, must-revalidate` + `ETag: "{output_sha256}"` dengan sokongan `304 Not Modified`. Aset statik berhash kekal `public, max-age=31536000, immutable`. **Belum diluluskan untuk deploy produksi.** |
| **OD-05-04** | **Custom Domain Schema** | **`APPROVED FOR DESIGN`** | Reka bentuk terperinci `site_custom_domains` dan `hostname_ownership_history` disediakan (tiada migration dicipta atau dijalankan di produksi). |
| **OD-05-05** | **Unpublish Guard** | **`APPROVED`** | Audit dan perlaksanaan guard Eloquent `deleting` pada `SitePublication`, `Project`, dan `Tenant`, serta pembersihan kunci KV lama apabila `slug`/`parent_host` berubah dalam `SitePublicationActivator::activate()`. |

---

## Prasyarat Membuka Blocker Cloudflare for SaaS (`OD-05-01`)

1. Kelulusan pemilik untuk mengaktifkan **Cloudflare for SaaS (SSL for SaaS)** pada akaun Cloudflare bagi zon `gosme.my`.
2. Pengesahan kuota Custom Hostnames tersedia (`GET /zones/{zone}/custom_hostnames` tidak lagi memulangkan HTTP `403` error `1404`).
3. Penyediaan rekod DNS `fallback.gosme.my` dan konfigurasi fallback origin (`GET /custom_hostnames/fallback_origin` tidak lagi memulangkan HTTP `401` error `1456`).
4. Penyediaan namespace KV baharu `HOST_INDEX` (prod & staging) serta ujian end-to-end staging penuh sebelum `CUSTOM_DOMAINS_ENABLED` boleh dihidupkan.

---

## Kawalan Runtime Kekal OFF

- `CUSTOM_DOMAINS_ENABLED=false`
- `HOSTING_USAGE_SCHEDULER_ENABLED=false`
- `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`
- `HOSTING_USAGE_BANDWIDTH_ENABLED=false`
- `HOSTING_USAGE_BANDWIDTH_SOURCE=none`
