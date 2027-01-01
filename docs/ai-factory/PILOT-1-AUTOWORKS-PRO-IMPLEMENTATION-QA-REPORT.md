# GOSME PILOT-1: AUTOWORKS PRO v1.0 — Implementation & QA Report

**Tarikh:** 2027-01-01  
**Status:** `IMPLEMENTED & FULL LIVE CHROME MULTI-VIEWPORT QA PASSED — AWAITING GURU & OWNER REVIEW`  
**Skop Kelulusan:** Pembangunan Pilot-1 sahaja (tiada perubahan backend/DB/API/templat lain, tiada merge/push/deployment produksi).

---

## 1. Implementation Report

Renderer khusus **AutoWorks Pro v1.0** (`autoworks-pro`) telah dibangunkan menggunakan seni bina rasmi `@vividworks/sitespec-renderer` dengan mematuhi **Master Mockup AutoWorks Pro v1.0** yang diluluskan Owner serta panduan **UI UX Pro Max v2.15.0** dan **Impeccable v4.13.22**.

### Ciri Utama Dilaksanakan
- **Palet Warna Rasmi (CSS Custom Properties):**
  - Safety Orange **`#EA580C`** (`--awp-orange`, hover/text-link `#C2410C`, dark-surface accent `#FB923C`)
  - Deep Slate **`#1E293B`** (`--awp-slate`, ink/darker `#0F172A`)
  - Surface **`#F8FAFC`**, **`#FFFFFF`**, **`#EEF2F6`**, border **`#E2E8F0`**
- **Tipografi Rasmi:** **`Outfit`** (`500–800` untuk tajuk) + **`Work Sans`** (`400–700` untuk badan & UI) + `tabular-nums` pada nombor telefon/masa.
- **Keseluruhan 8 Seksyen Master Mockup:**
  1. Top Utility Strip (`#1E293B`) + Sticky Header (`#FFFFFF`) + Split Hero (`#hero`) + Kad Info Pantas 3-Kolum (`Lokasi Bengkel`, `Waktu Operasi`, `Hubungi Terus`)
  2. Servis Untuk Setiap Perjalanan (`#servis`) — 4 kad bergambar `4:3` (`Servis Berkala`, `Diagnostik & Enjin`, `Brek & Suspensi`, `Aircond & Elektrikal`) + pautan WhatsApp pra-isi mengikut servis
  3. Proses 3 Langkah Gelap (`#proses`, `#1E293B`) — lencana bernombor `1/2/3` `#EA580C` + anak panah penyambung desktop
  4. Bengkel Yang Mengutamakan Ketelitian (`#tentang`) — foto diagnostik + 3 sorotan ikon sebaris (`Pemeriksaan teliti`, `Penerangan sebelum pembaikan`, `Semakan sebelum serahan`)
  5. Kerja Bengkel, Dari Dekat (`#galeri`) — jalur 4 foto bengkel `4:3`
  6. Soalan Lazim / FAQ (`#faq`) — 3 akordion native `<details>` tanpa JS luaran
  7. Hubungi & Kunjungi Kami (`#hubungi`) — kad peta vektor interaktif (Google Maps apabila alamat sebenar diisi), maklumat hubungan & 2 butang CTA bertingkat (`WhatsApp Bengkel` + `Panggil Sekarang`)
  8. Footer Deep Slate (`#1E293B`) + Bar Tindakan Melekat Mobile `< 768px` (`Panggil` + `WhatsApp Bengkel`, tinggi `48px` dengan padding selamat bawah footer)
- **Pembetulan Typo Master Mockup:** `"Cara Temaph"` → `"Cara Tempah"`, `"diagnoit"` → `"diagnostik"`.
- **Keserasian GOSME Studio / GrapesJS & Koleksi Media:** Semua slot imej adalah elemen `<img>` berasingan yang boleh disunting terus dalam GrapesJS / Koleksi Media; tiada teks dikunci dalam imej.
- **Dasar Zero-Fabrication & SEO:** Menggunakan medan sebenar `ctx.project` atau placeholder eksplisit `(boleh disunting)` jika medan kosong; tiada testimoni, rating, atau sijil rekaan; `<head>` mengandungi `<meta name="description">`, OpenGraph, Twitter Card, dan JSON-LD `AutoRepair` sah.

---

## 2. Senarai Fail Berubah & Ditambah

### Fail Baharu
- `packages/sitespec-renderer/src/render/templates/autoworksPro.ts` — Renderer HTML & CSS `AutoWorks Pro v1.0`
- `packages/sitespec-renderer/test/autoworks-pro.test.js` — Ujian unit struktur, token, SEO, zero-fabrication
- `public/templates/media/autoworks-pro/hero-mechanic.jpg`
- `public/templates/media/autoworks-pro/service-periodic.jpg`
- `public/templates/media/autoworks-pro/service-diagnostic.jpg`
- `public/templates/media/autoworks-pro/service-brake.jpg`
- `public/templates/media/autoworks-pro/service-aircond.jpg` *(dijana baharu)*
- `public/templates/media/autoworks-pro/about-diagnostic.jpg` *(dijana baharu)*
- `public/templates/media/autoworks-pro/gallery-bay.jpg` *(dijana baharu)*
- `docs/ai-factory/PILOT-1-AUTOWORKS-PRO-IMPLEMENTATION-QA-REPORT.md`

### Fail Sedia Ada Diubah (Minimum & Terasing)
- `packages/sitespec-renderer/src/render/templates/catalogRegistry.ts` (+2 baris pendaftaran `"autoworks-pro"`)
- `packages/sitespec-renderer/src/index.ts` (+5 baris export fungsi renderer `AutoWorks Pro`)

### Pengesahan Larangan Tadbir Urus
- Backend (`laravel/`): **0 perubahan**
- Database / Migrasi / API: **0 perubahan**
- Templat sedia ada (50 aktif + 20 legasi) & `shared/template-registry.json`: **0 perubahan**
- Git commit / merge / push / deployment produksi: **TIDAK DIJALANKAN**

---

## 3. Tangkapan Skrin Langsung Chrome (Desktop, Tablet & Mobile)

Tangkapan skrin langsung berjaya dirakam melalui **Google Chrome Windows (`--headless=new`, Chrome DevTools Protocol)** pada semua 4 saiz skrin sasaran dengan **`0` ralat konsol** dan **`overflow: false`**:

| Saiz Skrin | `scrollWidth / innerWidth` | Overflow | Imej Dimuatkan | Keputusan Interaktif & Susun Atur | Fail Screenshot |
|---|---|---|---|---|---|
| **Desktop `1440×900`** | `1440 / 1440` | `false` | **10 / 10 (`broken: []`)** | 4-kolum Servis (`283px`), 4-kolum Galeri (`284.5px`), fon `Outfit 700/800` + `Work Sans 400–700`, FAQ click-toggle **`PASS`** | [desktop-1440-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/desktop-1440-hero.png), [desktop-1440-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/desktop-1440-full.png) |
| **Tablet `768×1024`** | `768 / 768` | `false` | **10 / 10 (`broken: []`)** | 2-kolum Servis (`350px`), 2-kolum Galeri (`351px`), menu hamburger aktif | [tablet-768-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/tablet-768-full.png) |
| **Mobile `390×844`** (`2x`) | `390 / 390` | `false` | **10 / 10 (`broken: []`)** | Bar lekat penuh lebar (`grid`, tinggi butang **`48px`**), menu mobile click-toggle **`PASS`** | [mobile-390-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/mobile-390-hero.png), [mobile-390-full.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/mobile-390-full.png) |
| **Small Mobile `360×800`** (`2x`) | `360 / 360` | `false` | **10 / 10 (`broken: []`)** | Topbar 2 baris berpusat kemas (`11px`), bar lekat penuh lebar (`48px`), sifar teks bertindih | [mobile-360-hero.png](file:///home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/autoworks_pro_qa/mobile-360-hero.png) |

> Nota teknikal tangkapan: Pada `mobile-390-full.png`, Chromium `captureBeyondViewport: true` merakam elemen `position: fixed` (`.awp-mobile-bar`) pada kedudukan viewport awal (`844px`). Pada paparan sebenar (`mobile-390-hero.png` & `mobile-360-hero.png`) serta ketika menatal, bar sentiasa melekat penuh di bahagian bawah skrin.

---

## 4. Visual Comparison Report (vs Master Mockup AutoWorks Pro v1.0)

| Seksyen | Semakan Visual Langsung Chrome vs Mockup | Status |
|---|---|---|
| Top Strip + Sticky Header | Deep Slate `#1E293B` topbar + logo gear/kereta `AutoWorks Pro` + 5 pautan + CTA `#EA580C` `Tempah Servis` | **MATCH** |
| Hero Split + Info Bar | H1 `Outfit` 800 + bar oren + 2 CTA + foto mekanik penuh + kad 3-kolum info pantas dengan ikon Safety Orange berpusat | **MATCH** |
| 4 Kad Servis | 4 kolum desktop / 2 tablet / 1 mobile, foto `4:3`, huraian, pautan `Tanya harga →` | **MATCH** |
| Jalur Proses Gelap | `#1E293B`, tajuk kiri + 3 langkah lencana `1/2/3` oren + anak panah penyambung panjang desktop | **MATCH** |
| Tentang + 3 Sorotan | Foto diagnostik kiri + 3 ikon sebaris dengan tajuk (selari mockup, buang kotak ikon) | **MATCH** |
| Galeri Bengkel | 4 foto `4:3` mendatar (2×2 pada tablet/mobile) — semua 4 foto disahkan dimuatkan | **MATCH** |
| FAQ Akordion | Tajuk kiri + 3 `<details>` kanan dengan chevron berputar (`click` buka/tutup **PASS**) | **MATCH** |
| Hubungi + Peta + Footer | Peta vektor + maklumat + 2 CTA bertingkat + footer `#1E293B` + bar lekat mobile penuh lebar | **MATCH** |

### 4 Bug Visual Sebenar Dikesan & Dibaiki Semasa QA Langsung Chrome
1. **Bar lekat mobile terpotong ~75% lebar (`.awp-mobile-bar`):** Menggunakan `inset-x: 0` (kelas Tailwind, bukan sifat CSS sah) → dibaiki kepada `left: 0; right: 0; bottom: 0; width: 100%;` dan disahkan penuh lebar pada `390px` & `360px`.
2. **Ikon infobar kelabu & senget (`.awp-info-icon`):** Pemilih `.awp-info-item span` (`0,1,1`) mengatasi `.awp-info-icon` (`0,1,0`) → diperketat kepada `.awp-info-item > div span, .awp-info-item > div a` supaya ikon kembali berwarna **Safety Orange `#EA580C`** dan berada tepat di tengah bulatan.
3. **Anak panah seksyen Proses terlalu pendek pada desktop:** Dipanjangkan dari `60px` → `120px` fleksibel (`flex: 1; max-width: 120px`) supaya selari dengan Master Mockup.
4. **Topbar `360px` tersusun condong ke kiri bila membalut 2 baris:** Diratakan di tengah (`justify-content: center; gap: 4px 12px; font-size: 11px`).

---

## 5. Impeccable v4.13.22 Audit & Detector Report

### Hasil Imbasan `impeccable detect` (Sebelum → Selepas Refinement)
- **Imbasan Awal:** **8 amaran** (`4× low-contrast`, `3× icon-tile-stack`, `1× undersized-ui-text`).
- **Tindakan Refinement (`polish`, `typeset`, `layout`, `adapt`, `harden`):**
  1. Naikkan `.awp-brand-sub` daripada `9.5px` → **`11px`** (mematuhi lantai kebolehbacaan).
  2. Tukar 3 sorotan `#tentang` daripada kotak ikon di atas tajuk kepada **ikon sebaris di sebelah tajuk** (menghapuskan 3/3 `icon-tile-stack` & lebih tepat dengan Master Mockup).
  3. Laras warna teks pautan oren pada latar cerah ke **`#C2410C`** (`5.18:1` atas putih, `4.60:1` atas `#EEF2F6`) dan teks `Pro` footer gelap ke **`#FB923C`** (`6.46:1` atas `#1E293B`), sambil mengekalkan **`#EA580C`** pada semua butang/lencana/bar/ikon.
- **Imbasan Selepas Refinement:** **7 daripada 8 amaran dihapuskan.** Baki **1 amaran sahaja:**
  - `low-contrast`: `#FFFFFF` di atas butang `#EA580C` (`3.56:1` vs sasaran `4.5:1` teks normal). **Dikekalkan sengaja** kerana Owner menetapkan *"Kekalkan Safety Orange #EA580C"*. *(Cadangan pilihan untuk Owner: guna `#C2410C` pada latar butang CTA jika ingin capai `5.18:1` WCAG AA penuh.)*

### Skor Kesihatan Kod Audit Impeccable (5 Dimensi)

| # | Dimensi | Skor | Penemuan Utama |
|---|---|---|---|
| 1 | Accessibility | **3/4** | Hierarki heading bersih (`1× H1, 6× H2, 10× H3`), `10/10 alt`, `:focus-visible`, `prefers-reduced-motion`, `<details>` keyboard-friendly. Baki: butang `#EA580C` `3.56:1` (dikekalkan ikut arahan Owner). |
| 2 | Performance | **4/4** | `fetchpriority="high"` pada hero, `loading="lazy"` pada imej bawah, CSS ringan `19.5 KB`, sifar JS luaran. |
| 3 | Theming | **4/4** | Token CSS custom properties penuh (`--awp-*`), mudah disunting dalam GOSME Studio. |
| 4 | Responsive Design | **4/4** | Disahkan secara langsung di Chrome pada `1440px`, `768px`, `390px`, dan `360px` — sifar overflow, semua 10/10 imej dimuatkan, bar lekat mobile penuh lebar (`48px`), menu mobile & FAQ berfungsi. |
| 5 | Implementation Integrity | **4/4** | 100% kod semantik asli, sifar fakta palsu, `195/195` ujian lulus, sifar regresi pada 70 templat lain. |
| **Jumlah** | | **19/20** | **Excellent — Lulus QA Langsung Chrome & Sedia Untuk Semakan Guru/Owner** |

---

## 6. Functional & Static Testing Report

| Ujian | Keputusan |
|---|---|
| `npm run build` (`@vividworks/sitespec-renderer`) | **PASS** (exit 0) |
| `npm test` (keseluruhan suite termasuk 3 ujian baharu `autoworks-pro.test.js`) | **PASS — 195 / 195 (`0 fail`)** |
| Pengesahan Heading (`1× H1, 6× H2, 10× H3`) | **PASS** |
| Pengesahan Imej (`10/10` ada `alt` & fail imej wujud) | **PASS** |
| Pengesahan Pautan Dalaman (`33/33` `#anchor` sah, `0` pautan rosak) | **PASS** |
| Pengesahan JSON-LD `AutoRepair` | **PASS** (JSON sah, sifar telefon/alamat rekaan) |
| Semakan Zero-Fabrication (profil kosong) | **PASS** (tiada `wa.me/` atau `telephone` palsu) |
| `CONSOLE_ERRORS` & Ujian Interaktif Chrome (`FAQ` + `menu mobile`) | **PASS — `0` ralat konsol, kedua-dua toggle `true`** |
| Pelayan pratonton sementara & staging Windows (`C:\Users\Public\autoworks_pro_stage`) | **Dihentikan & dipadam dengan bersih selepas QA** |

---

## 7. Senarai Baki Isu (Jujur & Telus)

1. **Kontras teks putih pada butang `#EA580C` (`3.56:1`)** — di bawah `4.5:1` untuk teks normal (lulus `3:1` teks besar). Dikekalkan kerana `#EA580C` ialah arahan eksplisit Owner; keputusan tukar ke `#C2410C` (`5.18:1`) memerlukan kelulusan Owner.
2. **Pendaftaran ke `shared/template-registry.json` & GOSME Studio** belum dibuat selaras sekatan tadbir urus Pilot-1 (akan dibuat hanya selepas kelulusan Guru & Owner).

---

## 8. Cadangan Langkah Seterusnya

1. **Semakan Guru & Owner:** Nilai 6 tangkapan skrin langsung di atas dan sahkan sama ada kekalkan butang `#EA580C` (`3.56:1`) atau naik taraf kepada `#C2410C` (`5.18:1`) untuk WCAG AA penuh.
2. Selepas Pilot-1 diluluskan secara rasmi, teruskan ke fasa seterusnya: pendaftaran `autoworks-pro` dalam katalog GOSME (`shared/template-registry.json`) + integrasi **SEO Foundation** (termasuk pembaikan bug `GrapesDraftDocument.php` dan `robots.txt`/`sitemap.xml`).
