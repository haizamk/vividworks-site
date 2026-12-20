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
  | "domain"
  | "editor"
  | "stack"
  | "database"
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

export const comparisonRows: { id: FeatureId | "nameStatus" | "price"; label: string }[] = [
  { id: "nameStatus", label: "Status pelan" },
  { id: "price", label: "Harga" },
  { id: "sites", label: "Bilangan laman web aktif" },
  { id: "pages", label: "Halaman setiap laman" },
  { id: "aiGenerate", label: "AI Website Generation" },
  { id: "aiImages", label: "Kuota gambar AI & pustaka" },
  { id: "domain", label: "Subdomain & Custom Domain" },
  { id: "editor", label: "Penyuntingan visual" },
  { id: "stack", label: "Penerbitan & infrastruktur" },
  { id: "support", label: "Sokongan & polisi data" },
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
      "3 gambar AI (sepanjang hayat)",
    ],
    summary: "Sesuai untuk usahawan solo yang mahu mencuba GOSME dan melancarkan laman pertama tanpa kos.",
    features: [
      { id: "sites", value: "1 laman web aktif", confirmed: true },
      { id: "pages", value: "1–3 halaman statik bagi satu generasi", confirmed: true },
      { id: "aiGenerate", value: "1 kali AI Website Generation (sepanjang hayat)", confirmed: true },
      { id: "aiImages", value: "3 gambar AI + pustaka gambar industri percuma", confirmed: true },
      { id: "domain", value: "Subdomain {slug}.gosme.my percuma & kekal", confirmed: true },
      { id: "editor", value: "Editor visual manual teks & gambar", confirmed: true },
      { id: "stack", value: "Terbitan pantas di Edge Cloudflare (SSL automatik)", confirmed: true },
      { id: "support", value: "Akses penuh GOSME Studio & wizard", confirmed: true },
    ],
    excluded: ["Tiada sambungan Custom Domain", "Tiada kuota generasi AI bulanan"],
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
      "20 gambar AI HD / bulan (model kualiti tinggi)",
    ],
    summary: "Untuk PKS yang berkembang dan perlukan domain sendiri, lebih banyak halaman serta janaan AI bulanan.",
    features: [
      { id: "sites", value: "1 hingga 3 laman web aktif", confirmed: true },
      { id: "pages", value: "Sehingga 5–8 halaman setiap laman", confirmed: true },
      { id: "aiGenerate", value: "5 kali AI Website Generation setiap bulan", confirmed: true },
      { id: "aiImages", value: "20 gambar AI HD / bulan + pustaka industri tanpa had", confirmed: true },
      { id: "domain", value: "1 Custom Domain setiap laman + fallback {slug}.gosme.my", confirmed: true },
      { id: "editor", value: "Editor visual + bantuan AI & pustaka media", confirmed: true },
      { id: "stack", value: "Terbitan Edge Cloudflare + PayPal Live berulang", confirmed: true },
      { id: "support", value: "Polisi sifar pemadaman data & tempoh ihsan 7 hari", confirmed: true },
    ],
    cta: { label: "Mula Pelan Grow", intent: "start-free" },
  },
  {
    id: "professional",
    name: "Pro",
    nameStatus: "confirmed",
    badge: "Kapasiti Tinggi",
    price: {
      display: "RM99.90/bulan",
      monthlyAmount: 99.9,
      yearlyAmount: 999,
      confirmed: true,
      note: "Tahunan: RM999 (jimat 17%) · 2 tahun: RM1,800 · 3 tahun: RM2,500.",
    },
    quotas: [
      "15 kali AI Website Generation / bulan",
      "Sehingga 10 laman web aktif · sehingga 15 halaman",
      "60 gambar AI HD / bulan + pustaka peribadi",
    ],
    summary: "Untuk jenama aktif, pelbagai cawangan atau agensi kecil yang menguruskan banyak laman serentak.",
    features: [
      { id: "sites", value: "Sehingga 10 laman web aktif dalam satu akaun", confirmed: true },
      { id: "pages", value: "Sehingga 15 halaman bagi setiap laman web", confirmed: true },
      { id: "aiGenerate", value: "15 kali AI Website Generation setiap bulan", confirmed: true },
      { id: "aiImages", value: "60 gambar AI HD / bulan + simpanan pustaka peribadi", confirmed: true },
      { id: "domain", value: "Custom Domain untuk setiap laman + SSL automatik", confirmed: true },
      { id: "editor", value: "Semua ciri Grow + kawalan gaya & blok lanjutan", confirmed: true },
      { id: "stack", value: "Analitik pelawat lanjutan & integrasi WhatsApp bisnes", confirmed: true },
      { id: "support", value: "Sokongan keutamaan & semakan penerbitan pantas", confirmed: true },
    ],
    cta: { label: "Mula Pelan Pro", intent: "contact" },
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
      "Bilangan laman & halaman mengikut skop projek",
      "Reka bentuk khas bersama pasukan VividWorks",
      "Integrasi API, automasi & aliran khas",
    ],
    summary: "Pakej berperingkat untuk organisasi atau perniagaan yang perlukan integrasi sistem dan rekaan khas.",
    features: [
      { id: "sites", value: "Skop laman & sub-jenama tanpa had mengikut projek", confirmed: true },
      { id: "pages", value: "Struktur halaman & komponen khas", confirmed: true },
      { id: "aiGenerate", value: "Aliran janaan AI & templat eksklusif jenama", confirmed: true },
      { id: "aiImages", value: "Aset visual & produksi kandungan tersuai", confirmed: true },
      { id: "domain", value: "Pelbagai domain korporat & konfigurasi DNS dibantu", confirmed: true },
      { id: "editor", value: "Penyerahan sistem & latihan pasukan dalaman", confirmed: true },
      { id: "stack", value: "Integrasi API, CRM, pembayaran & automasi khas", confirmed: true },
      { id: "support", value: "Pengurus akaun dedikasi & sokongan SLA", confirmed: true },
    ],
    cta: { label: "Hubungi Kami", intent: "contact" },
  },
];

export const pricingDisclaimer =
  "Harga Starter, Grow dan Pro diselaraskan dengan katalog operasi (API langsung). Pelan Grow aktif melalui langganan PayPal Live di GOSME Studio. Elite ialah pakej custom mengikut skop projek.";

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
