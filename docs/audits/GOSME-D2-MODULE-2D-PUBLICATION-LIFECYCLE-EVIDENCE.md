# GOSME D2 — MODULE 2D: PUBLICATION LIFECYCLE EVIDENCE

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch / Baseline Commit:** `redesign/gosme-dashboard-d2` @ `e5ddeab`
- **Jenis Bukti:** Dinyatakan secara eksplisit bagi setiap baris (*Isolated PG17 Clone*, *Automated Worker Test*, atau *Live Edge `BLOCKED`*).

---

## 1. Publication Lifecycle & Cascade Evidence (`Isolated PG17 Clone` — `d2-2d-pg`)

Transport KV Cloudflare dimock untuk merekodkan setiap panggilan `PUT` / `DELETE` tanpa menyentuh KV produksi.

| Langkah | Tindakan | Keadaan DB (`site_publications`) | Keadaan Retention DB | Panggilan KV Direkodkan | Jenis Bukti |
|---|---|---|---|---|---|
| 1 | First publish (`m2d-site`, V1 `rel1`) | `slug=demo-m2d-site`, `active_release_id=051f7343-ae4e-4c04-abc3-46e15a9cbb86` | `releases=2`, `project=YES` | `["PUT pub:gosme.my:demo-m2d-site"]` | Isolated PG17 Clone |
| 2 | Update & re-publish (V2 `rel2`) | `slug=demo-m2d-site`, `active_release_id=83169e40-ad5e-4296-8850-ca5437caa47a` | `releases=2`, `project=YES` | `["PUT pub:gosme.my:demo-m2d-site"]` | Isolated PG17 Clone |
| 3 | Rollback to V1 (`rollbackToRelease`) | `slug=demo-m2d-site`, `active_release_id=051f7343-ae4e-4c04-abc3-46e15a9cbb86` | `releases=2`, `project=YES` | `["PUT pub:gosme.my:demo-m2d-site"]` | Isolated PG17 Clone |
| 4 | Unpublish (`unpublish`) | `active_release_id=NULL` | **`releases=2`, `project=YES`** | `["DELETE pub:gosme.my:demo-m2d-site"]` | Isolated PG17 Clone |
| 5 | Slug change (`m2d-site` → `m2d-renamed`) | `slug=demo-m2d-renamed` | `releases=2`, `project=YES` | `["PUT pub:gosme.my:demo-m2d-renamed", "DELETE pub:gosme.my:demo-m2d-site"]` | Isolated PG17 Clone |
| 6 | Parent host change (`gosme.my` → `alt.gosme.my`) | `parent_host=alt.gosme.my`, `slug=demo-m2d-renamed` | `releases=2`, `project=YES` | `["PUT pub:alt.gosme.my:demo-m2d-renamed", "DELETE pub:gosme.my:demo-m2d-renamed"]` | Isolated PG17 Clone |
| 7 | **Raw SQL `DELETE FROM tenants`** (disposable) | `pub_remaining=0` | `rel_remaining=0` | **`[]` (hook dipintas!)** | Isolated PG17 Clone |

---

## 2. HTTP Cache Policy & ETag Evidence (`Automated Worker Test` vs `Live Edge`)

| Ujian | Status HTTP | `Cache-Control` | `ETag` / Body | Jenis Bukti |
|---|---|---|---|---|
| Publish awal HTML (`/`) | `200` | `public, max-age=0, must-revalidate` | `"<sha1>"` / `<h1>V1</h1>` | Automated Worker Test (`cache-policy.test.ts`) |
| `manifest.json` | `200` | `public, max-age=0, must-revalidate` | `"<sha1>"` / JSON | Automated Worker Test (`cache-policy.test.ts`) |
| Aset CSS (`assets/site.css`) | `200` | `public, max-age=31536000, immutable` | CSS body *(gap: path tidak berhash!)* | Automated Worker Test (`cache-policy.test.ts`) |
| Revalidation (`If-None-Match: "<sha1>"`) | `304` | `public, max-age=0, must-revalidate` | `"<sha1>"` / *(empty)* | Automated Worker Test (`cache-policy.test.ts`) |
| Content update V2 (old `If-None-Match`) | `200` | `public, max-age=0, must-revalidate` | `"<sha2>"` / `<h1>V2</h1>` | Automated Worker Test (`cache-policy.test.ts`) |
| Rollback V1 (V2 `If-None-Match`) | `200` | `public, max-age=0, must-revalidate` | `"<sha1>"` / `<h1>V1</h1>` | Automated Worker Test (`cache-policy.test.ts`) |
| Live Cloudflare Edge (`https://demo-*.gosme.my/`) | **BLOCKED** | — | — | Memerlukan deploy ke `gosme-site-delivery-production` (dilarang dalam Module 2D) |
