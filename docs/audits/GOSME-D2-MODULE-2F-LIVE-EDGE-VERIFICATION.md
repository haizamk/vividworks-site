# GOSME D2 — MODULE 2F: LIVE EDGE VERIFICATION

- **Tarikh & Masa (MYT):** 24 Disember 2026, ~23:36 MYT (`UTC+8`)
- **Branch / Baseline Commit:** `redesign/gosme-dashboard-d2` @ `836cdf0`
- **Target Live Hostname:** `https://edge-staging.gosme.my/` (Worker: `gosme-site-delivery-staging`, `etag: f7126942...786b`)
- **Fixtures (Bukan Data Pelanggan Sebenar):**
  - **V1:** `rel-2f-v1-20261224` · `output_sha256`: `5c8232638cfce1bcbd0a73e0600d8eed210b1753486559561e44607bc4a2cc3c` · CSS: `assets/site.6204791eea05.css` (`--vw-primary:#0f766e`)
  - **V2:** `rel-2f-v2-20261224` · `output_sha256`: `23cc23fcffdd80dc509c61076aad69fc6b32282bdce2ed3fb7f3a2c3932cfccb` · CSS: `assets/site.c9a31bdbf119.css` (`--vw-primary:#1d4ed8`)

---

## Ringkasan Keputusan Ujian Live Edge (D1–D7)

| Ujian | Endpoint / Keadaan | Status HTTP | `Cache-Control` | `ETag` (Edge Output) | Keputusan |
|---|---|---|---|---|---|
| **D1** | `GET /` (HTML V1) | **`200`** | `public, max-age=0, must-revalidate` | **DITANGGALKAN oleh Cloudflare edge** *(lihat nota di bawah)* | **PARTIAL** |
| **D2** | `GET /manifest.json` (V1) | **`200`** | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` (**ADA**) | **PASS** |
| **D3** | `GET /assets/site.6204791eea05.css` (V1) | **`200`** | `public, max-age=31536000, immutable` | `"5c823263...cc3c"` (**ADA**), `--vw-primary:#0f766e` | **PASS** |
| **D4** | `GET /assets/site.css` (legacy unhashed) | **`200`** | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` (**ADA**), NOT `immutable` | **PASS** |
| **D5a** | `GET /` + `If-None-Match: "<V1_SHA>"` | **`304`** | `public, max-age=0, must-revalidate` | *(body kosong; strong ETag tiada pada `text/html`)* | **PASS (`304`) / NOTE** |
| **D5b** | `GET /manifest.json` + `If-None-Match: "<V1_SHA>"` | **`304`** | `public, max-age=0, must-revalidate` | `"5c823263...cc3c"` (**ADA**, body kosong) | **PASS** |
| **D6a** | Update KV → V2, `GET /` + `If-None-Match: "<V1_SHA>"` | **`200`** | `public, max-age=0, must-revalidate` | `x-vividworks-output-sha256: 23cc23fc...cccb`, HTML link `../assets/site.c9a31bdbf119.css` | **PASS** |
| **D6b** | `GET /manifest.json` (V2) | **`200`** | `public, max-age=0, must-revalidate` | `"23cc23fc...cccb"` (**ADA**) | **PASS** |
| **D6c** | `GET /assets/site.c9a31bdbf119.css` (V2) | **`200`** | `public, max-age=31536000, immutable` | `"23cc23fc...cccb"` (**ADA**), `--vw-primary:#1d4ed8` | **PASS** |
| **D6d** | `GET /assets/site.6204791eea05.css` (V1 bawah V2) | **`404`** | `no-store` | `{"message":"Fail tidak dijumpai."}` | **PASS** |
| **D7a** | Rollback KV → V1, `GET /` + `If-None-Match: "<V2_SHA>"` | **`200`** | `public, max-age=0, must-revalidate` | `x-vividworks-output-sha256: 5c823263...cc3c`, HTML link `../assets/site.6204791eea05.css` | **PASS** |
| **D7b** | `GET /assets/site.6204791eea05.css` (V1) | **`200`** | `public, max-age=31536000, immutable` | `"5c823263...cc3c"` (**ADA**), `--vw-primary:#0f766e` | **PASS** |
| **D7c** | `GET /assets/site.c9a31bdbf119.css` (V2 bawah V1) | **`404`** | `no-store` | `{"message":"Fail tidak dijumpai."}` | **PASS** |

---

## Analisis Root Cause: Strong `ETag` Ditinggalkan Pada `text/html`

Semakan *read-only* tetapan zon Cloudflare `gosme.my` (`GET /zones/{zone}/settings`):
- `email_obfuscation`: **`"on"`**
- `automatic_https_rewrites`: **`"on"`**
- `server_side_exclude`: **`"on"`**
- `brotli`: **`"on"`**
- `minify`: `html/css/js = "off"` · `rocket_loader`: `"off"`

Kerana ciri transformasi HTML Cloudflare aktif pada zon `gosme.my`, Cloudflare menanggalkan strong `ETag` (`"<sha>"`) daripada respons keluar `text/html` (walaupun `manifest.json` dan `.css` mengekalkannya, dan Worker sendiri masih memulangkan `HTTP/2 304` apabila menerima `If-None-Match` yang sepadan!).

**Cadangan Penyelesaian (Memerlukan Kelulusan Berasingan — Tidak Diubah Di Sini):**
1. Tukar `ETag` bagi `text/html` kepada **weak ETag** (`W/"<output_sha256>"`) yang lazimnya dipelihara oleh proxy Cloudflare, **ATAU**
2. Tambah **Cloudflare Configuration Rule** bagi melangkau `email_obfuscation` / `automatic_https_rewrites` / `server_side_exclude` pada hostname laman pelanggan.

*(Nota: Tiada tetapan zon produksi `gosme.my` diubah dalam Module 2F.)*
