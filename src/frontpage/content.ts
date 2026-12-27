export const frontNav = [
  { id: "utama", label: "Utama", href: "/#utama" },
  { id: "templates", label: "Template", href: "/templates" },
  { id: "ciri", label: "Ciri-ciri", href: "/#ciri" },
  { id: "harga", label: "Harga", href: "/#harga" },
  { id: "faq", label: "FAQ", href: "/#faq" },
  { id: "hubungi", label: "Hubungi", href: "/contact" },
] as const;

export const heroShowcaseProjects = [
  {
    id: "sajian-signature",
    title: "Sajian Signature",
    domain: "sajiansignature.gosme.my",
    category: "Makanan & Minuman",
    image: "/templates/sajian-signature-desktop.png",
    accent: "#163A2C",
    initials: "SS",
  },
  {
    id: "klinik-harmoni",
    title: "Klinik Harmoni",
    domain: "klinikharmoni.gosme.my",
    category: "Kesihatan & Kesejahteraan",
    image: "/templates/klinik-harmoni-desktop.png",
    accent: "#0F6B54",
    initials: "KH",
  },
  {
    id: "retail-avenue",
    title: "Retail Avenue",
    domain: "retailavenue.gosme.my",
    category: "Kedai & Runcit",
    image: "/templates/retail-avenue-desktop.png",
    accent: "#1B4FD8",
    initials: "RA",
  },
] as const;

export const socialProofBrands = [
  { name: "Dapur Suria", sector: "F&B" },
  { name: "Klinik Mesra", sector: "Kesihatan" },
  { name: "Butik Seroja", sector: "Fesyen" },
  { name: "Villa Bayu", sector: "Homestay" },
  { name: "SejukPro", sector: "Servis Rumah" },
  { name: "Aset Prima", sector: "Hartanah" },
  { name: "Akademi Cerdas", sector: "Pendidikan" },
  { name: "Safa Travel", sector: "Pelancongan" },
  { name: "Mekar Flora", sector: "Floris" },
  { name: "Lensa Momen", sector: "Fotografi" },
  { name: "Pulse Fitness", sector: "Kecergasan" },
  { name: "Firma Atlas", sector: "Korporat" },
] as const;

export const featurePillars = [
  { id: "ai", label: "Penjana AI", note: "Draf sedia dalam 3 minit" },
  { id: "templates", label: "50 Templat PKS", note: "Direka untuk pasaran tempatan" },
  { id: "editor", label: "Editor Visual", note: "Sunting terus tanpa kod" },
  { id: "domain", label: "Subdomain & Domain", note: "{slug}.gosme.my kekal" },
  { id: "more", label: "Apa jua jenis bisnes anda", note: "F&B, klinik, servis, butik & lagi" },
] as const;

export const platformStats = [
  {
    label: "Templat industri Malaysia",
    value: "50",
    delta: "Katalog aktif di Studio",
  },
  {
    label: "Masa janaan draf AI",
    value: "< 3 min",
    delta: "Terus sedia disunting",
  },
  {
    label: "Kos mula pelan Starter",
    value: "RM0",
    delta: "Percuma selamanya",
  },
  {
    label: "Terbitan Edge Cloudflare",
    value: "99.9%",
    delta: "Pantas di seluruh Malaysia",
  },
] as const;

export const smeReviews = [
  {
    name: "Aiman Hakimi",
    handle: "@aimanhakimi",
    role: "Pemilik, Dapur Suria",
    quote:
      "Dulu tunggu berminggu nak siapkan laman kafe. Dengan @gosme.my, saya cuma isi info menu dan lokasi — dalam beberapa minit terus ada draf kemas untuk pelanggan tengok.",
  },
  {
    name: "Dr. Nurul Huda",
    handle: "@drnurulhuda",
    role: "Klinik Mesra Damai",
    quote:
      "Templat klinik yang disediakan sangat sesuai dengan cara pesakit di Malaysia cari info waktu operasi dan butang WhatsApp temujanji.",
  },
  {
    name: "Farah Liyana",
    handle: "@farahseroja",
    role: "Pengasas, Butik Seroja KL",
    quote:
      "Paling saya suka ialah editor visualnya ringkas. Tukar gambar koleksi baharu dan harga promosi terus dari telefon tanpa perlu tunggu pereka.",
  },
  {
    name: "Hafizuddin Razak",
    handle: "@hafizsejukpro",
    role: "Kontraktor, SejukPro Servis",
    quote:
      "Bila pelanggan nampak pautan sejukpro.gosme.my yang kemas di bio TikTok dan WhatsApp, kadar pertanyaan servis aircond kami meningkat ketara.",
  },
  {
    name: "Syafiqah Azman",
    handle: "@syafiqahvilla",
    role: "Pengurus, Villa Bayu",
    quote:
      "Kami mula dengan Pelan Starter RM0 untuk uji dahulu, kemudian terus naik taraf ke Grow bila nampak senangnya nak sambung domain sendiri.",
  },
  {
    name: "Encik Azman",
    handle: "@azmanatlas",
    role: "Rakan Kongsi, Firma Atlas",
    quote:
      "Susun atur yang bersih, laju dibuka pada telefon, dan polisi data tidak dipadam buat kami yakin membina profil rasmi syarikat di @gosme.my.",
  },
] as const;

export const frontpageFaqs = [
  {
    id: "pelan-starter",
    category: "PELAN & HARGA",
    color: "#B34D24",
    question: "APAKAH YANG TERMASUK DALAM PELAN STARTER RM0?",
    answer:
      "Pelan Starter adalah percuma selamanya (RM0). Anda mendapat 1 kali AI Website Generation sepanjang hayat, 1 laman web aktif (1–3 halaman), 3 gambar AI, pustaka gambar industri percuma, editor visual manual, serta subdomain kekal {slug}.gosme.my.",
  },
  {
    id: "pelan-grow-pro",
    category: "PELAN & HARGA",
    color: "#B34D24",
    question: "APAKAH PERBEZAAN ANTARA PELAN GROW DAN PRO?",
    answer:
      "Grow (RM49.90/bulan atau RM490/tahun) menawarkan 5 janaan AI/bulan, 1–3 laman web aktif (5–8 halaman), 20 gambar AI HD/bulan dan 1 Custom Domain setiap laman. Pro (RM99.90/bulan atau RM999/tahun) dibina untuk kapasiti lebih besar: 15 janaan AI/bulan, sehingga 10 laman aktif (15 halaman), 60 gambar AI HD/bulan, pustaka media peribadi, analitik lanjutan dan sokongan keutamaan.",
  },
  {
    id: "coding",
    category: "UMUM",
    color: "#0F6B54",
    question: "ADAKAH SAYA PERLU TAHU CODING UNTUK GUNA GOSME?",
    answer:
      "Tidak perlu langsung. Anda hanya pilih templat industri, masukkan maklumat asas perniagaan anda dalam wizard, dan AI GOSME akan menjana struktur serta copywriting laman. Selepas itu anda boleh sunting teks dan gambar melalui editor visual.",
  },
  {
    id: "domain",
    category: "DOMAIN",
    color: "#1B4FD8",
    question: "BOLEHKAH SAYA GUNA DOMAIN SENDIRI (.COM ATAU .MY)?",
    answer:
      "Ya. Pelan Grow dan Pro menyokong sambungan Custom Domain sendiri berserta SSL automatik. Pada masa yang sama, subdomain {slug}.gosme.my anda kekal aktif sebagai alamat sandaran (fallback) sepanjang masa.",
  },
  {
    id: "gagal-bayar",
    category: "SOKONGAN",
    color: "#9F1D35",
    question: "APA BERLAKU JIKA PEMBAYARAN LANGGANAN GAGAL?",
    answer:
      "GOSME mengamalkan polisi sifar pemadaman data dengan tempoh ihsan 7 hari. Sepanjang 7 hari tersebut, laman web dan Custom Domain anda kekal aktif 100%. Selepas 7 hari jika bayaran masih belum diselesaikan, laman anda tetap disimpan dan aktif di subdomain {slug}.gosme.my tanpa kehilangan data.",
  },
  {
    id: "penerbitan",
    category: "SOKONGAN",
    color: "#9F1D35",
    question: "BERAPA PANTAS LAMAN WEB SAYA BOLEH DITERBITKAN?",
    answer:
      "Sebaik sahaja AI selesai menjana draf dan anda berpuas hati dengan suntingan, anda boleh klik Terbitkan dan laman web statik anda terus tersedia secara langsung di rangkaian Edge Cloudflare dalam beberapa saat.",
  },
] as const;
