/**
 * Pricing source of truth for the marketing site.
 *
 * Starter (RM0), Grow (RM49.90/bln | RM490/thn), Pro (RM99.90/bln | RM999/thn),
 * and Elite (Custom) mirror the approved GOSME plan architecture and Laravel
 * operator catalog defaults (`laravel/config/billing.php`). Live API values from
 * `/api/public/marketing-pricing` override static defaults via MarketingPricingContext.
 *
 * Stored plan ids stay inside the Laravel allow-list
 * (free, starter, professional, business) so the contact form does not need
 * a backend change. The visible names are Starter, Grow, Pro and Elite.
 */

export type FeatureId =
  | "sites"
  | "pages"
  | "aiGenerate"
  | "aiImages"
  | "gosmeSuite"
  | "domain"
  | "editor"
  | "stack"
  | "database"
  | "hosting"
  | "support";

export type PlanFeature = {
  id: FeatureId;
  value: string;
  confirmed: boolean;
};

export type PlanCtaIntent = "start-free" | "view-info" | "contact";

export type PricingPlan = {
  id: "free" | "starter" | "professional" | "business";
  name: string;
  nameStatus: "confirmed" | "proposed";
  badge: string;
  recommended?: boolean;
  price: {
    display: string;
    monthlyAmount?: number;
    yearlyAmount?: number;
    confirmed: boolean;
    note: string;
  };
  quotas?: string[];
  summary: string;
  features: PlanFeature[];
  excluded?: string[];
  cta: {
    label: string;
    intent: PlanCtaIntent;
  };
};

export type ComparisonCell = {
  text: string;
  included: boolean;
};

export type ComparisonGroup = {
  id: string;
  title: string;
  rows: {
    id: string;
    label: string;
    values: Record<PricingPlan["id"], ComparisonCell>;
  }[];
};

export const comparisonRows: { id: FeatureId | "nameStatus" | "price"; label: string }[] = [
  { id: "nameStatus", label: "Status pelan" },
  { id: "price", label: "Harga" },
  { id: "gosmeSuite", label: "Access Ke GOSME SUITE" },
  { id: "sites", label: "Bilangan laman web aktif" },
  { id: "pages", label: "Halaman setiap laman" },
  { id: "aiGenerate", label: "AI Website Generation" },
  { id: "aiImages", label: "Kuota gambar AI & pustaka" },
  { id: "database", label: "Database Hosting (PostgreSQL 18)" },
  { id: "hosting", label: "Storan hosting & bandwidth" },
  { id: "domain", label: "Subdomain & Custom Domain" },
  { id: "editor", label: "Penyuntingan visual" },
  { id: "stack", label: "Penerbitan & infrastruktur" },
  { id: "support", label: "Sokongan & polisi data" },
];

export const planComparisonGroups: ComparisonGroup[] = [
  {
    id: "gosme-suite",
    title: "Access Ke GOSME SUITE — Sistem Perniagaan Semi-Custom (Eksklusif)",
    rows: [
      {
        id: "suiteAccess",
        label: "Koleksi Template GOSME SUITE",
        values: {
          free: { text: "Tidak disertakan (Pelan Pro ke atas)", included: false },
          starter: { text: "Tidak disertakan (Laman web asas sahaja)", included: false },
          professional: {
            text: "Bebas pilih daripada semua template industri (Kedai Moden, Sajian Moden, StayLoka, ServisLoka & AutoPro Garage)",
            included: true,
          },
          business: {
            text: "Semua template GOSME Suite + modul & integrasi kustom",
            included: true,
          },
        },
      },
      {
        id: "suiteSlots",
        label: "Slot Sistem Aktif (GOSME Suite)",
        values: {
          free: { text: "Tidak disertakan", included: false },
          starter: { text: "Tidak disertakan", included: false },
          professional: {
            text: "1 Slot Sistem Aktif disertakan",
            included: true,
          },
          business: {
            text: "5+ Slot Sistem Aktif (mengikut skop projek)",
            included: true,
          },
        },
      },
      {
        id: "suiteSlotAddon",
        label: "Add-on Slot Sistem Aktif Tambahan",
        values: {
          free: { text: "—", included: false },
          starter: { text: "—", included: false },
          professional: {
            text: "RM29 / slot / bulan atau RM240 / slot / tahun (RM20/bln)",
            included: true,
          },
          business: {
            text: "Mengikut skop projek",
            included: true,
          },
        },
      },
      {
        id: "suiteBackend",
        label: "Backend Sebenar & 0% Caj Transaksi GOSME",
        values: {
          free: { text: "Laman web statik sahaja", included: false },
          starter: { text: "Laman web AI Builder sahaja", included: false },
          professional: {
            text: "Backend Laravel + PostgreSQL 18 siap guna · BYO ToyyibPay/Billplz (0% caj GOSME)",
            included: true,
          },
          business: {
            text: "Backend & automasi khusus mengikut skop projek",
            included: true,
          },
        },
      },
    ],
  },
  {
    id: "builder-ai",
    title: "Pembinaan Laman & AI",
    rows: [
      {
        id: "sites",
        label: "Bilangan laman web aktif",
        values: {
          free: { text: "1 laman web aktif", included: true },
          starter: { text: "1–3 laman web aktif", included: true },
          professional: { text: "Sehingga 10 laman web aktif", included: true },
          business: { text: "Mengikut skop projek", included: true },
        },
      },
      {
        id: "pages",
        label: "Halaman setiap laman",
        values: {
          free: { text: "1–3 halaman", included: true },
          starter: { text: "Sehingga 5–8 halaman", included: true },
          professional: { text: "Sehingga 15 halaman", included: true },
          business: { text: "Struktur halaman khas", included: true },
        },
      },
      {
        id: "aiGenerate",
        label: "AI Website Generation",
        values: {
          free: { text: "1 kali (sepanjang hayat)", included: true },
          starter: { text: "5 kali / bulan", included: true },
          professional: { text: "15 kali / bulan", included: true },
          business: { text: "Aliran AI khas mengikut projek", included: true },
        },
      },
      {
        id: "aiEdit",
        label: "AI Re-Edit dalam Editor",
        values: {
          free: { text: "2 kali / bulan (maks. 10 sepanjang hayat)", included: true },
          starter: { text: "Kuota bulanan aktif", included: true },
          professional: { text: "Kuota lanjutan keutamaan", included: true },
          business: { text: "Tersuai mengikut skop", included: true },
        },
      },
      {
        id: "aiImages",
        label: "Kuota gambar AI & pustaka",
        values: {
          free: { text: "3 gambar AI + pustaka industri percuma", included: true },
          starter: { text: "20 gambar AI HD / bulan + pustaka tanpa had", included: true },
          professional: { text: "100 gambar AI HD / bulan (Produk, Logo & Hero)", included: true },
          business: { text: "Produksi visual tersuai", included: true },
        },
      },
    ],
  },
  {
    id: "database-hosting",
    title: "GOSME Database Hosting (PostgreSQL 18)",
    rows: [
      {
        id: "dbCount",
        label: "Bilangan database",
        values: {
          free: { text: "Tidak disertakan (Grow ke atas)", included: false },
          starter: { text: "5 Database PostgreSQL 18", included: true },
          professional: { text: "10 Database PostgreSQL 18", included: true },
          business: { text: "25 Database PostgreSQL 18", included: true },
        },
      },
      {
        id: "dbStorage",
        label: "Jumlah storan database",
        values: {
          free: { text: "Tiada kuota database", included: false },
          starter: { text: "2 GB (merentas semua DB)", included: true },
          professional: { text: "10 GB (merentas semua DB)", included: true },
          business: { text: "25 GB (merentas semua DB)", included: true },
        },
      },
      {
        id: "dbConnections",
        label: "Had sambungan setiap database",
        values: {
          free: { text: "—", included: false },
          starter: { text: "10 sambungan / DB", included: true },
          professional: { text: "20 sambungan / DB", included: true },
          business: { text: "30 sambungan / DB", included: true },
        },
      },
      {
        id: "dbTls",
        label: "Sambungan TLS PgBouncer (:6432 / :6433) & akses aplikasi luaran",
        values: {
          free: { text: "Tidak tersedia", included: false },
          starter: { text: "Transaction :6432 & Session :6433 (TLS wajib)", included: true },
          professional: { text: "Transaction :6432 & Session :6433 (TLS wajib)", included: true },
          business: { text: "Transaction :6432 & Session :6433 (TLS wajib)", included: true },
        },
      },
      {
        id: "dbBackup",
        label: "Backup automatik ke OVHcloud S3",
        values: {
          free: { text: "Tidak tersedia", included: false },
          starter: { text: "pgBackRest fizikal + Restic logikal harian", included: true },
          professional: { text: "pgBackRest fizikal + Restic logikal harian", included: true },
          business: { text: "pgBackRest fizikal + Restic logikal harian", included: true },
        },
      },
    ],
  },
  {
    id: "hosting-domain",
    title: "Hosting, Domain & Editor",
    rows: [
      {
        id: "domain",
        label: "Subdomain & Custom Domain",
        values: {
          free: { text: "Subdomain {slug}.gosme.my percuma", included: true },
          starter: { text: "1 Custom Domain setiap laman + fallback .gosme.my", included: true },
          professional: { text: "Custom Domain untuk setiap laman + SSL", included: true },
          business: { text: "Pelbagai domain korporat & DNS dibantu", included: true },
        },
      },
      {
        id: "editor",
        label: "Editor visual GrapesJS",
        values: {
          free: { text: "Editor visual manual teks & gambar", included: true },
          starter: { text: "Editor visual + bantuan AI & pustaka media", included: true },
          professional: { text: "Semua ciri Grow + kawalan gaya & blok lanjutan", included: true },
          business: { text: "Penyerahan sistem & latihan pasukan", included: true },
        },
      },
      {
        id: "hostingDisk",
        label: "Storan hosting",
        values: {
          free: { text: "500 MB", included: true },
          starter: { text: "2 GB", included: true },
          professional: { text: "10 GB", included: true },
          business: { text: "Custom mengikut projek", included: true },
        },
      },
      {
        id: "hostingBandwidth",
        label: "Bandwidth bulanan",
        values: {
          free: { text: "5 GB / bulan", included: true },
          starter: { text: "50 GB / bulan", included: true },
          professional: { text: "200 GB / bulan", included: true },
          business: { text: "Custom mengikut projek", included: true },
        },
      },
      {
        id: "edge",
        label: "Penerbitan Edge Cloudflare & SSL",
        values: {
          free: { text: "Edge pantas & SSL automatik", included: true },
          starter: { text: "Edge pantas, SSL automatik & PayPal Live", included: true },
          professional: { text: "Edge pantas, analitik & WhatsApp bisnes", included: true },
          business: { text: "Integrasi API, CRM & automasi khas", included: true },
        },
      },
    ],
  },
  {
    id: "support-policy",
    title: "Sokongan & Polisi Data",
    rows: [
      {
        id: "zeroDelete",
        label: "Polisi sifar pemadaman data",
        values: {
          free: { text: "Fail sedia ada tidak dipadam automatik", included: true },
          starter: { text: "Data dilindungi & sifar pemadaman automatik", included: true },
          professional: { text: "Data dilindungi & sifar pemadaman automatik", included: true },
          business: { text: "Polisi data & pemulihan tersuai", included: true },
        },
      },
      {
        id: "grace",
        label: "Tempoh ihsan bayaran",
        values: {
          free: { text: "Percuma selamanya", included: true },
          starter: { text: "Tempoh ihsan 7 hari", included: true },
          professional: { text: "Tempoh ihsan 7 hari", included: true },
          business: { text: "Mengikut perjanjian SLA", included: true },
        },
      },
      {
        id: "support",
        label: "Tahap sokongan",
        values: {
          free: { text: "Tiket sokongan & dokumentasi GOSME", included: true },
          starter: { text: "Sokongan Studio standard", included: true },
          professional: { text: "Sokongan keutamaan & semakan pantas", included: true },
          business: { text: "Pengurus akaun dedikasi & SLA", included: true },
        },
      },
    ],
  },
];

const pendingFeatureNote = "Mengikut skop projek";

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
    name: "Starter",
    nameStatus: "confirmed",
    badge: "Percuma Selamanya",
    price: {
      display: "RM0",
      monthlyAmount: 0,
      yearlyAmount: 0,
      confirmed: true,
      note: "Percuma untuk mula membina laman web pertama anda dengan AI.",
    },
    quotas: [
      "1 kali AI Website Generation (sepanjang hayat)",
      "1 laman web aktif · 1–3 halaman",
      "3 gambar AI + pustaka gambar industri",
      "Subdomain {slug}.gosme.my percuma & SSL automatik",
      "Editor visual GrapesJS · 500 MB storan hosting",
    ],
    summary: "Sesuai untuk usahawan solo yang mahu mencuba GOSME dan melancarkan laman pertama tanpa kos.",
    features: [
      { id: "sites", value: "1 laman web aktif", confirmed: true },
      { id: "pages", value: "1–3 halaman statik bagi satu generasi", confirmed: true },
      { id: "aiGenerate", value: "1 kali AI Website Generation (sepanjang hayat)", confirmed: true },
      { id: "aiImages", value: "3 gambar AI + pustaka gambar industri percuma", confirmed: true },
      { id: "gosmeSuite", value: "Tidak disertakan (Naik taraf ke Pro)", confirmed: false },
      { id: "database", value: "Tidak disertakan (Pelan Grow ke atas)", confirmed: false },
      { id: "hosting", value: "500 MB storan · 5 GB bandwidth / bulan", confirmed: true },
      { id: "domain", value: "Subdomain {slug}.gosme.my percuma & kekal", confirmed: true },
      { id: "editor", value: "Editor visual manual teks & gambar", confirmed: true },
      { id: "stack", value: "Terbitan pantas di Edge Cloudflare (SSL automatik)", confirmed: true },
      { id: "support", value: "Akses penuh GOSME Studio & wizard", confirmed: true },
    ],
    excluded: [
      "Tiada Access Ke GOSME SUITE (Pelan Pro ke atas)",
      "Tiada Database Hosting PostgreSQL (Pelan Grow ke atas)",
      "Tiada sambungan Custom Domain",
    ],
    cta: { label: "Bina Website Percuma", intent: "start-free" },
  },
  {
    id: "starter",
    name: "Grow",
    nameStatus: "confirmed",
    badge: "Paling Popular",
    recommended: true,
    price: {
      display: "RM49.90/bulan",
      monthlyAmount: 49.9,
      yearlyAmount: 490,
      confirmed: true,
      note: "Tahunan: RM490 (jimat 18%) · 2 tahun: RM900 · 3 tahun: RM1,500.",
    },
    quotas: [
      "5 kali AI Website Generation / bulan",
      "1–3 laman web aktif · sehingga 5–8 halaman",
      "20 gambar AI HD / bulan + pustaka tanpa had",
      "5 Database PostgreSQL 18 (2 GB storan · TLS & akses luaran)",
      "1 Custom Domain setiap laman + SSL automatik",
      "2 GB storan hosting · Backup automatik OVHcloud S3",
    ],
    summary: "Untuk PKS yang berkembang dan perlukan domain sendiri, lebih banyak halaman serta janaan AI bulanan.",
    features: [
      { id: "sites", value: "1 hingga 3 laman web aktif", confirmed: true },
      { id: "pages", value: "Sehingga 5–8 halaman setiap laman", confirmed: true },
      { id: "aiGenerate", value: "5 kali AI Website Generation setiap bulan", confirmed: true },
      { id: "aiImages", value: "20 gambar AI HD / bulan + pustaka industri tanpa had", confirmed: true },
      { id: "gosmeSuite", value: "Tidak disertakan (Naik taraf ke Pro)", confirmed: false },
      { id: "database", value: "5 Database PostgreSQL 18 · jumlah 2 GB storan · 10 sambungan/DB · TLS & akses luaran", confirmed: true },
      { id: "hosting", value: "2 GB storan · 50 GB bandwidth / bulan", confirmed: true },
      { id: "domain", value: "1 Custom Domain setiap laman + fallback {slug}.gosme.my", confirmed: true },
      { id: "editor", value: "Editor visual + bantuan AI & pustaka media", confirmed: true },
      { id: "stack", value: "Terbitan Edge Cloudflare + PayPal Live berulang", confirmed: true },
      { id: "support", value: "Polisi sifar pemadaman data & tempoh ihsan 7 hari", confirmed: true },
    ],
    excluded: [
      "Tiada Access Ke GOSME SUITE (Pelan Pro ke atas)",
    ],
    cta: { label: "Mula Pelan Grow", intent: "start-free" },
  },
  {
    id: "professional",
    name: "Pro",
    nameStatus: "confirmed",
    badge: "Access Ke GOSME SUITE",
    recommended: true,
    price: {
      display: "RM99.90/bulan",
      monthlyAmount: 99.9,
      yearlyAmount: 999,
      confirmed: true,
      note: "Tahunan: RM1,000 · 2 tahun: RM1,900 · 3 tahun: RM2,300 (nilai terbaik).",
    },
    quotas: [
      "Access Ke GOSME SUITE — 1 Slot Sistem Aktif (bebas pilih semua 5+ template · 0% Caj Transaksi)",
      "Add-on Slot Sistem Aktif: RM29/bln atau RM240/thn (RM20/bln)",
      "15 kali AI Website Generation / bulan",
      "Sehingga 10 laman web aktif · sehingga 15 halaman",
      "100 gambar AI HD / bulan (Produk, Logo & Hero)",
      "10 Database PostgreSQL 18 (10 GB storan · 20 sambungan/DB)",
      "Custom Domain untuk setiap laman + analitik lanjutan",
      "10 GB storan hosting · Backup S3 & sokongan keutamaan",
    ],
    summary: "Termasuk Access Ke GOSME SUITE (1 Slot Sistem Aktif, bebas pilih semua template industri) dengan backend sebenar, 10 laman web builder & 10 Database PostgreSQL 18.",
    features: [
      { id: "gosmeSuite", value: "AKSES GOSME SUITE — 1 Slot Sistem Aktif disertakan (bebas pilih Kedai Moden, Sajian Moden, StayLoka, ServisLoka & AutoPro · Add-on RM29/bln @ RM240/thn · 0% Caj Transaksi)", confirmed: true },
      { id: "sites", value: "Sehingga 10 laman web aktif dalam satu akaun", confirmed: true },
      { id: "pages", value: "Sehingga 15 halaman bagi setiap laman web", confirmed: true },
      { id: "aiGenerate", value: "15 kali AI Website Generation setiap bulan", confirmed: true },
      { id: "aiImages", value: "100 gambar AI HD / bulan (Produk, Logo & Hero)", confirmed: true },
      { id: "database", value: "10 Database PostgreSQL 18 · jumlah 10 GB storan · 20 sambungan/DB · TLS & akses luaran", confirmed: true },
      { id: "hosting", value: "10 GB storan · 200 GB bandwidth / bulan", confirmed: true },
      { id: "domain", value: "Custom Domain untuk setiap laman + SSL automatik", confirmed: true },
      { id: "editor", value: "Semua ciri Grow + kawalan gaya & blok lanjutan", confirmed: true },
      { id: "stack", value: "Analitik pelawat lanjutan & integrasi WhatsApp bisnes", confirmed: true },
      { id: "support", value: "Sokongan keutamaan & semakan penerbitan pantas", confirmed: true },
    ],
    cta: { label: "Langgan GOSME Suite", intent: "start-free" },
  },
  {
    id: "business",
    name: "Elite",
    nameStatus: "confirmed",
    badge: "Custom",
    price: {
      display: "Custom",
      confirmed: true,
      note: "Harga mengikut skop projek. Hubungi pasukan VividWorks untuk sebut harga.", // pragma: allowlist secret
    },
    quotas: [
      "5+ Slot Sistem Aktif GOSME SUITE + Modul & Integrasi Kustom",
      "Bilangan laman & halaman mengikut skop projek",
      "25 Database PostgreSQL 18 (25 GB storan · 30 sambungan/DB)",
      "Integrasi API, CRM, pembayaran & automasi khas",
      "Pengurus akaun dedikasi & sokongan SLA",
    ],
    summary: "Pakej berperingkat untuk organisasi atau perniagaan yang perlukan integrasi sistem dan rekaan khas.",
    features: [
      { id: "gosmeSuite", value: "5+ Slot Sistem Aktif GOSME SUITE + modul & integrasi khas", confirmed: true },
      { id: "sites", value: "Skop laman & sub-jenama tanpa had mengikut projek", confirmed: true },
      { id: "pages", value: "Struktur halaman & komponen khas", confirmed: true },
      { id: "aiGenerate", value: "Aliran janaan AI & templat eksklusif jenama", confirmed: true },
      { id: "aiImages", value: "Aset visual & produksi kandungan tersuai", confirmed: true },
      { id: "database", value: "25 Database PostgreSQL 18 · jumlah 25 GB storan · 30 sambungan/DB · TLS & backup S3", confirmed: true },
      { id: "hosting", value: "Storan & bandwidth custom mengikut projek", confirmed: true },
      { id: "domain", value: "Pelbagai domain korporat & konfigurasi DNS dibantu", confirmed: true },
      { id: "editor", value: "Penyerahan sistem & latihan pasukan dalaman", confirmed: true },
      { id: "stack", value: "Integrasi API, CRM, pembayaran & automasi khas", confirmed: true },
      { id: "support", value: "Pengurus akaun dedikasi & sokongan SLA", confirmed: true },
    ],
    cta: { label: "Hubungi Kami", intent: "contact" },
  },
];

export const pricingDisclaimer =
  "Harga Starter, Grow dan Pro (GOSME Suite) diselaraskan dengan katalog operasi (API langsung). Pelan Grow dan GOSME Suite (Pro) aktif melalui pembayaran PayPal Live di GOSME Studio. Elite ialah pakej custom mengikut skop projek.";

export function planById(id: string | null | undefined): PricingPlan | undefined {
  return pricingPlans.find((plan) => plan.id === id);
}

export function comparisonValue(
  plan: PricingPlan,
  rowId: (typeof comparisonRows)[number]["id"],
): { value: string; confirmed: boolean } {
  if (rowId === "nameStatus") {
    return plan.nameStatus === "confirmed"
      ? { value: "Aktif dalam katalog GOSME", confirmed: true }
      : { value: "Label pemasaran cadangan", confirmed: true };
  }
  if (rowId === "price") {
    return { value: plan.price.display, confirmed: plan.price.confirmed };
  }
  const feature = plan.features.find((item) => item.id === rowId);
  if (!feature) return { value: pendingFeatureNote, confirmed: false };
  return { value: feature.value, confirmed: feature.confirmed };
}
