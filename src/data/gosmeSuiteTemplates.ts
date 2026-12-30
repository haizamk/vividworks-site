export type GosmeSuiteTemplateStatus = "active" | "coming_soon";

export type GosmeSuiteTemplate = {
  id: string;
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
    id: "tempahan-servis",
    orderLabel: "Template #2",
    moduleLabel: "Sistem Tempahan",
    title: "Tempahan & Janji Temu",
    industry: "Klinik, Salon, Spa, Bengkel & Servis",
    badge: "Akan Datang",
    status: "coming_soon",
    image: "/templates/media/klinik-harmoni/hero.jpg",
    summary:
      "Sistem tempahan slot masa automatik yang mengelakkan pertindihan jadual dengan pengesahan WhatsApp dan pilihan bayaran deposit online.",
    features: [
      "Kalendar slot tarikh & masa mengikut staf/cawangan",
      "Pengesahan tempahan & peringatan WhatsApp",
      "Pilihan bayaran deposit FPX untuk elak no-show",
      "Senarai rekod pelanggan & sejarah lawatan",
    ],
  },
  {
    id: "akademi-digital",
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
