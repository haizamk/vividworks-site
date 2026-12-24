# GOSME D2 — MODULE 2G: LIVE EDGE VERIFICATION

- **Tarikh & Masa (MYT):** 24 Disember 2026, ~23:49 MYT (`UTC+8`)
- **Branch / Baseline Commit:** `redesign/gosme-dashboard-d2` @ `22fdded`
- **Target Hostname:** `https://edge-staging.gosme.my/`
- **Deployed Staging Worker:** `gosme-site-delivery-staging` · `etag: 834d615fbab902c30fae760471246ca583c6e99102f2a7` · `modified_on: 2026-12-24T15:47:44.943143Z`
- **Status Akhir:** **`MODULE 2G PARTIALLY COMPLETE — CLOUDFLARE ETAG LIMITATION REMAINS`**

---

## Keputusan Ujian Live `curl` Melalui Cloudflare Edge

| Ujian | Request | Status HTTP | `Cache-Control` | `ETag` Keluar (Edge) | `X-Vividworks-Output-Sha256` | Keputusan |
|---|---|---|---|---|---|---|
| **G1** | `GET /` (V1, pertama) | **`200`** | `public, max-age=0, must-revalidate` | **DITANGGALKAN oleh Cloudflare Edge** *(tidak dipaparkan walaupun weak `W/"..."`)* | `5c823263...cc3c` | **FAIL (ETag stripped)** |
| **G2** | `GET /` + `If-None-Match: W/"5c823263...cc3c"` | **`304`** | `public, max-age=0, must-revalidate` | *(ditanggalkan; body kosong)* | `5c823263...cc3c` | **PASS (`304`) / NOTE** |
| **G3** | `GET /` + `If-None-Match: "5c823263...cc3c"` | **`304`** | `public, max-age=0, must-revalidate` | *(ditanggalkan; body kosong)* | `5c823263...cc3c` | **PASS (`304`) / NOTE** |
| **G4** | `GET /` + `If-None-Match: invalid-etag` | **`200`** | `public, max-age=0, must-revalidate` | *(ditanggalkan)* | `5c823263...cc3c` | **PASS (`200`)** |
| **G5** | `GET /manifest.json` (V1) | **`200`** | `public, max-age=0, must-revalidate` | **`"5c823263...cc3c"`** (**KEKAL**) | `5c823263...cc3c` | **PASS** |
| **G6** | `GET /assets/site.6204791eea05.css` (V1) | **`200`** | `public, max-age=31536000, immutable` | **`"5c823263...cc3c"`** (**KEKAL**) | `5c823263...cc3c` | **PASS** |
| **G7** | Tukar KV → V2, `GET /` + `If-None-Match: W/"5c823263...cc3c"` | **`200`** | `public, max-age=0, must-revalidate` | *(ditanggalkan oleh Edge)* | **`23cc23fc...cccb`** | **PASS (`200`) / ETag stripped** |

*(KV staging `pub:gosme.my:edge-staging` telah dipulihkan semula kepada `rel-2f-v1-20261224` selepas ujian G7.)*

---

## Kesimpulan Teknikal

1. **Bukti Empirik Muktamad:** Penukaran `ETag` HTML daripada strong `"<sha>"` (Module 2F) kepada weak `W/"<sha>"` (Module 2G) **TIDAK** menghalang Cloudflare Edge daripada menanggalkan header `ETag` keluar pada respons `text/html` apabila ciri transformasi HTML zon `gosme.my` aktif (`email_obfuscation: "on"`, `automatic_https_rewrites: "on"`, `server_side_exclude: "on"`).
2. **Tiada Workaround Zon Dibuat:** Mengikut arahan skop, tiada tetapan zon `gosme.my` diubah.
3. **Polisi Cache Kekal Berfungsi Sepenuhnya:** `Cache-Control: public, max-age=0, must-revalidate` kekal dihantar pada `text/html` dan `manifest.json`, dan `public, max-age=31536000, immutable` kekal pada CSS berhash.
4. **Cadangan Pilihan Seterusnya (Memerlukan Kelulusan Pemilik Berasingan):**
   - Tambah **Cloudflare Configuration Rule** khusus untuk hostname laman pelanggan bagi melangkau `email_obfuscation` / `automatic_https_rewrites` / `server_side_exclude` tanpa menjejaskan `gosme.my` atau `app.gosme.my`.
   - **Atau** terima polisi `public, max-age=0, must-revalidate` tanpa browser `ETag` pada `text/html` (memandangkan fail HTML sangat kecil `~1–3 KB` dan `X-Vividworks-Output-Sha256` tetap tersedia untuk pengesahan).
