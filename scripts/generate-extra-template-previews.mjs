import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const font = "Plus Jakarta Sans, ui-sans-serif, system-ui, -apple-system, sans-serif";

function esc(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function makeDesktop(t) {
  const cards = t.cards
    .map((label, i) => {
      const x = 56 + i * 286;
      return `<rect x="${x}" y="444" width="270" height="106" rx="16" fill="${t.cardBg}" stroke="${t.line}"/>
<rect x="${x + 20}" y="466" width="32" height="6" rx="3" fill="${t.accent}"/>
<text x="${x + 20}" y="502" fill="${t.ink}" font-family="${font}" font-size="16" font-weight="700">${esc(label)}</text>
<text x="${x + 20}" y="526" fill="${t.muted}" font-family="${font}" font-size="12" font-weight="500">${esc(t.cardNote)}</text>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img">
  <rect width="960" height="600" fill="${t.bg}"/>
  <rect x="0" y="0" width="960" height="82" fill="${t.navBg}"/>
  <rect x="0" y="82" width="960" height="1" fill="${t.line}"/>
  <rect x="44" y="24" width="34" height="34" rx="10" fill="${t.accent}"/>
  <text x="61" y="47" fill="#FFFFFF" font-family="${font}" font-size="16" font-weight="800" text-anchor="middle">${esc(t.initial)}</text>
  <text x="90" y="47" fill="${t.navInk}" font-family="${font}" font-size="18" font-weight="700">${esc(t.sampleName)}</text>
  <text x="650" y="47" fill="${t.navMuted}" font-family="${font}" font-size="13" font-weight="500">Utama</text>
  <text x="720" y="47" fill="${t.navMuted}" font-family="${font}" font-size="13" font-weight="500">Servis</text>
  <text x="790" y="47" fill="${t.navMuted}" font-family="${font}" font-size="13" font-weight="500">Galeri</text>
  <rect x="844" y="25" width="76" height="32" rx="16" fill="${t.accent}"/>
  <text x="882" y="45" fill="#FFFFFF" font-family="${font}" font-size="12" font-weight="700" text-anchor="middle">Hubungi</text>

  <rect x="56" y="114" width="160" height="26" rx="13" fill="${t.soft}"/>
  <text x="136" y="131" fill="${t.accent}" font-family="${font}" font-size="11" font-weight="700" text-anchor="middle" letter-spacing="1.2">${esc(t.tag)}</text>

  <text x="56" y="198" fill="${t.ink}" font-family="${font}" font-size="42" font-weight="800" letter-spacing="-1">${esc(t.headline1)}</text>
  <text x="56" y="250" fill="${t.accent}" font-family="${font}" font-size="42" font-weight="800" letter-spacing="-1">${esc(t.headline2)}</text>
  <text x="56" y="294" fill="${t.muted}" font-family="${font}" font-size="16" font-weight="500">${esc(t.subline)}</text>

  <rect x="56" y="330" width="184" height="48" rx="24" fill="${t.accent}"/>
  <text x="148" y="360" fill="#FFFFFF" font-family="${font}" font-size="14" font-weight="700" text-anchor="middle">${esc(t.cta)}</text>
  <rect x="254" y="330" width="150" height="48" rx="24" fill="${t.cardBg}" stroke="${t.line}"/>
  <text x="329" y="360" fill="${t.ink}" font-family="${font}" font-size="14" font-weight="600" text-anchor="middle">WhatsApp</text>

  <rect x="612" y="122" width="292" height="278" rx="22" fill="${t.soft}" stroke="${t.line}"/>
  <circle cx="758" cy="240" r="56" fill="${t.accent}" opacity="0.16"/>
  <circle cx="758" cy="240" r="30" fill="${t.accent}" opacity="0.28"/>
  <text x="758" y="346" fill="${t.ink}" font-family="${font}" font-size="15" font-weight="700" text-anchor="middle">${esc(t.visualLabel)}</text>
  <text x="758" y="368" fill="${t.muted}" font-family="${font}" font-size="12" text-anchor="middle">Ruang imej &amp; foto perniagaan</text>

  ${cards}
</svg>
`;
}

function makeMobile(t) {
  const cards = t.cards
    .slice(0, 2)
    .map((label, i) => {
      const y = 516 + i * 116;
      return `<rect x="24" y="${y}" width="342" height="98" rx="16" fill="${t.cardBg}" stroke="${t.line}"/>
<rect x="44" y="${y + 22}" width="28" height="5" rx="2.5" fill="${t.accent}"/>
<text x="44" y="${y + 54}" fill="${t.ink}" font-family="${font}" font-size="16" font-weight="700">${esc(label)}</text>
<text x="44" y="${y + 76}" fill="${t.muted}" font-family="${font}" font-size="13">${esc(t.cardNote)}</text>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844" role="img">
  <rect width="390" height="844" fill="${t.bg}"/>
  <rect x="0" y="0" width="390" height="72" fill="${t.navBg}"/>
  <rect x="0" y="72" width="390" height="1" fill="${t.line}"/>
  <rect x="24" y="20" width="32" height="32" rx="9" fill="${t.accent}"/>
  <text x="40" y="42" fill="#FFFFFF" font-family="${font}" font-size="15" font-weight="800" text-anchor="middle">${esc(t.initial)}</text>
  <text x="68" y="42" fill="${t.navInk}" font-family="${font}" font-size="16" font-weight="700">${esc(t.sampleName)}</text>

  <rect x="24" y="102" width="150" height="24" rx="12" fill="${t.soft}"/>
  <text x="99" y="118" fill="${t.accent}" font-family="${font}" font-size="10" font-weight="700" text-anchor="middle" letter-spacing="1">${esc(t.tag)}</text>

  <text x="24" y="170" fill="${t.ink}" font-family="${font}" font-size="30" font-weight="800">${esc(t.headline1)}</text>
  <text x="24" y="208" fill="${t.accent}" font-family="${font}" font-size="30" font-weight="800">${esc(t.headline2)}</text>
  <text x="24" y="246" fill="${t.muted}" font-family="${font}" font-size="14">${esc(t.subline)}</text>

  <rect x="24" y="280" width="176" height="46" rx="23" fill="${t.accent}"/>
  <text x="112" y="308" fill="#FFFFFF" font-family="${font}" font-size="14" font-weight="700" text-anchor="middle">${esc(t.cta)}</text>

  <rect x="24" y="352" width="342" height="140" rx="18" fill="${t.soft}" stroke="${t.line}"/>
  <text x="195" y="428" fill="${t.ink}" font-family="${font}" font-size="15" font-weight="700" text-anchor="middle">${esc(t.visualLabel)}</text>

  ${cards}
</svg>
`;
}

const extraTemplates = [
  {
    id: "klinik-kesihatan",
    sampleName: "Klinik Mesra Damai",
    initial: "K",
    tag: "KESIHATAN",
    headline1: "Penjagaan kesihatan",
    headline2: "mesra keluarga.",
    subline: "Tempahan temujanji pantas, doktor bertauliah & waktu operasi jelas.",
    cta: "Buat Temujanji",
    visualLabel: "Ruang Klinik & Doktor",
    cards: ["Rawatan Umum", "Kesihatan Wanita", "Vaksinasi & Panel"],
    cardNote: "Maklumat servis & masa",
    bg: "#F8FCFB", navBg: "#FFFFFF", navInk: "#0D2422", navMuted: "#4D6662",
    cardBg: "#FFFFFF", ink: "#0D2422", muted: "#4D6662", accent: "#0F766E", soft: "#E6F6F4", line: "#CFE4E1",
  },
  {
    id: "salon-kecantikan",
    sampleName: "D'Ayu Beauty Spa",
    initial: "A",
    tag: "KECANTIKAN",
    headline1: "Rawatan spa &",
    headline2: "seri wajah asli.",
    subline: "Pakej facial, urutan aromaterapi dan solekan pengantin Muslimah.",
    cta: "Tempah Slot",
    visualLabel: "Galeri Rawatan Spa",
    cards: ["Facial & Glow", "Urutan Spa", "Pakej Pengantin"],
    cardNote: "Senarai pakej & harga",
    bg: "#FDF9F7", navBg: "#FFFFFF", navInk: "#2C1814", navMuted: "#6B524D",
    cardBg: "#FFFFFF", ink: "#2C1814", muted: "#6B524D", accent: "#9D4B5A", soft: "#F9ECEF", line: "#EAD6DA",
  },
  {
    id: "bengkel-automotif",
    sampleName: "Bengkel Maju Jaya",
    initial: "B",
    tag: "AUTOMOTIF",
    headline1: "Servis kereta telus,",
    headline2: "kerja berkualiti.",
    subline: "Pemeriksaan diagnostik, minyak hitam, brek dan aircond kereta.",
    cta: "Semak Pakej",
    visualLabel: "Bengkel & Diagnostik",
    cards: ["Servis Berkala", "Aircond & Elektrik", "Tayar & Alignment"],
    cardNote: "Anggaran kos telus",
    bg: "#F5F6F7", navBg: "#111827", navInk: "#FFFFFF", navMuted: "#CBD5E1",
    cardBg: "#FFFFFF", ink: "#111827", muted: "#4B5563", accent: "#C2410C", soft: "#FFEDD5", line: "#E2E5E9",
  },
  {
    id: "hartanah-ejen",
    sampleName: "Aset Prima Realty",
    initial: "P",
    tag: "HARTANAH",
    headline1: "Cari rumah idaman",
    headline2: "di lokasi strategik.",
    subline: "Senarai projek baharu, subsale dan khidmat nasihat pinjaman perumahan.",
    cta: "Lihat Senarai",
    visualLabel: "Projek Perumahan Pilihan",
    cards: ["Projek Baharu", "Rumah Subsale", "Semak Kelayakan"],
    cardNote: "Butiran unit & pelan",
    bg: "#F7F8FA", navBg: "#0F1E33", navInk: "#FFFFFF", navMuted: "#CBD5E1",
    cardBg: "#FFFFFF", ink: "#0F1E33", muted: "#4B596C", accent: "#1E40AF", soft: "#EBF1FC", line: "#DCE2EC",
  },
  {
    id: "homestay-penginapan",
    sampleName: "Villa Bayu Langkawi",
    initial: "V",
    tag: "PENGINAPAN",
    headline1: "Percutian tenang",
    headline2: "bersama tersayang.",
    subline: "Homestay selesa lengkap kolam renang, BBQ dan lokasi berhampiran pantai.",
    cta: "Semak Tarikh",
    visualLabel: "Foto Villa & Kolam",
    cards: ["Bilik & Kemudahan", "Lokasi Menarik", "Kadar Menginap"],
    cardNote: "Tempahan terus WhatsApp",
    bg: "#F9F8F4", navBg: "#FFFFFF", navInk: "#1C241E", navMuted: "#556157",
    cardBg: "#FFFFFF", ink: "#1C241E", muted: "#556157", accent: "#2F6F4E", soft: "#EAF4EE", line: "#D9E2DC",
  },
  {
    id: "tuisyen-pendidikan",
    sampleName: "Akademi Cerdas",
    initial: "C",
    tag: "PENDIDIKAN",
    headline1: "Bina keyakinan",
    headline2: "pelajar cemerlang.",
    subline: "Kelas tuisyen kecil, tutor berpengalaman dan jadual fleksibel SPM/UPKK.",
    cta: "Daftar Kelas",
    visualLabel: "Suasana Kelas & Tutor",
    cards: ["Sekolah Rendah", "Menengah & SPM", "Kelas Mengaji"],
    cardNote: "Jadual & yuran bulanan",
    bg: "#F8FAFC", navBg: "#FFFFFF", navInk: "#13213A", navMuted: "#4B5B73",
    cardBg: "#FFFFFF", ink: "#13213A", muted: "#4B5B73", accent: "#1D4ED8", soft: "#EBF2FF", line: "#D8E1EE",
  },
  {
    id: "katering-kenduri",
    sampleName: "Selera Warisan",
    initial: "S",
    tag: "KATERING",
    headline1: "Hidangan kenduri",
    headline2: "penuh rasa tradisi.",
    subline: "Pakej katering perkahwinan, aqiqah, korporat dan khemah lengkap.",
    cta: "Sebut Harga",
    visualLabel: "Menu & Dekorasi Majlis",
    cards: ["Pakej Perkahwinan", "Katering Korporat", "Aqiqah & Doa Selamat"],
    cardNote: "Pilihan menu fleksibel",
    bg: "#FCF9F4", navBg: "#FFFFFF", navInk: "#2B1E12", navMuted: "#6B5642",
    cardBg: "#FFFFFF", ink: "#2B1E12", muted: "#6B5642", accent: "#9A3412", soft: "#FCEFE6", line: "#E9DDD0",
  },
  {
    id: "fesyen-muslimah",
    sampleName: "Butik Seroja KL",
    initial: "S",
    tag: "FESYEN & BUTIK",
    headline1: "Gaya sopan moden",
    headline2: "untuk setiap detik.",
    subline: "Koleksi baju kurung, tudung eksklusif dan busana raya terkini.",
    cta: "Lihat Koleksi",
    visualLabel: "Lookbook Koleksi Baharu",
    cards: ["Koleksi Raya", "Tudung & Shawl", "Saiz & Panduan"],
    cardNote: "Stok & warna terkini",
    bg: "#FAF7F4", navBg: "#FFFFFF", navInk: "#23191D", navMuted: "#635158",
    cardBg: "#FFFFFF", ink: "#23191D", muted: "#635158", accent: "#7E2252", soft: "#F7EAF1", line: "#E7DAE0",
  },
  {
    id: "gim-kecergasan",
    sampleName: "Pulse Fitness",
    initial: "P",
    tag: "KECERGASAN",
    headline1: "Latihan tersusun,",
    headline2: "badan lebih cergas.",
    subline: "Studio kecergasan moden, jurulatih peribadi dan kelas berkumpulan.",
    cta: "Cuba Percuma",
    visualLabel: "Studio & Peralatan Gim",
    cards: ["Keahlian Bulanan", "Personal Trainer", "Kelas HIIT & Yoga"],
    cardNote: "Jadual sesi mingguan",
    bg: "#F4F5F6", navBg: "#0E1318", navInk: "#FFFFFF", navMuted: "#CBD5E1",
    cardBg: "#FFFFFF", ink: "#0E1318", muted: "#4B5563", accent: "#0F6B54", soft: "#E6F4EF", line: "#DCE0E5",
  },
  {
    id: "servis-aircond",
    sampleName: "SejukPro Servis",
    initial: "S",
    tag: "SERVIS RUMAH",
    headline1: "Servis aircond &",
    headline2: "baik pulih pantas.",
    subline: "Juruteknik bertauliah untuk rumah & pejabat di Lembah Klang.",
    cta: "Tempah Servis",
    visualLabel: "Servis & Pemasangan",
    cards: ["Cuci Chemical", "Pemasangan Unit", "Pendawaian Rumah"],
    cardNote: "Harga jelas sebelum kerja",
    bg: "#F5F9FC", navBg: "#FFFFFF", navInk: "#0F2233", navMuted: "#4C6275",
    cardBg: "#FFFFFF", ink: "#0F2233", muted: "#4C6275", accent: "#0369A1", soft: "#E6F4FC", line: "#D4E4EF",
  },
  {
    id: "guaman-akaun",
    sampleName: "Tetuan Azman & Rakan",
    initial: "A",
    tag: "PROFESIONAL",
    headline1: "Nasihat guaman &",
    headline2: "akaun yang dipercayai.",
    subline: "Khidmat perundangan korporat, cukai syarikat dan penyediaan perjanjian.",
    cta: "Jadual Konsultasi",
    visualLabel: "Profil Firma & Rakan",
    cards: ["Korporat & Kontrak", "Cukai & Audit", "Hartanah & Pusaka"],
    cardNote: "Maklumat perkhidmatan",
    bg: "#F7F6F2", navBg: "#131C2B", navInk: "#FFFFFF", navMuted: "#CBD5E1",
    cardBg: "#FFFFFF", ink: "#131C2B", muted: "#4B5563", accent: "#8C6239", soft: "#F4EDE4", line: "#DFDCD2",
  },
  {
    id: "pelancongan-umrah",
    sampleName: "Safa Travel",
    initial: "S",
    tag: "PELANCONGAN",
    headline1: "Perjalanan selesa,",
    headline2: "bimbingan penuh.",
    subline: "Pakej umrah, pelancongan keluarga Muslim dan tempahan berkumpulan.",
    cta: "Lihat Pakej",
    visualLabel: "Destinasi & Itinerari",
    cards: ["Pakej Umrah", "Percutian Luar", "Tiket & Penginapan"],
    cardNote: "Tarikh pelepasan terkini",
    bg: "#F8FAF8", navBg: "#FFFFFF", navInk: "#11241B", navMuted: "#4B6156",
    cardBg: "#FFFFFF", ink: "#11241B", muted: "#4B6156", accent: "#0F6B54", soft: "#EAF5F0", line: "#D5E4DC",
  },
  {
    id: "kedai-bunga",
    sampleName: "Mekar Flora",
    initial: "M",
    tag: "FLORIS & HADIAH",
    headline1: "Gubahan segar",
    headline2: "setiap hari istimewa.",
    subline: "Jambangan bunga segar, hadiah konvokesyen dan penghantaran hari sama.",
    cta: "Pesan Sekarang",
    visualLabel: "Koleksi Jambangan Bunga",
    cards: ["Bunga Segar", "Kotak Hadiah", "Majlis & Hiasan"],
    cardNote: "Penghantaran seluruh bandar",
    bg: "#FBF8F6", navBg: "#FFFFFF", navInk: "#211E1B", navMuted: "#5E554F",
    cardBg: "#FFFFFF", ink: "#211E1B", muted: "#5E554F", accent: "#B45309", soft: "#FEF3E2", line: "#E7DFD8",
  },
  {
    id: "fotografi-kreatif",
    sampleName: "Lensa Momen",
    initial: "L",
    tag: "FOTOGRAFI",
    headline1: "Rakaman momen",
    headline2: "yang kekal abadi.",
    subline: "Fotografi perkahwinan, potret korporat dan rakaman produk perniagaan.",
    cta: "Lihat Portfolio",
    visualLabel: "Galeri Hasil Kerja",
    cards: ["Perkahwinan", "Foto Produk", "Korporat & Acara"],
    cardNote: "Pakej album & suntingan",
    bg: "#F6F6F4", navBg: "#141414", navInk: "#FFFFFF", navMuted: "#D4D4D4",
    cardBg: "#FFFFFF", ink: "#141414", muted: "#525252", accent: "#3F3F46", soft: "#ECECE8", line: "#DEDED9",
  },
];

const outDir = fileURLToPath(new URL("../public/templates/", import.meta.url));
fs.mkdirSync(outDir, { recursive: true });

for (const tpl of extraTemplates) {
  fs.writeFileSync(path.join(outDir, `${tpl.id}-desktop.svg`), makeDesktop(tpl));
  fs.writeFileSync(path.join(outDir, `${tpl.id}-mobile.svg`), makeMobile(tpl));
}

console.log(`Generated ${extraTemplates.length * 2} extra Malaysian business template previews (${extraTemplates.length} templates).`);
