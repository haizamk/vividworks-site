export type GosmeSuiteTemplateStatus = "active" | "coming_soon";

export type GosmeSuiteTemplate = {
  id: string;
  version: string;
  orderLabel: string;
  moduleLabel: string;
  title: string;
  industry: string;
  badge: string;
  status: GosmeSuiteTemplateStatus;
  image: string;
  summary: string;
  features: readonly string[];
  demoUrl?: string;
};

/**
 * Modular catalog registry for GOSME Suite (semi-custom business systems).
 * Ready to power both `/suite` and a dedicated `/suite/templates` directory
 * once additional templates are launched.
 */
export const GOSME_SUITE_TEMPLATES: readonly GosmeSuiteTemplate[] = [
  {
    id: "kedai-moden-runcit",
    version: "1.0",
    orderLabel: "Template #1",
    moduleLabel: "Sistem E-Commerce",
    title: "Kedai Moden — Kedai Runcit",
    industry: "Kedai Runcit, Pasar Mini & Barangan Harian",
    badge: "Aktif · Demo Live",
    status: "active",
    image: "/templates/media/retail-avenue/hero-grocery-basket.jpg",
    summary:
      "Kedai online semi-custom lengkap dengan katalog, varian, troli, kupon, Guest Checkout, bayaran FPX (ToyyibPay/Billplz) & WhatsApp, penghantaran Malaysia dan Semak Pesanan.",
    features: [
      "Katalog produk, varian & kawalan stok automatik",
      "Bayaran FPX (ToyyibPay/Billplz) + Tempah via WhatsApp",
      "Pos Semenanjung, Sabah/Sarawak, COD & Ambil Sendiri",
      "CRM pelanggan, kupon diskaun & eksport CSV",
    ],
    demoUrl: "/kedai-demo",
  },
  {
    id: "sajian-moden-restoran",
    version: "1.0",
    orderLabel: "Template F&B #1",
    moduleLabel: "Sistem F&B & Restoran",
    title: "Sajian Moden — Kedai Makan & Restoran",
    industry: "Restoran, Kafe, Warung & Masakan Panas",
    badge: "Aktif · Demo Live",
    status: "active",
    image: "/templates/media/sajian-signature/hero-nasi-lemak.jpg",
    summary:
      "Sistem menu & pesanan F&B semi-custom dengan pilihan Ambil Sendiri, Hantar (Runner), Makan di Kedai (No. Meja), nota masakan, tempahan terus via WhatsApp & FPX serta progres dapur 5 langkah.",
    features: [
      "3 mod pesanan: Bungkus, Runner & Makan di Kedai (No. Meja)",
      "Varian hidangan, nota masakan & status Habis Hari Ini",
      "Tempahan terus ke WhatsApp + pilihan bayaran FPX",
      "Progres dapur 5 langkah & Semak Pesanan tanpa login",
    ],
    demoUrl: "/sajian-demo",
  },
  {
    id: "stayloka-homestay",
    version: "1.0",
    orderLabel: "Template Pelancongan #1",
    moduleLabel: "Sistem Tempahan Homestay",
    title: "StayLoka — Homestay & Chalet",
    industry: "Homestay, Chalet, Villa & Penginapan",
    badge: "Aktif · Demo Live",
    status: "active",
    image: "/templates/media/villa-serenity/hero.jpg",
    summary:
      "Sistem tempahan penginapan semi-custom mengikut unit dengan kalendar ketersediaan berwarna, harga hari biasa/hujung minggu/musim, anti-double-booking, deposit FPX (%) dan WhatsApp Google Maps.",
    features: [
      "Kalendar ketersediaan setiap unit & pencegahan tempahan bertindih",
      "Harga automatik hari biasa, hujung minggu & musim khas",
      "Deposit peratusan FPX (ToyyibPay/Billplz) dengan 0% caj GOSME",
      "Pengesahan tempahan & pautan Google Maps melalui WhatsApp",
    ],
    demoUrl: "/stayloka-demo",
  },
  {
    id: "servisloka-aircond",
    version: "1.0",
    orderLabel: "Template Servis #1",
    moduleLabel: "Sistem Servis & Pembaikan",
    title: "ServisLoka — Aircond & Pembaikan",
    industry: "Servis Aircond, Chemical Wash & Pembaikan",
    badge: "Aktif · Demo Live",
    status: "active",
    image: "/images/servisloka/hero-aircond-tech.jpg",
    summary:
      "Sistem tempahan servis aircond semi-custom dengan slot masa berkapisiti, mod pengesahan hibrid (automatik & semakan pemilik), sebut harga pembaikan, pautan tracking unik dan WhatsApp Pilihan 3 + BYO Fonnte.",
    features: [
      "Slot masa berkapisiti dengan kunci atomik (elak pertindihan)",
      "Pengesahan hibrid: Automatik (Servis) & Pemilik (Pembaikan)",
      "Pautan tracking 11 status + kelulusan sebut harga pelanggan",
      "WhatsApp wa.me 1-klik, e-mel & pilihan BYO Fonnte + FPX",
    ],
    demoUrl: "/servisloka-demo",
  },
  {
    id: "autopro-garage",
    version: "1.0",
    orderLabel: "Template Automotif #1",
    moduleLabel: "Sistem Bengkel & Kenderaan",
    title: "AutoPro Garage — Servis & Pembaikan Kereta",
    industry: "Bengkel Kereta, Servis Berkala, Diagnostik & Brek",
    badge: "Aktif · Demo Live",
    status: "active",
    image: "/images/autopro/hero-mechanic.jpg",
    summary:
      "Sistem bengkel kereta semi-custom dengan profil pelbagai kenderaan, pengurusan mekanik & work bay, sebut harga berversi (upah/alat ganti), carian plat PDPA-safe (4 digit telefon), bayaran di bengkel dan WhatsApp hibrid + templat boleh ubah.",
    features: [
      "Profil pelanggan + pelbagai kenderaan & sejarah servis mengikut plat",
      "Tempahan hibrid (Automatik Servis Berkala / Manual Pembaikan)",
      "Sebut harga berversi (v1 → v2) dengan tempoh sah & kelulusan pelanggan",
      "Carian nombor plat PDPA-safe + buka penuh dengan 4 digit telefon",
    ],
    demoUrl: "/autopro-demo",
  },
  {
    id: "akademi-digital",
    version: "1.0",
    orderLabel: "Template #3",
    moduleLabel: "Sistem Produk Digital",
    title: "Produk Digital & Akademi",
    industry: "E-Book, Webinar, Bengkel & Kelas Online",
    badge: "Akan Datang",
    status: "coming_soon",
    image: "/templates/media/akademi-pro/hero.jpg",
    summary:
      "Jual e-book, tiket webinar, template digital atau kelas rakaman dengan penyerahan akses automatik selepas bayaran disahkan.",
    features: [
      "Jualan e-book, tiket acara & pakej kelas online",
      "Penghantaran pautan akses automatik selepas FPX",
      "Pendaftaran peserta tanpa borang manual",
      "Pengurusan kupon promosi & senarai pelajar",
    ],
  },
  {
    id: "katering-sebutharga",
    version: "1.0",
    orderLabel: "Template #4",
    moduleLabel: "Sistem Katering & Borong",
    title: "Menu, Katering & Sebut Harga",
    industry: "Restoran, Katering, Pembekal & Borong B2B",
    badge: "Akan Datang",
    status: "coming_soon",
    image: "/templates/media/sajian-signature/hero-nasi-lemak.jpg",
    summary:
      "Papar pakej menu katering atau harga borong bertingkat dengan anggaran kos pantas, tempahan tarikh acara dan kutipan deposit.",
    features: [
      "Pakej menu mengikut bilangan pax & tambahan add-on",
      "Kalkulator anggaran harga & sebut harga segera",
      "Tempahan tarikh majlis beserta kutipan deposit FPX",
      "Ringkasan pesanan terus ke WhatsApp & papan pemuka",
    ],
  },
];
