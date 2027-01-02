# GOSME — Template Rasa Express (`rasa-express` v1.0)
## Laporan Rasmi Phase 1 — Development & Visual QA

- **Tarikh:** 2 Januari 2027
- **Template Name:** Rasa Express
- **Template ID:** `rasa-express`
- **Kategori:** Makanan & Minuman (WhatsApp Food Ordering)
- **Versi:** 1.0
- **Branch Git:** `feat/gosme-template-rasa-express`
- **Starting HEAD SHA (`main`):** `3068cadc313eff3bcc5f8e2170d2fecffd61ff16` (`3068cad`)
- **Commit SHA Tempatan:** Direkodkan dalam jawapan akhir (ditambah selepas `git commit`)
- **Status:** **PHASE 1 SELESAI — BERHENTI & MENUNGGU SEMAKAN OWNER**

---

## 1. Implementation Summary

Template baharu **Rasa Express v1.0** telah dibangunkan sepenuhnya sebagai laman web menu digital & pesanan makanan terus melalui WhatsApp untuk SME Malaysia (kedai makan, gerai, home-based food, cloud kitchen, katering, kuih/pencuci mulut, takeaway & food truck).

- **Tiada backend baharu, tiada pangkalan data, tiada login, tiada sistem tempahan meja, tiada payment gateway wajib.**
- Semua aliran pesanan berlaku secara client-side dan dihantar terus melalui pautan `https://wa.me/{digits}?text={encoded}` apabila pelanggan menekan butang WhatsApp.
- **Sajian Signature**, **Rasa & Table**, **Urban Bistro**, dan **Rasa Artisan** tidak diubah.

## 2. Architecture Explanation

- Menggunakan seni bina sedia ada `@vividworks/sitespec-renderer` (`RENDERER_VERSION = "0.2.0"`, SiteSpec schema `1.1`).
- Pendaftaran renderer dilakukan secara terasing dalam `packages/sitespec-renderer/src/render/templates/catalogRegistry.ts` (`engine.ts`, `sajianSignature.ts`, `rasaTable.ts`, `urbanBistro.ts`, `rasaArtisan.ts` 100% tidak disentuh).
- **Namespace CSS & Token Terasing:** `re-*` dan `--re-*` (sifar kebocoran kelas `ss-*` atau `rt-*`).
- **Folder Media Khusus:** `public/templates/media/rasa-express/` (9 foto makanan fotorealistik baharu, 6.4 MB jumlah, tiada teks/watermark).
- **Enjin Pesanan Client-Side (Vanilla JS dalam HTML statik):**
  - Membaca konfigurasi daripada atribut `data-*` pada `#re-order-config` (`data-whatsapp`, `data-pickup`, `data-delivery`, `data-default-method`, `data-min-order`, `data-delivery-charge`).
  - Membaca nama & harga **terus daripada DOM kad** (`.re-card-title` & `.re-card-price`) supaya suntingan pelanggan dalam GrapesJS tidak merosakkan pengiraan troli atau mesej WhatsApp.

## 3. New Files

- `packages/sitespec-renderer/src/render/templates/rasaExpress.ts`
- `packages/sitespec-renderer/test/rasa-express.test.js`
- `public/templates/media/rasa-express/hero-nasi-lemak.jpg` (763K)
- `public/templates/media/rasa-express/menu-nasi-lemak.jpg` (777K)
- `public/templates/media/rasa-express/menu-nasi-kerabu.jpg` (807K)
- `public/templates/media/rasa-express/menu-mee-kari.jpg` (731K)
- `public/templates/media/rasa-express/menu-set-nasi-ayam.jpg` (722K)
- `public/templates/media/rasa-express/menu-teh-ais.jpg` (572K)
- `public/templates/media/rasa-express/menu-kuih-seri-muka.jpg` (687K)
- `public/templates/media/rasa-express/about-dish.jpg` (787K)
- `public/templates/media/rasa-express/promo-ayam-bakar.jpg` (661K)
- `docs/ai-factory/RASA-EXPRESS-PHASE-1-IMPLEMENTATION-QA-REPORT.md`

## 4. Modified Files

Minimum dan 100% *backward-compatible*:
- `packages/sitespec-renderer/src/types.ts` (+medan pilihan `category?`, `badge?`, `price?` pada `SiteSpecItem`; `pickup_enabled?`, `delivery_enabled?`, `minimum_order?`, `delivery_charge?`, `google_maps_url?` pada `ProjectContactProfile`)
- `packages/sitespec-renderer/src/render/templates/catalogRegistry.ts` (+2 baris pendaftaran `rasa-express`)
- `packages/sitespec-renderer/src/index.ts` (+8 baris eksport `rasaExpress.js`)

**Tiada perubahan** pada `main`, `shared/template-registry.json`, `src/` (homepage/Wizard), `laravel/`, pangkalan data, atau Coolify/hosting.

## 5. Branch Name & HEAD SHA

- **Branch:** `feat/gosme-template-rasa-express`
- **Starting HEAD SHA:** `3068cadc313eff3bcc5f8e2170d2fecffd61ff16` (`3068cad`)
- **Commit SHA (Phase 1 Tempatan):** Direkodkan dalam jawapan akhir selepas `git commit`

## 6. Desktop, Tablet & Mobile Screenshots

- [desktop-1440-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/desktop-1440-hero.png)
- [desktop-1440-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/desktop-1440-full.png)
- [desktop-1440-cart-drawer.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/desktop-1440-cart-drawer.png)
- [tablet-768-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/tablet-768-full.png)
- [mobile-390-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/mobile-390-hero.png)
- [mobile-390-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/mobile-390-full.png)
- [mobile-360-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/rasa_express_qa/mobile-360-hero.png)

## 7. Master Mockup Comparison

Semua 9 seksyen sepadan dengan Master Mockup v1.0:
1. Header (`RASA EXPRESS` + ikon mangkuk wap + nav 4 pautan + butang troli + CTA `Pesan di WhatsApp`).
2. Hero (`Hidangan Enak, Pesan Terus di WhatsApp` + pudar krim ke kanan pada foto Nasi Lemak Ayam Berempah + 2 CTA).
3. Trust Bar Deep Olive `#2B3E23` bertindih kemas di bawah hero (3 kelebihan dengan ikon SVG).
4. Menu Pilihan Kami (5 pil kategori + 6 kad 3-lajur desktop / 2-lajur tablet / 1-lajur mobile, lencana emas berkontras tinggi, pemilih kuantiti `− 1 +` & butang `Pesan WhatsApp`).
5. Cara Pesan Sangat Mudah (bar pasir lembut `#F2ECE2` dengan garisan berus terracotta & 3 langkah bernombor).
6. Tentang Kami (foto kari/rendang berasap + cerita + 3 penanda nilai).
7. Banner Promosi Deep Olive (`Rasa Asli, Dibuat Dengan Hati` + foto Ayam Bakar beradun).
8. Hubungi (3 lajur WhatsApp, Waktu Operasi, Lokasi — memaparkan placeholder jujur jika belum dikonfigurasi).
9. Footer Deep Olive + butang terapung WhatsApp + bar ringkasan troli lekat di bahagian bawah apabila troli mempunyai item.

## 8. UI UX Pro Max v2.15.0 Audit

- Carian sistem reka bentuk: `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "whatsapp food ordering menu restaurant takeaway malaysian" --design-system -p "Rasa Express"` (corak `Funnel 3-Step Conversion`, panduan tipografi editorial restoran).
- Carian UX sasaran sentuhan: `"whatsapp ordering cart mobile touch target" --domain ux` → semua butang utama & input `min-height: 40–44px`, `touch-action: manipulation`, ruang selesa antara kontrol kuantiti dan CTA, serta `prefers-reduced-motion: reduce`.
- Semua token warna utama dipin kepada Master Mockup v1.0 (`#2B3E23`, `#9A3B1E`, `#7C2D12`, `#FAF6F0`, `#F2ECE2`, `#E5DDD0`, `#22301D`, `#556151`).

## 9. Impeccable v4.13.22 Review (`detect --json`)

- **0 amaran kontras, aksesibiliti, overflow atau susun atur.**
- 3 amaran heuristik gaya dilaporkan dan dikekalkan secara sengaja kerana dipin oleh Master Mockup v1.0:
  1. `overused-font`: `Plus Jakarta Sans` (diminta oleh spesifikasi rasmi).
  2. `kicker-above-heading`: label `"Tentang Kami"` di atas `h2 "Rasa Express"` (terdapat dalam Master Mockup rasmi).
  3. `cream-palette`: `rgb(250, 246, 240)` `#FAF6F0` (diminta oleh spesifikasi rasmi).

## 10. Copywriting Audit

- 100% Bahasa Melayu semula jadi tanpa *Lorem Ipsum*.
- Tepat untuk peniaga makanan Malaysia: `Hidangan Enak, Pesan Terus di WhatsApp`, `Dimasak Segar Setiap Hari`, `Mudah Dipesan Tanpa Aplikasi`, `Cara Pesan Sangat Mudah`, `Rasa Asli, Dibuat Dengan Hati`.
- Tiada testimoni palsu, rating palsu, alamat palsu, atau nombor telefon demo yang di-hardcode.

## 11. SEO & Local SEO Audit

- Metadata tunggal tanpa duplikasi: `<title>`, `<meta name="description">`, `<meta name="robots">`, `<link rel="canonical">` bersyarat (`https://` sahaja), Open Graph (`ms_MY`), Twitter Card (`summary_large_image`).
- Hierarki heading tepat: satu `<h1>`, `<h2>` bagi seksyen, `<h3>` bagi nama hidangan.
- SEO Imej: **9/9 imej** mempunyai `alt` deskriptif, `width`, `height`; imej hero `fetchpriority="high"`; imej bawah lipatan `loading="lazy"`.
- Data berstruktur `schema.org/FoodEstablishment` JSON-LD dengan `servesCuisine: "Malaysian"` tanpa `aggregateRating`/`review`/`telephone`/`address`/`geo` palsu apabila profil kosong.
- Pembantu SEO dieksport: `RASA_EXPRESS_KEYWORD_MAP`, `buildRasaExpressRobotsTxt()`, `buildRasaExpressSitemapXml()`.

## 12. WhatsApp Ordering & Cart Calculation Test (Live Chrome)

Diuji pada `configured.html` (`+60123456789`, `pickup_enabled: true`, `delivery_enabled: true`, `delivery_charge: 5`, `minimum_order: 15`):
- **Penapis Kategori:** `Hidangan Utama`: `3` | `Set & Combo`: `1` | `Minuman`: `1` | `Pencuci Mulut`: `1` | `Semua`: `6`.
- **Pengiraan Troli:**
  - Tambah `Nasi Lemak Ayam Berempah × 2` (`RM12.90 × 2`) → Subtotal **`RM25.80`**.
  - Tambah `Teh Ais × 2` (`RM3.50 × 2`) → Subtotal **`RM32.80`**, lencana troli **`4`**.
  - Mod `Penghantaran` → Caj penghantaran **`RM5.00`**, Jumlah anggaran **`RM37.80`**.
  - Mod `Ambil Sendiri` → Medan alamat **disembunyikan**, Jumlah anggaran **`RM32.80`**, mesej WhatsApp menggugurkan baris alamat.
  - Buang `Nasi Lemak` → Subtotal **`RM7.00`**, amaran pesanan minimum dipaparkan: `"Pesanan minimum ialah RM15.00. Tambah RM8.00 lagi."`.
  - Kurangkan `Teh Ais` → Subtotal **`RM3.50`**.
- **Format Mesej `wa.me` Berkod URL:**
  ```
  https://wa.me/60123456789?text=...
  Assalamualaikum.

  Saya ingin membuat pesanan:

  1. Nasi Lemak Ayam Berempah
     Kuantiti: 2
     Harga: RM12.90

  2. Teh Ais
     Kuantiti: 2
     Harga: RM3.50

  Caj penghantaran: RM5.00
  Jumlah anggaran: RM37.80

  Nama: Aina Rahman
  Alamat penghantaran: No 12 Jalan Maju, Kajang
  Kaedah penerimaan: Penghantaran

  Terima kasih.
  ```
- **Profil tanpa nombor WhatsApp (`index.html`):** Tiada pautan `wa.me` palsu; memaparkan kotak pemberitahuan + pratonton mesej + butang `Salin Mesej Pesanan`.

## 13. GrapesJS Compatibility Test

- Setiap seksyen mempunyai atribut `data-section` yang berasingan dan setiap kad menu ialah `<article class="re-menu-card">` yang boleh diedit secara langsung.
- **Ujian langsung mutasi DOM dalam Chrome:** Nama kad ditukar kepada `"Nasi Kerabu Diraja"` dan harga kepada `"RM19.00"` → apabila ditambah ke troli, troli & mesej WhatsApp terus menggunakan nilai baharu (`grapesCartHasMutated: true`).
- Tag `<head>` disahkan sepadan dengan regex pemeliharaan metadata `GrapesDraftDocument::extractPreservedSeoHead` (`description`, `robots`, `og:title`, `twitter:card`, `canonical`, `application/ld+json`).

## 14. Responsive Chrome QA Results (4 Viewports)

| Viewport | `scrollWidth / innerWidth` | Overflow | Imej Patah | Fon Dimuat | Ralat Konsol |
|---|---:|---|---|---|---|
| Desktop `1440×900` | `1440 / 1440` | `false` | `[]` (9/9) | `Playfair Display 700`, `Plus Jakarta Sans 400/600/700/800` | `[]` |
| Tablet `768×1024` | `768 / 768` | `false` | `[]` (9/9) | Sama | `[]` |
| Mobile `390×844` | `390 / 390` | `false` | `[]` (9/9) | Sama + `mobileMenuToggleOpened: true` | `[]` |
| Mobile Kecil `360×800` | `360 / 360` | `false` | `[]` (9/9) | Sama | `[]` |

## 15. Regression Test Results (`packages/sitespec-renderer`)

Arahan: `export PATH="/home/haizamk/.local/node/bin:$PATH" && npm test`
- **Tests Passed:** **201**
- **Tests Failed:** **0**
- **Tests Skipped:** **0**
- **New Tests (`test/rasa-express.test.js`):** **3/3 LULUS**
- **Existing Failures:** **0**
- **Tempoh:** 11.89s
- Disahkan tiada regresi pada `sajian-signature`, `urban-bistro`, `rasa-artisan`, `autoworks-pro`, dan kesemua template lain.

## 16. Known Issues & Recommendations

1. **Mikro-polish mudah alih (`360–390px`) — DISELESAIKAN:** Tanda dekoratif `.re-accent-marks` disembunyikan pada `<768px` (`.re-accent-marks { display: none; }`) supaya tidak bersentuhan dengan baris atas tajuk hero pada skrin kecil. Disahkan semula melalui tangkapan skrin Chrome segar `mobile-390-hero.png` dan `mobile-360-hero.png`.
2. **Heuristik Impeccable:** 3 amaran gaya (`Plus Jakarta Sans`, label `Tentang Kami`, latar `#FAF6F0`) dikekalkan mengikut Master Mockup rasmi v1.0.
3. **Cadangan fasa seterusnya (selepas kelulusan Owner):** Daftarkan `rasa-express` dalam `shared/template-registry.json`, tambah pratonton thumbnail galeri, dan hubungkan medan pilihan konfigurasi (`pickup_enabled`, `delivery_enabled`, `minimum_order`, `delivery_charge`, `google_maps_url`) dalam borang tetapan GOSME Studio.

## 17. Owner Approval Gate — STOP

- Tiada merge ke `main` (`main` kekal pada `3068cad`).
- Tiada push ke remote.
- Tiada deployment produksi, tiada perubahan `shared/template-registry.json`, homepage, Wizard, `laravel/`, pangkalan data, atau Coolify.
- **BERHENTI** — menunggu semakan & kelulusan Owner.
