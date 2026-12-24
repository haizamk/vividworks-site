# GOSME D2 — MODULE 2E: STAGING EDGE READINESS PLAN

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `d52e6ad`
- **Status Live Cloudflare Edge Validation:** **`BLOCKED (Tiada Worker staging berasingan dengan route aktif)`**

---

## 1. Mengapa `demo-*.gosme.my` Tidak Boleh Digunakan Untuk Ujian Live Edge Module 2E

- Cloudflare **menolak** route pattern wildcard berprefix seperti `demo-*.gosme.my/*` (**error `10022`**).
- Akibatnya, kedua-dua hostname `*.gosme.my` produksi dan `demo-*.gosme.my` staging kini berkongsi **satu** script Worker (`gosme-site-delivery-production`).
- Deploy perubahan Worker Module 2C/2E ke `gosme-site-delivery-production` merupakan **production deployment** dan dilarang dalam skop Module 2E.

---

## 2. Pilihan Worker Staging yang Benar-Benar Berasingan

| Pilihan | Pendekatan | Kelebihan | Kekurangan / Kos | Cadangan |
|---|---|---|---|---|
| **A — Route Hostname Tetap Tunggal (`edge-staging.gosme.my/*`)** | Deploy `gosme-site-delivery-staging` ke route khusus **`edge-staging.gosme.my/*`** (1 hostname tunggal dalam zon `gosme.my`, dilindungi Universal SSL sedia ada `*.gosme.my`). | **Kos $0**, tiada error `10022`, **sifar kesan** kepada `gosme-site-delivery-production`, menyokong ujian penuh `Cache-Control`, `ETag`, `304`, dan fingerprinted CSS. | Hanya 1 hostname ujian pada satu masa (mencukupi untuk ujian cache/ETag!). | **DISYORKAN** |
| **B — Sub-zon / Domain Ujian Berasingan** | Daftar zon ujian (cth. `gosme-staging.my`) dengan `*.gosme-staging.my/*` → `gosme-site-delivery-staging`. | Menyokong multi-slug staging penuh tanpa prefix `demo-`. | Memerlukan pembelian domain baharu & pengurusan zon tambahan. | Pilihan fasa skala besar |
| **C — `*.workers.dev` Preview URL** | Aktifkan `workers_dev: true` khusus pada `env.staging` (`gosme-site-delivery-staging.<acct>.workers.dev`). | Cepat & percuma. | Tidak menguji laluan route zon `gosme.my` / Cloudflare Proxy yang sebenar. | Ujian smoke tambahan sahaja |

> **Pematuhan `OD-02-05`:** Tiada satu pun pilihan di atas memintas Cloudflare untuk Custom Domains atau mengubah route produksi.

---

## 3. Pelan Ujian Live Cloudflare Edge (Selepas Kelulusan Pilihan A)

1. Tambah rekod DNS `edge-staging.gosme.my` (`A 192.0.2.1`, Proxied) dan route `edge-staging.gosme.my/*` → `gosme-site-delivery-staging` (kekalkan `*.gosme.my/*` → `gosme-site-delivery-production` tidak disentuh).
2. Muat naik release ujian V1 & V2 (mengandungi `assets/site.<h1-12>.css` dan `assets/site.<h2-12>.css`) ke bucket `vividworks-site-releases-staging` dan tulis pointer KV `SLUG_INDEX_STAGING`.
3. Sahkan dengan `curl -sSI`:
   - `GET /` (V1) → `200`, `Cache-Control: public, max-age=0, must-revalidate`, `ETag: "<sha1>"`.
   - `GET /` dengan `If-None-Match: "<sha1>"` → **`304 Not Modified`**.
   - `GET /manifest.json` → `200`, `Cache-Control: public, max-age=0, must-revalidate`, `ETag: "<sha1>"`.
   - `GET /assets/site.<h1-12>.css` → `200`, `Cache-Control: public, max-age=31536000, immutable`.
   - Tukar KV ke V2 → `GET /` dengan `If-None-Match: "<sha1>"` → `200`, `ETag: "<sha2>"`, HTML merujuk `assets/site.<h2-12>.css`, `assets/site.<h1-12>.css` → `404`.
   - Rollback KV ke V1 → `GET /` dengan `If-None-Match: "<sha2>"` → `200`, `ETag: "<sha1>"`, HTML merujuk `assets/site.<h1-12>.css`.
4. Bersihkan route, rekod DNS, objek R2 staging, dan entri KV staging selepas bukti direkodkan.

---

## 4. Had Operasi Semasa

- Tiada route, DNS, KV, R2, atau Worker diubah atau dideploy dalam Module 2E.
- Semua 5 flags kekal OFF: `CUSTOM_DOMAINS_ENABLED=false`, `HOSTING_USAGE_SCHEDULER_ENABLED=false`, `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_ENABLED=false`, `HOSTING_USAGE_BANDWIDTH_SOURCE=none`.
