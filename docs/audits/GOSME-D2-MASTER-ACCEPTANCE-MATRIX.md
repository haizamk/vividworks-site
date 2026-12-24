# GOSME D2 — MASTER ACCEPTANCE MATRIX

- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `2f70a13` *(sebelum commit dokumentasi Module 2H ini)*
- **Tarikh Konsolidasi (MYT):** 24 Disember 2026 (`2026-12-24T15:57Z`)
- **Status Konsolidasi:** **`MODULE 2H COMPLETE — D2 OWNER ACCEPTANCE AND RESIDUAL RISKS DOCUMENTED`**

> **Nota Skema Status:** Setiap modul menggunakan salah satu daripada 5 kategori status rasmi sahaja:
> - `ACCEPTED`
> - `ACCEPTED FOR MVP`
> - `PARTIALLY ACCEPTED`
> - `DEFERRED`
> - `NOT VERIFIED`

---

## 1. Matriks Penerimaan Induk — Semua 11 Modul Fasa D2

| Modul | Tajuk | Commit Rujukan | Status Rasmi | Ringkasan Bukti & Batasan |
|---|---|---|---|---|
| **D2 Module 1** | Hosting Usage & Resource Management (Disk Metering, API, `OD-01` Monthly Rollover, Dashboard label) | `71847bf`, `1ebbee1`, `0ea17e1`, `5bb121f` | **`ACCEPTED`** | `HostingUsageApiTest` lulus; `OD-01` reset 1hb 00:00 MYT; mod observe-only (`upload_blocked=false`); scheduler/enforcement OFF. |
| **D2 Module 1B** | Bandwidth Metering Architecture Audit & Cloudflare GraphQL Collector (`OD-02`) | `3403b2d`, `a19cef7`, `e706d15`, `d8e10e6` | **`PARTIALLY ACCEPTED`** | Core live GraphQL (`httpRequestsAdaptiveGroups`, `18,192` B / `30` reqs, idempotency ×2, 8/8 failure cases) disahkan. **Baki:** pemetaan hostname pelanggan aktif ke tenant kekal **`NOT VERIFIED`** sehingga ada publication pelanggan sebenar bukan-demo. |
| **D2 Module 2** | Domain, SSL & Existing Subdomain Audit | `ac4861e` | **`ACCEPTED`** | Audit read-only lengkap; mengenal pasti 5 laman KV produksi hilang daripada DB, 2 orphan KV staging, drift reserved slug 3-hala, dan jurang Cloudflare for SaaS. |
| **D2 Module 2A** | Production Hostname Reconciliation Audit & `OD-04` Demo Reset / Backup Retention | `68f74d9`, `afba956`, `00d488e`, `8426e32`, `e99c105` | **`ACCEPTED`** | Semua 7 hostname demo dibersihkan (`404`); 100% akaun pengguna (`4` prod / `79` staging) terpelihara dengan diff UTC `email_verified_at` = `0`; backup kekal disahkan SHA-256 & restore PG17 terasing. |
| **D2 Module 2B** | Domain & Hosting Architecture Readiness Audit | `be388b2` | **`ACCEPTED`** | Menilai kesiapsiagaan Cloudflare for SaaS, skema custom domain, reserved slug, cache policy, dan lifecycle publication. |
| **D2 Module 2C** | Domain Foundation & Publication Integrity (`OD-05`) | `e5ddeab` | **`ACCEPTED`** | `shared/reserved-subdomains.json` (29 slug), `CUSTOM_DOMAINS_ENABLED=false`, pemisahan cache HTML/manifest/aset, Eloquent unpublish guard, dan reka bentuk skema `OD-05-04`. |
| **D2 Module 2D** | Staging Validation & Publication Lifecycle Evidence | `d52e6ad` | **`PARTIALLY ACCEPTED`** | Parity 29 slug & kitaran hidup PG17 terasing disahkan; menemui jurang CSS tidak berhash (`assets/site.css`) dan pintasan raw SQL `ON DELETE CASCADE` (ditangani dalam 2E). |
| **D2 Module 2E** | Asset Fingerprinting & Referential Integrity Remediation | `836cdf0` | **`ACCEPTED`** *(fingerprinting)* / **`DEFERRED`** *(migration `ON DELETE RESTRICT`)* | Penamaan `assets/site.<12-hex>.css` & polisi `immutable` terhad kepada aset berhash disahkan (`OD-06-04`); cadangan `ON DELETE RESTRICT` diuji dalam PG17 terasing tetapi ditangguhkan (`OD-06-05`). |
| **D2 Module 2F** | Dedicated Staging Worker Route & Live Edge Verification | `22fdded` | **`ACCEPTED`** | Laluan terasing `edge-staging.gosme.my/*` → `gosme-site-delivery-staging` hidup & disahkan (V1, manifest `304`, fingerprinted CSS `immutable`, legacy CSS bukan-immutable, update V2, rollback V1, isolasi prod). Lihat [`GOSME-D2-MODULE-2F-LIVE-EDGE-VERIFICATION.md`](GOSME-D2-MODULE-2F-LIVE-EDGE-VERIFICATION.md). |
| **D2 Module 2G** | HTML Weak ETag Compatibility & Live Edge Verification | `2f70a13` | **`ACCEPTED FOR MVP`** *(limitation)* | Emisi `W/"<sha>"` + RFC 9110 dilaksanakan & disahkan unit (`9/9 PASS`); ujian live membuktikan Cloudflare Edge masih menanggalkan header `ETag` keluar pada `text/html`. Lihat [`GOSME-D2-MODULE-2G-LIVE-EDGE-VERIFICATION.md`](GOSME-D2-MODULE-2G-LIVE-EDGE-VERIFICATION.md). |
| **D2 Module 2H** | Owner Acceptance, Residual Risk Closure & Consolidation | *(commit semasa)* | **`ACCEPTED`** | Keputusan rasmi `OD-06-01`..`OD-06-05` direkodkan; regresi akhir, smoke test staging, dan isolasi produksi disahkan; 6 item risiko baki (`R1`–`R6`) ditutup/didokumenkan. |

---

## 2. Nota Penerimaan Khas MVP (`OD-06-01`)

Mengikut keputusan pemilik **`OD-06-01`**, ketiadaan header `ETag` keluar pada respons **`text/html`** di Cloudflare Edge (`gosme.my` free zone dengan transformasi HTML aktif) adalah **diterima bagi MVP** dan **BUKAN** syarat penerimaan wajib. Tiada perubahan tetapan zon Cloudflare atau Configuration Rule diperlukan untuk MVP. Respons `manifest.json` dan CSS berhash tetap mengekalkan strong `ETag` serta pengesahan `304`.

---

## 3. Daftar Risiko & Item Baki Rasmi (`R1`–`R6`)

| ID | Risiko / Item Baki | Status | Impak & Kawalan Semasa |
|---|---|---|---|
| **`R1`** | **Cloudflare HTML ETag Stripping** | **`ACCEPTED FOR MVP`** | Cloudflare menanggalkan strong dan weak `ETag` keluar pada `text/html` ([2F](GOSME-D2-MODULE-2F-LIVE-EDGE-VERIFICATION.md), [2G](GOSME-D2-MODULE-2G-LIVE-EDGE-VERIFICATION.md)). Dikawal melalui `Cache-Control: public, max-age=0, must-revalidate` (`OD-06-02`). |
| **`R2`** | **Referential Integrity (`ON DELETE RESTRICT`)** | **`DEFERRED`** | Raw SQL `ON DELETE CASCADE` boleh memintas Eloquent unpublish guard. Cadangan migration `ON DELETE RESTRICT` belum diluluskan (`OD-06-05`); tiada fail migration dicipta atau dijalankan. |
| **`R3`** | **Cloudflare for SaaS / Custom Domains** | **`DEFERRED`** | Belum diprovisikan (`403`/`401` pada audit Module 2). Flag `CUSTOM_DOMAINS_ENABLED=false` wajib kekal OFF sehingga kuota & pelan diluluskan (`OD-05-01`). |
| **`R4`** | **Production Worker Deployment** | **`DEFERRED`** | `gosme-site-delivery-production` kekal pada versi 20 Dis 2026 (`etag: 81c3c6d4...f31`). Deployment produksi **TIDAK** dibenarkan di bawah Module 2H dan memerlukan kelulusan pelepasan berasingan. |
| **`R5`** | **Staging API DB Host (`OD-02-06`)** | **`NOT VERIFIED`** | Isu `vividworks-platform-staging-api` menunjuk ke pooler Supabase yang telah ditamatkan dijejaki sebagai tiket ops berasingan di luar skop kod D2. |
| **`R6`** | **Hosting Usage Runtime Controls** | **`DEFERRED`** | Kesemua kawalan runtime kekal OFF (`HOSTING_USAGE_SCHEDULER_ENABLED=false`, `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_SOURCE=none`). Pemetaan hostname pelanggan aktif ke tenant kekal **`NOT VERIFIED`** (`Module 1B`). |

---

## 4. Rujukan Laporan Regresi & Isolasi Module 2H

- [`GOSME-D2-MODULE-2H-OWNER-ACCEPTANCE-RECORD.md`](GOSME-D2-MODULE-2H-OWNER-ACCEPTANCE-RECORD.md)
- [`GOSME-D2-MODULE-2H-FINAL-REGRESSION-REPORT.md`](GOSME-D2-MODULE-2H-FINAL-REGRESSION-REPORT.md)
- [`GOSME-D2-MODULE-2H-PRODUCTION-ISOLATION-REPORT.md`](GOSME-D2-MODULE-2H-PRODUCTION-ISOLATION-REPORT.md)
