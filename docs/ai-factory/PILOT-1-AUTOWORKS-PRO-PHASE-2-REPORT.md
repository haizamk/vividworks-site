# GOSME AI FACTORY V2.0 — PILOT-1: AUTOWORKS PRO v1.0
## Phase 2 Report: Copywriting, SEO Foundation & Final Quality Remediation

**Tarikh:** 2027-01-01  
**Template ID:** `autoworks-pro` (v1.0)  
**Status:** `PHASE 2 COMPLETE & VERIFIED — STOP GATE (MENUNGGU SEMAKAN GURU & KELULUSAN OWNER)`  
**Deployment:** Lokal sahaja. **Tiada** `git commit`, `merge`, `push`, atau deployment produksi.  
**Master Mockup v1.0:** Kekal dikunci (semua 8 seksyen dan identiti visual terpelihara).

---

## 1. Copywriting Implementation Report

Copywriting pemasaran Bahasa Melayu yang profesional, jelas dan berorientasikan penukaran telah dilengkapkan merentasi kesemua **8 seksyen** dalam [autoworksPro.ts](file:///home/haizamk/vividworks-site/packages/sitespec-renderer/src/render/templates/autoworksPro.ts), sambil mematuhi dasar **Zero-Fabrication** (tiada testimoni, rating, sijil, tahun pengalaman atau lokasi rekaan).

| Seksyen | Kandungan Dilaksanakan | Boleh Disunting (SiteSpec / GrapesJS) |
|---|---|---|
| **A. Hero (`#hero`)** | Headline: *"Penjagaan Kereta, Dengan Ketelitian Yang Anda Percayai."* · Subheadline manfaat: *"Pemeriksaan teliti, penerangan jelas dan sebut harga telus sebelum kerja bermula — memastikan kereta anda selamat, selesa dan sentiasa dalam keadaan terbaik."* · Primary CTA: *"Tempah via WhatsApp"* · Secondary CTA: *"Lihat Senarai Servis"* | `hero.heading`, `hero.description`, `hero.cta`, `hero.secondary_cta`, `hero.image_ref`, `hero.image_alt` |
| **B. Servis (`#servis`)** | 4 kad dengan nama, masalah pelanggan, manfaat & CTA: **Servis Berkala**, **Diagnostik & Enjin**, **Brek & Suspensi**, **Aircond & Elektrikal** | `services.heading`, `services.description`, `items[].heading`, `description`, `image_ref`, `alt`, `cta_label`, `cta_href` |
| **C. Proses (`#proses`)** | 3 langkah jelas: *(1) Hubungi & tempah pemeriksaan*, *(2) Terima pemeriksaan & sebut harga*, *(3) Pembaikan & semakan akhir* | `proses.heading`, `items[0..2]` |
| **D. Tentang (`#tentang`)** | Pengenalan bengkel, pendekatan telus tanpa caj tersembunyi, dan 3 sorotan ikon sebaris: *Pemeriksaan teliti*, *Penerangan sebelum pembaikan*, *Semakan sebelum serahan* | `about.heading`, `about.description`, `about.image_ref`, `image_alt`, `items[0..2]` |
| **E. Galeri (`#galeri`)** | Tajuk *"Kerja Bengkel, Dari Dekat"*, penerangan ringkas suasana & proses kerja, serta 4 foto `4:3` dengan `alt` deskriptif | `gallery.heading`, `gallery.description`, `items[0..3].alt/image_ref` |
| **F. FAQ (`#faq`)** | **7 soalan lazim** relevan pelanggan bengkel Malaysia (temujanji, sebut harga awal, tempoh pemeriksaan, lampu *check engine*, jenis servis, pilihan alat ganti/bajet, cara tempahan) | `faq.heading`, `faq.description`, `items[].heading/description` |
| **G. Hubungi (`#hubungi`)** | Ayat penutup menggalakkan tempahan, kad peta vektor (Google Maps bila alamat sebenar diisi), lokasi, waktu operasi, telefon, CTA *WhatsApp Bengkel* & *Panggil Sekarang* | `contact.heading`, `contact.description`, `contact.cta`, profil projek |
| **H. Footer (`awp-footer`)** | Nama perniagaan, pautan navigasi, ringkasan telefon/lokasi sebenar (disembunyikan jika kosong), dan **hak cipta dinamik** (`new Date().getFullYear()`) | Automatik daripada `ctx.project` & tahun semasa |

---

## 2. SEO Foundation Report

| Komponen SEO | Status | Butiran Pelaksanaan |
|---|---|---|
| **Metadata Dinamik** | **SIAP** | `<title>`, `<meta name="description">` (`<= 160` aksara), `<meta name="robots">`, `<link rel="canonical">` (bersyarat HTTPS sah), Open Graph (`og:title`, `og:description`, `og:type`, `og:locale`, `og:site_name`, `og:url`, `og:image`), Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`). |
| **Hierarki Heading** | **PASS** | `1× H1` (Hero), `6× H2` (Seksyen), `10× H3` (4 Servis + 3 Langkah + 3 Pilar Tentang) — tersusun tanpa heading dekoratif. |
| **Image SEO** | **PASS** | `10/10` imej mempunyai `alt` bermakna Bahasa Melayu, atribut `width` & `height` sepadan nisbah aspek (elak CLS), `fetchpriority="high"` pada hero (tiada lazy), `loading="lazy"` pada semua imej bawah lipatan. |
| **Structured Data** | **PASS** | JSON-LD `schema.org/AutoRepair` lengkap, hanya memasukkan medan sebenar daripada profil perniagaan. |
| **Technical SEO Helpers** | **SIAP (Pure)** | `buildAutoWorksProRobotsTxt(publicBaseUrl)` dan `buildAutoWorksProSitemapXml(spec, publicBaseUrl, lastModIso)` dieksport dari `sitespec-renderer`. Hanya memasukkan URL `https://` sebenar & mengecualikan halaman `noindex`. |
| **Audit Konfigurasi Global Laravel (Read-Only)** | **AUDIT SAHAJA** | Tiada perubahan dibuat pada `laravel/`. Dikenal pasti 2 fail perlu dikemas kini pada Phase 3 (lihat Bahagian 12 & 13): `GrapesDraftDocument.php` dan `SiteReleaseFileResponse.php`. |

---

## 3. Keyword Mapping (`AUTOWORKS_PRO_KEYWORD_MAP`)

| Kategori | Kata Kunci | Penempatan Semula Jadi (Tiada *Keyword Stuffing*) |
|---|---|---|
| **Primary** | `bengkel kereta`, `servis kereta`, `pembaikan kereta` | `<title>`, H1/subheadline hero, penerangan servis, Tentang & `AutoRepair` description |
| **Secondary** | `servis berkala kereta`, `pemeriksaan enjin`, `servis brek kereta`, `pembaikan aircond kereta`, `diagnostik kereta` | 4 kad Servis (`#servis`), `alt` imej & FAQ |
| **Local (Placeholder Sah)** | `bengkel kereta [lokasi]`, `servis kereta [lokasi]`, `bengkel kereta berhampiran` | Menggunakan `ctx.project.business_address` sebenar apabila diisi; **tiada lokasi palsu dimasukkan** |

---

## 4. Metadata Verification (Pencegahan Duplikasi)

Disahkan oleh ujian unit (`test/autoworks-pro.test.js`):
- `<meta name="description">`: **1** (tiada duplikasi)
- `<meta name="robots">`: **1** (`index, follow` lalai; boleh ditukar ke `noindex`)
- `<link rel="canonical">`: **1** apabila URL `https://` sah diberikan; **0** jika kosong (tidak menghasilkan URL palsu)
- `<meta property="og:title">`, `og:description`, `og:url` (bersyarat), `og:image` (bersyarat): **1** setiap satu
- `<meta name="twitter:card">`, `twitter:title`, `twitter:description`, `twitter:image` (bersyarat): **1** setiap satu
- `<title>`, `description`, `canonical_url`, `og_*`, dan `robots` semuanya boleh ditindih melalui `spec.seo` / `page.seo`.

---

## 5. Structured Data Validation (`schema.org/AutoRepair`)

| Medan | Profil Lengkap | Profil Kosong (Zero-Fabrication) |
|---|---|---|
| `@context`, `@type` | `"https://schema.org"`, `"AutoRepair"` | `"https://schema.org"`, `"AutoRepair"` |
| `name`, `description`, `inLanguage` | Data sebenar / copy default | Data sebenar / copy default |
| `url` | Disertakan (HTTPS sah) | **Ditinggalkan (`undefined`)** |
| `telephone` | Disertakan | **Ditinggalkan (`undefined`)** |
| `email` | Disertakan | **Ditinggalkan (`undefined`)** |
| `address` (`PostalAddress`) | Disertakan (`addressCountry: "MY"`) | **Ditinggalkan (`undefined`)** |
| `geo` (`GeoCoordinates`) | Disertakan bila `geo_lat` & `geo_lng` nombor sah | **Ditinggalkan (`undefined`)** |
| `openingHours` | Disertakan | **Ditinggalkan (`undefined`)** |
| `priceRange` | Disertakan | **Ditinggalkan (`undefined`)** |
| `image` | Disertakan | Disertakan hanya jika imej wujud |
| `aggregateRating` / `review` | **Tiada (tidak direka)** | **Tiada (tidak direka)** |

JSON diserialisasi dengan escaping `</script>` (`<` → `\u003c`) dan disahkan boleh di-parse oleh `JSON.parse()`.

---

## 6. Accessibility Remediation Report (WCAG AA)

| Elemen | Sebelum (Phase 1) | Selepas (Phase 2) | Nisbah Kontras | Status |
|---|---|---|---|---|
| Identiti Jenama / Dekoratif (accent bars, ikon infobar, ikon Tentang, ikon Hubungi, logo, outline fokus) | `#EA580C` | **`#EA580C` (dikekalkan)** | Dekoratif / UI | **KEKAL** |
| Latar Butang CTA (`.awp-btn-primary`) & Lencana Nombor Langkah (`.awp-step-num`) | `#EA580C` + `#FFFFFF` (`3.56:1`) | **`#C2410C` + `#FFFFFF`** | **`5.18 : 1`** | **PASS AA** |
| Keadaan `:hover` Butang CTA | `#C2410C` | **`#9A3412` + `#FFFFFF`** | **`7.16 : 1`** | **PASS AAA** |
| Keadaan `:active` Butang CTA | — | **`#7C2D12` + `#FFFFFF`** | **`8.95 : 1`** | **PASS AAA** |
| Keadaan `:focus-visible` | `#EA580C` | **`#0F172A`** pada `.awp-btn-primary`, **`#FB923C`** pada band gelap (`topbar`/`proses`/`footer`), **`#EA580C`** pada pautan cerah | Jelas | **PASS** |
| Teks Pautan Oren pada Latar Cerah | `#C2410C` | **`#C2410C`** | **`5.18 : 1`** | **PASS AA** |

---

## 7. GrapesJS & GOSME Studio Compatibility Report

### Keserasian SiteSpec → Renderer → GrapesJS
Kesemua 12 kategori kandungan kini boleh disunting melalui `SiteSpec` (dan bebas disunting terus sebagai HTML semantik dalam GrapesJS): headline hero, subheadline hero, teks & URL CTA utama/kedua, nama/penerangan/CTA/`alt` 4 servis, 3 langkah proses, penerangan & 3 pilar Tentang, tajuk/penerangan/`alt` galeri, semua 7 FAQ, teks/CTA Hubungi, dan semua metadata SEO (`title`, `description`, `canonical_url`, `og_*`, `robots`).

### Penemuan Audit Read-Only `laravel/app/Support/GrapesEditor/GrapesDraftDocument.php`
*(Tidak diubah dalam Phase 2 selaras larangan menyentuh backend Laravel)*
1. **Baris 12–25 (`GOOGLE_FONT_FAMILIES`):** Belum menyenaraikan `Outfit` dan `Work Sans` — perlu ditambah pada Phase 3 supaya fon Google kekal dimuatkan selepas pengguna menyimpan draf GrapesJS.
2. **Baris 33–45 (`entryHtml()`):** Membina `<head>` baharu secara tetap (`<title>GOSME Grapes draft</title>`) yang **akan menggugurkan** `<meta name="description">`, `<link rel="canonical">`, `og:*`, `twitter:*`, dan `<script type="application/ld+json">` daripada draf yang diterbitkan. Perlu dibaiki pada Phase 3 untuk mengekalkan metadata SEO & JSON-LD asal.

---

## 8. Final Unit Test Results

Arahan: `cd /home/haizamk/vividworks-site/packages/sitespec-renderer && npm test`  
- **`npm run build` (`tsc -p tsconfig.json`):** **PASS** (exit 0)  
- **`node --test test/**/*.test.js`:** **`197 / 197 PASS` (`0 fail`, `0 skipped`, `31.7s`)**
- 5 ujian khusus `test/autoworks-pro.test.js`:
  1. 8 seksyen + 7 FAQ Malaysia + copyright dinamik + SEO metadata + `AutoRepair` JSON-LD lengkap + imej SEO (`width`/`height`/`alt`/`fetchpriority`/`loading="lazy"`) — **PASS**
  2. Zero-fabrication pada profil kosong (tiada telefon/alamat/geo/canonical/`wa.me/`/`priceRange`/`rating` palsu) — **PASS**
  3. Editabiliti penuh `SiteSpec` (copy, CTA, `alt`, proses, pilar, FAQ, Hubungi, SEO override) — **PASS**
  4. Pembantu `buildAutoWorksProRobotsTxt()`, `buildAutoWorksProSitemapXml()` (kecuali `noindex` & tolak `http://`) & `AUTOWORKS_PRO_KEYWORD_MAP` — **PASS**
  5. CSS mengekalkan `#EA580C`, menggunakan `#C2410C`/`#9A3412`/`#7C2D12` pada CTA & lencana langkah, `:focus-visible`, `Outfit`, `Work Sans`, `prefers-reduced-motion` — **PASS**
- **Regresi ke atas 70 templat sedia ada:** **0**

---

## 9. Impeccable v4.13.22 Audit Results

Arahan: `impeccable detect --json autoworks_pro_qa/preview/index.html`  
- **Output:** **`[]` (0 anti-patterns found!)** *(turun daripada 8 amaran awal → 1 amaran → **0 amaran**)*

| # | Dimensi | Skor | Justifikasi |
|---|---|---|---|
| 1 | Accessibility | **4 / 4** | Semua teks putih CTA `#C2410C` (**`5.18:1`**), hover **`7.16:1`**, active **`8.95:1`**, focus-visible lengkap, `10/10 alt`, `<details>` keyboard-friendly. |
| 2 | Performance | **4 / 4** | `fetchpriority="high"` hero, `loading="lazy"` bawah lipatan, dimensi `width`/`height` eksplisit, CSS `20.5 KB`, sifar JS luaran. |
| 3 | Theming | **4 / 4** | Token CSS custom properties penuh (`--awp-*`), `#EA580C` jenama kekal utuh. |
| 4 | Responsive Design | **4 / 4** | Chrome QA lulus `1440px`, `768px`, `390px`, `360px` (`0` overflow, `10/10` imej, bar lekat `48px`). |
| 5 | Implementation Integrity | **4 / 4** | `197/197` ujian lulus, sifar data palsu, sifar anti-pattern Impeccable, `0` ralat konsol. |
| **Jumlah** | | **20 / 20** | **CLEAN PASS — 0 Anti-Patterns** |

---

## 10. Chrome Responsive QA Screenshots (Phase 2 Fresh Captures)

Dirakam secara langsung melalui **Google Chrome Windows (`--headless=new`, CDP)** selepas semua perubahan Phase 2:

| Viewport | `scrollWidth / innerWidth` | Overflow | Imej | Keputusan Interaktif & Font | Fail PNG |
|---|---|---|---|---|---|
| **Desktop `1440×900`** | `1440 / 1440` | `false` | **10 / 10 (`broken: []`)** | `Outfit 700/800` + `Work Sans 400–700`, 4-kolum Servis (`283px`) & Galeri (`284.5px`), FAQ toggle **`PASS`** | [desktop-1440-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/desktop-1440-hero.png), [desktop-1440-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/desktop-1440-full.png) |
| **Tablet `768×1024`** | `768 / 768` | `false` | **10 / 10 (`broken: []`)** | 2-kolum Servis (`350px`) & Galeri (`351px`), menu hamburger aktif | [tablet-768-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/tablet-768-full.png) |
| **Mobile `390×844`** (`2×`) | `390 / 390` | `false` | **10 / 10 (`broken: []`)** | Bar lekat penuh lebar (`48px`), menu mobile toggle **`PASS`** | [mobile-390-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/mobile-390-hero.png), [mobile-390-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/mobile-390-full.png) |
| **Small Mobile `360×800`** (`2×`) | `360 / 360` | `false` | **10 / 10 (`broken: []`)** | Topbar berpusat kemas (`11px`), bar lekat penuh lebar (`48px`) | [mobile-360-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/phase2/mobile-360-hero.png) |

- **Ralat Konsol Chrome:** **`CONSOLE_ERRORS []` (`0`)**
- Semua 6 imej telah disemak visual melalui `read_file`: susun atur Master Mockup v1.0 terpelihara, 7 FAQ kelihatan kemas, dan butang `#C2410C` sepadan harmoni dengan aksen `#EA580C`.

---

## 11. File Change Inventory

### Fail Diubah / Ditambah (Phase 2)
- `packages/sitespec-renderer/src/types.ts` — medan pilihan backward-compatible (`SiteSpecSeo`, `alt`, `cta_label`, `cta_href`, `image_alt`, `secondary_cta`, `public_url`, `price_range`, `geo_lat`, `geo_lng`)
- `packages/sitespec-renderer/src/render/templates/autoworksPro.ts` — copywriting 8 seksyen + 7 FAQ, SEO Foundation, `AutoRepair` JSON-LD lengkap, pembantu `robots.txt`/`sitemap.xml`, pembaikan kontras WCAG AA `#C2410C`, dimensi imej eksplisit, copyright dinamik
- `packages/sitespec-renderer/src/index.ts` — export `AUTOWORKS_PRO_KEYWORD_MAP`, `buildAutoWorksProRobotsTxt`, `buildAutoWorksProSitemapXml`, `SiteSpecSeo`
- `packages/sitespec-renderer/test/autoworks-pro.test.js` — 5 ujian unit komprehensif Phase 2
- `docs/ai-factory/PILOT-1-AUTOWORKS-PRO-PHASE-2-REPORT.md` — laporan ini

### Fail Dilindungi (0 Perubahan Disahkan)
- `laravel/` (backend, controller, GrapesJS PHP, migrasi, API): **0 perubahan**
- `shared/template-registry.json`: **0 perubahan**
- `packages/sitespec-renderer/src/render/engine.ts`: **0 perubahan**
- 70 templat sedia ada (50 aktif + 20 legasi): **0 perubahan**
- Git commit / merge / push / deployment hosting atau produksi: **TIDAK DIJALANKAN**

---

## 12. Remaining Issues (Jujur & Berbukti)

1. **`GrapesDraftDocument.php` (baris 12–45):** Menyaring keluar `<head>` SEO/JSON-LD asal dan belum menyertakan fon `Outfit` & `Work Sans`. Memerlukan kelulusan Owner pada Phase 3 (perubahan backend Laravel).
2. **`SiteReleaseFileResponse.php` (`mapPublicPath` & `contentTypeFor`):** Belum mempunyai pemetaan/MIME khusus untuk `robots.txt` (`text/plain; charset=UTF-8`) dan `sitemap.xml` (`application/xml; charset=UTF-8`). Tanpa kemas kini ini, laluan `robots.txt`/`sitemap.xml` pada laman diterbitkan akan dipetakan ke `pages/robots.txt.html` → `404`.
3. **Pendaftaran `shared/template-registry.json` & Pratonton Katalog:** `autoworks-pro` sengaja belum didaftarkan sehingga Owner meluluskan Phase 3.

---

## 13. Template Registry & GOSME Studio Integration Plan (Phase 3 Blueprint)

*Pelan sahaja — BELUM dilaksanakan.*

1. **`shared/template-registry.json` (Kategori: `automotif` / `Bengkel Automotif`):**
   - Tambah entri `"id": "autoworks-pro"`, `"version": "1.0"`, `"status": "active"`, `"activityCategoryId": "automotif"`, `"businessCategorySlug": "automotive_workshop"`, `"previewFormat": "png"`, `"defaultPrimaryColor": "#EA580C"`, `"defaultFontToken": "sans-modern"`, `"rendererKey": "autoworks-pro"`.
2. **Penyelarasan Dwi-Registry:**
   - Jalankan `npm run templates:sync` untuk mengemas kini secara atomik:
     - `packages/sitespec-renderer/src/catalogue.ts`
     - `packages/sitespec-renderer/src/templates/config.ts`
     - `laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php`
     - `src/data/templates.ts`
3. **Aset Pratonton Katalog:**
   - Jana & simpan `public/templates/autoworks-pro-desktop.png` dan `public/templates/autoworks-pro-mobile.png` daripada tangkapan Phase 2.
4. **Sambungan GOSME Studio & Koleksi Media:**
   - Peta 7 imej lalai (`public/templates/media/autoworks-pro/*.jpg`) ke slot media `SiteSpec` supaya pelanggan boleh menukar gambar terus melalui `/studio/media`.
   - Dedahkan borang suntingan SEO (`title`, `description`, `canonical_url`, `og_image`, `robots`) dan medan profil (`price_range`, `geo_lat`, `geo_lng`, `public_url`).
5. **Kemas Kini Rendering Pipeline & Technical SEO (Dengan Kelulusan Backend):**
   - Tambah `Outfit` & `Work Sans` serta pengekalan tag SEO/JSON-LD dalam `GrapesDraftDocument.php`.
   - Jana `robots.txt` & `sitemap.xml` semasa `SiteReleasePublisher::publish()` menggunakan `buildAutoWorksProRobotsTxt()` & `buildAutoWorksProSitemapXml()`, serta tambah MIME `.txt`/`.xml` dalam `SiteReleaseFileResponse.php`.
   - Jalankan `npm test`, ujian Laravel PHP, semakan `manifest.json` dan staging smoke test sebelum kelulusan deployment produksi.

---

**STOP GATE:** Phase 2 telah selesai dan disahkan sepenuhnya. Tiada merge, push atau deployment dilakukan. Menunggu semakan Guru dan kelulusan rasmi Owner sebelum memulakan Phase 3 (Integrasi GOSME Studio & Registry).
