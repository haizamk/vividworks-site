export type TemplateItem = {
  id: string;
  name: string;
  category: string;
  sampleName: string;
  description: string;
  image: string;
  mobileImage: string;
  alt: string;
  mobileAlt: string;
};

export const templates: TemplateItem[] = [
  {
    id: "minimal-clean",
    name: "Minimal Clean",
    category: "Servis Profesional",
    sampleName: "Studio Senja",
    description:
      "Susun atur lapang dan tipografi yang jelas untuk perkhidmatan profesional serta studio kecil.",
    image: "/templates/minimal-clean-desktop.svg",
    mobileImage: "/templates/minimal-clean-mobile.svg",
    alt: "Pratonton reka bentuk Minimal Clean untuk contoh Studio Senja pada desktop.",
    mobileAlt: "Pratonton reka bentuk Minimal Clean untuk contoh Studio Senja pada telefon.",
  },
  {
    id: "premium-luxury",
    name: "Premium Luxury",
    category: "Fesyen & Butik",
    sampleName: "Maison Ara",
    description:
      "Ruang yang lebih luas dan kontras yang tenang untuk jenama yang mahukan rupa lebih eksklusif.",
    image: "/templates/premium-luxury-desktop.svg",
    mobileImage: "/templates/premium-luxury-mobile.svg",
    alt: "Pratonton reka bentuk Premium Luxury untuk contoh Maison Ara pada desktop.",
    mobileAlt: "Pratonton reka bentuk Premium Luxury untuk contoh Maison Ara pada telefon.",
  },
  {
    id: "modern-commerce",
    name: "Modern Commerce",
    category: "Kedai & Runcit",
    sampleName: "Kedai Raya",
    description:
      "Fokus pada produk dan seruan tindakan untuk perniagaan yang ingin mempamerkan tawaran.",
    image: "/templates/modern-commerce-desktop.svg",
    mobileImage: "/templates/modern-commerce-mobile.svg",
    alt: "Pratonton reka bentuk Modern Commerce untuk contoh Kedai Raya pada desktop.",
    mobileAlt: "Pratonton reka bentuk Modern Commerce untuk contoh Kedai Raya pada telefon.",
  },
  {
    id: "corporate-pro",
    name: "Corporate Pro",
    category: "Korporat",
    sampleName: "Firma Atlas",
    description:
      "Struktur rasmi dengan bahagian perkhidmatan untuk syarikat dan firma.",
    image: "/templates/corporate-pro-desktop.svg",
    mobileImage: "/templates/corporate-pro-mobile.svg",
    alt: "Pratonton reka bentuk Corporate Pro untuk contoh Firma Atlas pada desktop.",
    mobileAlt: "Pratonton reka bentuk Corporate Pro untuk contoh Firma Atlas pada telefon.",
  },
  {
    id: "food-restaurant",
    name: "Food & Restaurant",
    category: "Makanan & F&B",
    sampleName: "Dapur Suria",
    description:
      "Menonjolkan menu, suasana dan maklumat lawatan untuk kafe, restoran dan katering.",
    image: "/templates/food-restaurant-desktop.svg",
    mobileImage: "/templates/food-restaurant-mobile.svg",
    alt: "Pratonton reka bentuk Food & Restaurant untuk contoh Dapur Suria pada desktop.",
    mobileAlt: "Pratonton reka bentuk Food & Restaurant untuk contoh Dapur Suria pada telefon.",
  },
  {
    id: "creative-tech",
    name: "Creative Tech",
    category: "Teknologi & Agensi",
    sampleName: "Nadi Digital",
    description:
      "Rupa yang lebih berani dengan blok ciri untuk agensi dan syarikat digital.",
    image: "/templates/creative-tech-desktop.svg",
    mobileImage: "/templates/creative-tech-mobile.svg",
    alt: "Pratonton reka bentuk Creative Tech untuk contoh Nadi Digital pada desktop.",
    mobileAlt: "Pratonton reka bentuk Creative Tech untuk contoh Nadi Digital pada telefon.",
  },
  {
    id: "klinik-kesihatan",
    name: "Klinik & Kesihatan",
    category: "Kesihatan",
    sampleName: "Klinik Mesra Damai",
    description:
      "Sesuai untuk klinik umum, pergigian, fisioterapi dan pusat kesihatan keluarga dengan tempahan temujanji pantas.",
    image: "/templates/klinik-kesihatan-desktop.svg",
    mobileImage: "/templates/klinik-kesihatan-mobile.svg",
    alt: "Pratonton reka bentuk Klinik & Kesihatan untuk contoh Klinik Mesra Damai pada desktop.",
    mobileAlt: "Pratonton reka bentuk Klinik & Kesihatan untuk contoh Klinik Mesra Damai pada telefon.",
  },
  {
    id: "salon-kecantikan",
    name: "Salon & Kecantikan",
    category: "Kecantikan & Spa",
    sampleName: "D'Ayu Beauty Spa",
    description:
      "Direka untuk spa Muslimah, salun rambut, facial dan solekan pengantin dengan senarai pakej yang kemas.",
    image: "/templates/salon-kecantikan-desktop.svg",
    mobileImage: "/templates/salon-kecantikan-mobile.svg",
    alt: "Pratonton reka bentuk Salon & Kecantikan untuk contoh D'Ayu Beauty Spa pada desktop.",
    mobileAlt: "Pratonton reka bentuk Salon & Kecantikan untuk contoh D'Ayu Beauty Spa pada telefon.",
  },
  {
    id: "bengkel-automotif",
    name: "Bengkel & Automotif",
    category: "Automotif",
    sampleName: "Bengkel Maju Jaya",
    description:
      "Paparan pakej servis kereta, aircond, tayar dan diagnostik untuk bengkel serta pusat detailing.",
    image: "/templates/bengkel-automotif-desktop.svg",
    mobileImage: "/templates/bengkel-automotif-mobile.svg",
    alt: "Pratonton reka bentuk Bengkel & Automotif untuk contoh Bengkel Maju Jaya pada desktop.",
    mobileAlt: "Pratonton reka bentuk Bengkel & Automotif untuk contoh Bengkel Maju Jaya pada telefon.",
  },
  {
    id: "hartanah-ejen",
    name: "Hartanah & Ejen",
    category: "Hartanah",
    sampleName: "Aset Prima Realty",
    description:
      "Untuk perunding hartanah, pemaju perumahan dan agensi mempamerkan projek baharu serta unit subsale.",
    image: "/templates/hartanah-ejen-desktop.svg",
    mobileImage: "/templates/hartanah-ejen-mobile.svg",
    alt: "Pratonton reka bentuk Hartanah & Ejen untuk contoh Aset Prima Realty pada desktop.",
    mobileAlt: "Pratonton reka bentuk Hartanah & Ejen untuk contoh Aset Prima Realty pada telefon.",
  },
  {
    id: "homestay-penginapan",
    name: "Homestay & Chalet",
    category: "Pelancongan & Penginapan",
    sampleName: "Villa Bayu Langkawi",
    description:
      "Menonjolkan kemudahan bilik, galeri lokasi dan butang semak tarikh WhatsApp untuk pemilik homestay.",
    image: "/templates/homestay-penginapan-desktop.svg",
    mobileImage: "/templates/homestay-penginapan-mobile.svg",
    alt: "Pratonton reka bentuk Homestay & Chalet untuk contoh Villa Bayu Langkawi pada desktop.",
    mobileAlt: "Pratonton reka bentuk Homestay & Chalet untuk contoh Villa Bayu Langkawi pada telefon.",
  },
  {
    id: "tuisyen-pendidikan",
    name: "Tuisyen & Akademi",
    category: "Pendidikan",
    sampleName: "Akademi Cerdas",
    description:
      "Sesuai untuk pusat tuisyen, tadika, kelas mengaji dan akademi latihan dengan jadual kelas jelas.",
    image: "/templates/tuisyen-pendidikan-desktop.svg",
    mobileImage: "/templates/tuisyen-pendidikan-mobile.svg",
    alt: "Pratonton reka bentuk Tuisyen & Akademi untuk contoh Akademi Cerdas pada desktop.",
    mobileAlt: "Pratonton reka bentuk Tuisyen & Akademi untuk contoh Akademi Cerdas pada telefon.",
  },
  {
    id: "katering-kenduri",
    name: "Katering & Kenduri",
    category: "Makanan & F&B",
    sampleName: "Selera Warisan",
    description:
      "Memaparkan pakej perkahwinan, aqiqah, korporat dan sebut harga pantas untuk pengusaha katering Malaysia.",
    image: "/templates/katering-kenduri-desktop.svg",
    mobileImage: "/templates/katering-kenduri-mobile.svg",
    alt: "Pratonton reka bentuk Katering & Kenduri untuk contoh Selera Warisan pada desktop.",
    mobileAlt: "Pratonton reka bentuk Katering & Kenduri untuk contoh Selera Warisan pada telefon.",
  },
  {
    id: "fesyen-muslimah",
    name: "Fesyen & Muslimah",
    category: "Fesyen & Butik",
    sampleName: "Butik Seroja KL",
    description:
      "Rekaan editorial moden untuk butik pakaian Muslimah, tudung, baju kurung dan jenama tempatan.",
    image: "/templates/fesyen-muslimah-desktop.svg",
    mobileImage: "/templates/fesyen-muslimah-mobile.svg",
    alt: "Pratonton reka bentuk Fesyen & Muslimah untuk contoh Butik Seroja KL pada desktop.",
    mobileAlt: "Pratonton reka bentuk Fesyen & Muslimah untuk contoh Butik Seroja KL pada telefon.",
  },
  {
    id: "gim-kecergasan",
    name: "Gim & Kecergasan",
    category: "Kecergasan",
    sampleName: "Pulse Fitness",
    description:
      "Templat bertenaga untuk studio gim, jurulatih peribadi, kelas HIIT, yoga dan seni mempertahankan diri.",
    image: "/templates/gim-kecergasan-desktop.svg",
    mobileImage: "/templates/gim-kecergasan-mobile.svg",
    alt: "Pratonton reka bentuk Gim & Kecergasan untuk contoh Pulse Fitness pada desktop.",
    mobileAlt: "Pratonton reka bentuk Gim & Kecergasan untuk contoh Pulse Fitness pada telefon.",
  },
  {
    id: "servis-aircond",
    name: "Servis Rumah & Aircond",
    category: "Servis Rumah",
    sampleName: "SejukPro Servis",
    description:
      "Untuk kontraktor aircond, pendawaian elektrik, paip, ubah suai rumah dan khidmat pembersihan.",
    image: "/templates/servis-aircond-desktop.svg",
    mobileImage: "/templates/servis-aircond-mobile.svg",
    alt: "Pratonton reka bentuk Servis Rumah & Aircond untuk contoh SejukPro Servis pada desktop.",
    mobileAlt: "Pratonton reka bentuk Servis Rumah & Aircond untuk contoh SejukPro Servis pada telefon.",
  },
  {
    id: "guaman-akaun",
    name: "Guaman & Perakaunan",
    category: "Servis Profesional",
    sampleName: "Tetuan Azman & Rakan",
    description:
      "Identiti berwibawa untuk firma guaman, setiausaha syarikat, juruaudit dan perunding cukai.",
    image: "/templates/guaman-akaun-desktop.svg",
    mobileImage: "/templates/guaman-akaun-mobile.svg",
    alt: "Pratonton reka bentuk Guaman & Perakaunan untuk contoh Tetuan Azman & Rakan pada desktop.",
    mobileAlt: "Pratonton reka bentuk Guaman & Perakaunan untuk contoh Tetuan Azman & Rakan pada telefon.",
  },
  {
    id: "pelancongan-umrah",
    name: "Pelancongan & Umrah",
    category: "Pelancongan & Penginapan",
    sampleName: "Safa Travel",
    description:
      "Memaparkan pakej umrah, lawatan keluarga Muslim, jadual pelepasan dan tempahan berkumpulan.",
    image: "/templates/pelancongan-umrah-desktop.svg",
    mobileImage: "/templates/pelancongan-umrah-mobile.svg",
    alt: "Pratonton reka bentuk Pelancongan & Umrah untuk contoh Safa Travel pada desktop.",
    mobileAlt: "Pratonton reka bentuk Pelancongan & Umrah untuk contoh Safa Travel pada telefon.",
  },
  {
    id: "kedai-bunga",
    name: "Floris & Hadiah",
    category: "Kedai & Runcit",
    sampleName: "Mekar Flora",
    description:
      "Templat hangat untuk kedai bunga, gubahan hadiah, hamper konvokesyen dan penghantaran hari sama.",
    image: "/templates/kedai-bunga-desktop.svg",
    mobileImage: "/templates/kedai-bunga-mobile.svg",
    alt: "Pratonton reka bentuk Floris & Hadiah untuk contoh Mekar Flora pada desktop.",
    mobileAlt: "Pratonton reka bentuk Floris & Hadiah untuk contoh Mekar Flora pada telefon.",
  },
  {
    id: "fotografi-kreatif",
    name: "Fotografi & Majlis",
    category: "Kreatif & Media",
    sampleName: "Lensa Momen",
    description:
      "Fokus visual untuk jurugambar perkahwinan, videografer majlis, foto produk dan studio kreatif.",
    image: "/templates/fotografi-kreatif-desktop.svg",
    mobileImage: "/templates/fotografi-kreatif-mobile.svg",
    alt: "Pratonton reka bentuk Fotografi & Majlis untuk contoh Lensa Momen pada desktop.",
    mobileAlt: "Pratonton reka bentuk Fotografi & Majlis untuk contoh Lensa Momen pada telefon.",
  },
];

export const templateCategories = [
  "Semua",
  ...Array.from(new Set(templates.map((item) => item.category))),
] as const;

export function templateById(id: string | null | undefined): TemplateItem | undefined {
  return templates.find((item) => item.id === id);
}
