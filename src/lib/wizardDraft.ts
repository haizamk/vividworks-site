import { getAuthSession } from "./authSession.ts";
import { generateSuggestedSlug } from "./slugHelper.ts";
import type { MediaSlotId, MediaSourceMode } from "./mediaLibrary.ts";

export const WIZARD_DRAFT_STORAGE_KEY = "vividworks.wizard.draft.v1";

export type WizardStepIndex = 0 | 1 | 2 | 3 | 4;

export type WizardStepMeta = {
  index: WizardStepIndex;
  number: number;
  shortLabel: string;
  title: string;
  subtitle: string;
};

export const WIZARD_STEPS: readonly WizardStepMeta[] = [
  {
    index: 0,
    number: 1,
    shortLabel: "Aktiviti Perniagaan",
    title: "Apakah aktiviti perniagaan kamu?",
    subtitle:
      "Pilih aktiviti utama perniagaan kamu. Ini membantu kami mencadangkan templat website yang paling sesuai, susun atur yang relevan dan kandungan permulaan mengikut jenis perniagaan kamu.",
  },
  {
    index: 1,
    number: 2,
    shortLabel: "Maklumat Perniagaan",
    title: "Ceritakan tentang perniagaan kamu",
    subtitle: "Maklumat ini membantu AI menghasilkan kandungan website yang tepat dan menarik.",
  },
  {
    index: 2,
    number: 3,
    shortLabel: "Hubungan & WhatsApp",
    title: "Hubungan, WhatsApp & Kandungan Website",
    subtitle: "Tetapkan cara pelanggan menghubungi kamu dan kandungan yang ingin dipaparkan.",
  },
  {
    index: 3,
    number: 4,
    shortLabel: "Reka Bentuk Website",
    title: "Reka Bentuk Website",
    subtitle: "Pilih templat industri, tema warna, tipografi, gaya butang dan seksyen laman.",
  },
  {
    index: 4,
    number: 5,
    shortLabel: "Semakan & Jana",
    title: "Semakan & Jana Website",
    subtitle: "Semak semua maklumat dan pratonton sebelum menjana website anda dengan AI.",
  },
] as const;

export type WizardCategoryIconKey =
  | "utensils"
  | "shopping-cart"
  | "hanger"
  | "briefcase"
  | "heart-pulse"
  | "graduation-cap"
  | "plane"
  | "home"
  | "car"
  | "code"
  | "sprout"
  | "user"
  | "other";

export type WizardBusinessCategory = {
  id: string;
  name: string;
  description: string;
  icon: WizardCategoryIconKey;
  recommendedTemplateId: string;
  businessCategorySlug: string;
  keywords: string;
  sampleEyebrow: string;
  sampleTitle: string;
  sampleTagline: string;
  sampleCta: string;
  sampleSectionTitle: string;
  sampleItems: readonly [string, string, string];
  isOther?: boolean;
};

/**
 * 12 kad aktiviti perniagaan mengikut mockup rasmi,
 * dipetakan kepada templat & businessCategorySlug dalam `shared/template-registry.json`.
 */
export const WIZARD_BUSINESS_CATEGORIES: readonly WizardBusinessCategory[] = [
  {
    id: "makanan-minuman",
    name: "Makanan & Minuman",
    description: "Restoran, kafe, katering, bakeri, makanan ringan",
    icon: "utensils",
    recommendedTemplateId: "rasa-express",
    businessCategorySlug: "food_beverage",
    keywords: "restoran kafe katering bakeri makanan minuman warung f&b",
    sampleEyebrow: "RESTORAN & KATERING",
    sampleTitle: "Dapur Warisan Selera",
    sampleTagline: "Masakan tradisi Melayu asli dengan rasa yang mengimbau nostalgia.",
    sampleCta: "Tempah via WhatsApp",
    sampleSectionTitle: "Menu Pilihan Kami",
    sampleItems: ["Nasi Ayam Berempah", "Mee Goreng Mamak", "Set Nasi Lemak"],
  },
  {
    id: "kedai-runcit",
    name: "Kedai & Runcit",
    description: "Kedai runcit, mini market, barangan harian",
    icon: "shopping-cart",
    recommendedTemplateId: "retail-avenue",
    businessCategorySlug: "retail_commerce",
    keywords: "kedai runcit mini market barangan harian pasar jualan",
    sampleEyebrow: "KEDAI RUNCIT MODEN",
    sampleTitle: "Pasar Mini Harmoni",
    sampleTagline: "Barangan keperluan harian segar dengan penghantaran terus ke pintu rumah.",
    sampleCta: "Pesan via WhatsApp",
    sampleSectionTitle: "Produk Terlaris",
    sampleItems: ["Pek Beras & Dapur", "Hasil Tani Segar", "Barangan Harian"],
  },
  {
    id: "fesyen-kecantikan",
    name: "Fesyen & Kecantikan",
    description: "Butik pakaian, hijab, kosmetik, spa dan salun",
    icon: "hanger",
    recommendedTemplateId: "maison-elegance",
    businessCategorySlug: "luxury_boutique",
    keywords: "fesyen butik pakaian hijab tudung kosmetik spa salun kecantikan",
    sampleEyebrow: "BUTIK & KECANTIKAN",
    sampleTitle: "Butik Seri Anggun",
    sampleTagline: "Koleksi busana muslimah eksklusif dan penjagaan diri moden.",
    sampleCta: "Tempah Slot / Beli",
    sampleSectionTitle: "Koleksi Pilihan",
    sampleItems: ["Kurung Moden Silk", "Shawl Chiffon Premium", "Rawatan Wajah Spa"],
  },
  {
    id: "servis-profesional",
    name: "Servis Profesional",
    description: "Perundingan, akauntan, IT, servis korporat",
    icon: "briefcase",
    recommendedTemplateId: "prestige-advisory",
    businessCategorySlug: "professional_services",
    keywords: "perundingan konsultan akauntan it servis korporat guaman",
    sampleEyebrow: "FIRMA PERUNDINGAN",
    sampleTitle: "Studio Senja Konsult",
    sampleTagline: "Penyelesaian strategik, perakaunan dan khidmat nasihat perniagaan PKS.",
    sampleCta: "Jadual Konsultasi",
    sampleSectionTitle: "Perkhidmatan Utama",
    sampleItems: ["Audit & Akaun PKS", "Penasihat Cukai", "Strategi Perniagaan"],
  },
  {
    id: "kesihatan-kesejahteraan",
    name: "Kesihatan & Kesejahteraan",
    description: "Klinik, farmasi, fisioterapi, kesihatan dan kecergasan",
    icon: "heart-pulse",
    recommendedTemplateId: "vitalcare",
    businessCategorySlug: "healthcare_clinic",
    keywords: "klinik farmasi fisioterapi kesihatan kecergasan gim doktor",
    sampleEyebrow: "KLINIK & RAWATAN",
    sampleTitle: "Klinik Mesra Damai",
    sampleTagline: "Penjagaan kesihatan keluarga yang tenang, telus dan profesional.",
    sampleCta: "Buat Temujanji",
    sampleSectionTitle: "Rawatan & Servis",
    sampleItems: ["Konsultasi Doktor", "Saringan Kesihatan", "Fisioterapi Keluarga"],
  },
  {
    id: "pendidikan-latihan",
    name: "Pendidikan & Latihan",
    description: "Pusat tuisyen, kursus, latihan kemahiran",
    icon: "graduation-cap",
    recommendedTemplateId: "edusphere",
    businessCategorySlug: "education_tuition",
    keywords: "tuisyen kursus latihan kemahiran sekolah akademi tadika pendidikan",
    sampleEyebrow: "AKADEMI & TUISYEN",
    sampleTitle: "Akademi Cerdas Bestari",
    sampleTagline: "Bimbingan berfokus dan kelas kemahiran untuk pelajar serta profesional.",
    sampleCta: "Daftar Kelas",
    sampleSectionTitle: "Program Ditawarkan",
    sampleItems: ["Tuisyen SPM Intensif", "Kelas Bahasa Inggeris", "Bengkel Kemahiran"],
  },
  {
    id: "pelancongan-penginapan",
    name: "Pelancongan & Penginapan",
    description: "Agensi pelancongan, homestay, chalet, hotel",
    icon: "plane",
    recommendedTemplateId: "wanderlust",
    businessCategorySlug: "hospitality_homestay",
    keywords: "pelancongan homestay chalet hotel resort percutian agensi",
    sampleEyebrow: "HOMESTAY & RESORT",
    sampleTitle: "Villa Bayu Damai",
    sampleTagline: "Penginapan selesa dengan suasana alam semula jadi untuk percutian keluarga.",
    sampleCta: "Semak Kekosongan",
    sampleSectionTitle: "Pilihan Penginapan",
    sampleItems: ["Villa Keluarga 3 Bilik", "Chalet Tepi Pantai", "Pakej Hari Keluarga"],
  },
  {
    id: "rumah-pembinaan",
    name: "Rumah & Pembinaan",
    description: "Kontraktor, renovasi, dekorasi kediaman, hartanah",
    icon: "home",
    recommendedTemplateId: "archiform",
    businessCategorySlug: "home_services",
    keywords: "kontraktor renovasi dekorasi rumah pembinaan hartanah aircond baiki",
    sampleEyebrow: "SERVIS & RENOVASI",
    sampleTitle: "Bina Indah Kontraktor",
    sampleTagline: "Ubah suai kediaman, pendawaian dan servis penyelenggaraan berkualiti tinggi.",
    sampleCta: "Minta Sebut Harga",
    sampleSectionTitle: "Kepakaran Kami",
    sampleItems: ["Renovasi Dapur", "Servis Aircond & Paip", "Dekorasi Dalaman"],
  },
  {
    id: "automotif",
    name: "Automotif",
    description: "Bengkel, servis kenderaan, aksesori, sewaan",
    icon: "car",
    recommendedTemplateId: "autoworks-pro",
    businessCategorySlug: "automotive_workshop",
    keywords: "bengkel servis kereta motor aksesori sewaan automotif tayar pembaikan enjin aircond brek",
    sampleEyebrow: "BENGKEL & SERVIS",
    sampleTitle: "AutoWorks Pro",
    sampleTagline: "Pemeriksaan enjin, servis berkala dan pembaikan kenderaan yang jujur.",
    sampleCta: "Tempah Servis",
    sampleSectionTitle: "Servis Kenderaan",
    sampleItems: ["Servis Minyak Enjin", "Tukar Tayar & Bateri", "Diagnostik Komputer"],
  },
  {
    id: "kreatif-digital",
    name: "Kreatif & Digital",
    description: "Reka bentuk, percetakan, media, pemasaran digital",
    icon: "code",
    recommendedTemplateId: "pixelcraft",
    businessCategorySlug: "digital_agency",
    keywords: "kreatif digital reka bentuk percetakan media pemasaran it web",
    sampleEyebrow: "AGENSI KREATIF",
    sampleTitle: "Nadi Kreatif Studio",
    sampleTagline: "Rekaan jenama, percetakan korporat dan strategi pemasaran digital berkesan.",
    sampleCta: "Bincang Projek",
    sampleSectionTitle: "Karya & Servis",
    sampleItems: ["Identiti Jenama", "Percetakan Korporat", "Kempen Media Sosial"],
  },
  {
    id: "pertanian-makanan-segar",
    name: "Pertanian & Makanan Segar",
    description: "Ladang, ternakan, hasil segar, produk berasaskan pertanian",
    icon: "sprout",
    recommendedTemplateId: "freshharvest",
    businessCategorySlug: "food_beverage",
    keywords: "pertanian ladang ternakan hasil segar sayur buah ikan segar",
    sampleEyebrow: "HASIL LADANG SEGAR",
    sampleTitle: "Agro Segar Hijau",
    sampleTagline: "Bekalan hasil tani dan ternakan segar terus dari ladang ke meja anda.",
    sampleCta: "Tempah Bekalan",
    sampleSectionTitle: "Hasil Pilihan",
    sampleItems: ["Sayuran Organik", "Buah-buahan Tempatan", "Produk Tani Segar"],
  },
  {
    id: "website-peribadi",
    name: "Website Peribadi",
    description: "Resume/CV, portfolio, profil individu, freelancer, blog, perkahwinan",
    icon: "user",
    recommendedTemplateId: "professional-resume",
    businessCategorySlug: "personal_brand",
    keywords: "website peribadi resume cv portfolio profil individu freelancer blog jurugambar artis personal brand perkahwinan wedding",
    sampleEyebrow: "PROFIL PERIBADI",
    sampleTitle: "Nama & Jenama Anda",
    sampleTagline: "Tonjolkan pengalaman, portfolio dan hasil karya terbaik anda secara profesional.",
    sampleCta: "Hubungi Saya",
    sampleSectionTitle: "Karya & Kepakaran",
    sampleItems: ["Portfolio Pilihan", "Pengalaman & CV", "Khidmat & Tempahan"],
  },
  {
    id: "lain-lain",
    name: "Lain-lain",
    description: "Aktiviti perniagaan lain yang tidak tersenarai",
    icon: "other",
    recommendedTemplateId: "nova-business",
    businessCategorySlug: "general_business",
    keywords: "lain-lain tidak pasti ngo persatuan komuniti khas umum",
    sampleEyebrow: "PERNIAGAAN KHAS",
    sampleTitle: "Perniagaan Pilihan Anda",
    sampleTagline: "Laman web profesional yang disesuaikan mengikut keunikan aktiviti anda.",
    sampleCta: "Hubungi Kami",
    sampleSectionTitle: "Tawaran Utama",
    sampleItems: ["Perkhidmatan Utama", "Pakej Istimewa", "Khidmat Pelanggan"],
    isOther: true,
  },
] as const;

export function findCategoryByName(name: string): WizardBusinessCategory | undefined {
  return WIZARD_BUSINESS_CATEGORIES.find((c) => c.name === name);
}

export function findTemplateForCategory(categoryName: string): string {
  return findCategoryByName(categoryName)?.recommendedTemplateId ?? "nova-business";
}

export type WizardColorThemeId = "emerald" | "ocean" | "navy" | "earth" | "purple";

export const WIZARD_COLOR_THEMES: readonly {
  id: WizardColorThemeId;
  name: string;
  hex: string;
  accentHex: string;
  bgHex: string;
  textHex: string;
  isDarkSurface?: boolean;
  description: string;
}[] = [
  {
    id: "emerald",
    name: "GOSME Emerald",
    hex: "#0B7A5C",
    accentHex: "#059669",
    bgHex: "#F5F4F0",
    textHex: "#18181B",
    description: "Segar, dipercayai & profesional",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    hex: "#1B4FD8",
    accentHex: "#2563EB",
    bgHex: "#F8FAFC",
    textHex: "#0F172A",
    description: "Moden, korporat & meyakinkan",
  },
  {
    id: "navy",
    name: "Luxury Dark",
    hex: "#0F172A",
    accentHex: "#D97706",
    bgHex: "#111827",
    textHex: "#F9FAFB",
    isDarkSurface: true,
    description: "Eksklusif, kemas & berwibawa",
  },
  {
    id: "earth",
    name: "Warm Earth",
    hex: "#B45309",
    accentHex: "#0B7A5C",
    bgHex: "#FAF7F2",
    textHex: "#1C1917",
    description: "Artisanal, mesra & bertenaga",
  },
  {
    id: "purple",
    name: "Creative Purple",
    hex: "#6D28D9",
    accentHex: "#EC4899",
    bgHex: "#FAF5FF",
    textHex: "#1E1B4B",
    description: "Kreatif, unik & menonjol",
  },
] as const;

export type WizardFontStyleId = "modern" | "elegant" | "classic" | "friendly";

export const WIZARD_FONT_STYLES: readonly {
  id: WizardFontStyleId;
  name: string;
  fontNames: string;
  subtitle: string;
  fontClass: string;
  fontFamily: string;
  sampleText: string;
}[] = [
  {
    id: "modern",
    name: "Moden",
    fontNames: "Inter / Poppins",
    subtitle: "Sans Serif · Moden & kemas",
    fontClass: "font-sans",
    fontFamily: "'Poppins', 'Inter', system-ui, sans-serif",
    sampleText: "GOSME — Bina Website Profesional",
  },
  {
    id: "elegant",
    name: "Elegan",
    fontNames: "Playfair Display / Lora",
    subtitle: "Serif · Elegan & bergaya",
    fontClass: "font-serif",
    fontFamily: "'Playfair Display', 'Lora', Georgia, serif",
    sampleText: "GOSME — Bina Website Profesional",
  },
  {
    id: "classic",
    name: "Klasik",
    fontNames: "Times New Roman",
    subtitle: "Serif · Klasik & profesional",
    fontClass: "font-serif",
    fontFamily: "'Times New Roman', Times, Georgia, serif",
    sampleText: "GOSME — Bina Website Profesional",
  },
  {
    id: "friendly",
    name: "Mesra",
    fontNames: "Nunito / Open Sans",
    subtitle: "Sans Serif · Ringkas & selesa",
    fontClass: "font-sans",
    fontFamily: "'Nunito', 'Open Sans', system-ui, sans-serif",
    sampleText: "GOSME — Bina Website Profesional",
  },
] as const;

export type WizardVisualStyleId = "minimal" | "professional" | "creative" | "premium";

export const WIZARD_VISUAL_STYLES: readonly {
  id: WizardVisualStyleId;
  label: string;
}[] = [
  { id: "minimal", label: "Minimal" },
  { id: "professional", label: "Profesional" },
  { id: "creative", label: "Kreatif" },
  { id: "premium", label: "Premium" },
] as const;

export type WizardButtonShapeId = "rounded" | "soft" | "square";

export const WIZARD_BUTTON_SHAPES: readonly {
  id: WizardButtonShapeId;
  label: string;
  radiusClass: string;
}[] = [
  { id: "rounded", label: "Rounded", radiusClass: "rounded-full" },
  { id: "soft", label: "Soft Rounded", radiusClass: "rounded-xl" },
  { id: "square", label: "Square", radiusClass: "rounded-md" },
] as const;

export type WizardHeaderAlignmentId = "left" | "center" | "compact";

export const WIZARD_HEADER_ALIGNMENTS: readonly {
  id: WizardHeaderAlignmentId;
  label: string;
}[] = [
  { id: "left", label: "Kiri" },
  { id: "center", label: "Tengah" },
  { id: "compact", label: "Padat" },
] as const;

export type WizardSectionId =
  | "hero"
  | "about"
  | "products"
  | "benefits"
  | "gallery"
  | "faq"
  | "contact"
  | "location";

export const WIZARD_SECTION_OPTIONS: readonly {
  id: WizardSectionId;
  label: string;
  description: string;
}[] = [
  { id: "hero", label: "Hero / Banner Utama", description: "Tajuk utama, penerangan ringkas & butang CTA" },
  { id: "about", label: "Tentang Kami", description: "Kisah perniagaan & kepercayaan pelanggan" },
  { id: "products", label: "Produk / Perkhidmatan", description: "Senarai produk atau perkhidmatan utama" },
  { id: "benefits", label: "Kelebihan Perniagaan", description: "Sebab utama pelanggan memilih perniagaan anda" },
  { id: "gallery", label: "Galeri", description: "Paparan visual & gambar pilihan" },
  { id: "faq", label: "FAQ", description: "Jawapan pantas untuk soalan lazim pelanggan" },
  { id: "contact", label: "Hubungi Kami", description: "Maklumat telefon, e-mel, waktu operasi & WhatsApp" },
  { id: "location", label: "Lokasi / Peta", description: "Alamat kawasan perniagaan & panduan lokasi" },
] as const;

export type TemplateRecommendationCandidate = {
  id: string;
  name: string;
  category: string;
  activityCategoryId?: string | null;
  businessCategorySlug: string;
  description: string;
  flagship?: boolean;
  isLegacy?: boolean;
  styleHint?: string;
};

const VERSATILE_FALLBACK_IDS = new Set([
  "rasa-express",
  "sajian-signature",
  "retail-avenue",
  "maison-elegance",
  "prestige-advisory",
  "nova-business",
  "pixelcraft",
]);

/**
 * Resolve any saved/requested template ID against the currently selectable active catalogue.
 * Handles Stage B cutover gracefully: stale legacy drafts map to `replacedBy` or first active template.
 */
export function resolveSelectableTemplateId(
  candidateId: string | null | undefined,
  selectableCatalogue: readonly { id: string }[],
  replacementMap: Readonly<Record<string, string>> = {},
  fallbackId?: string,
): string {
  const validIds = new Set(selectableCatalogue.map((t) => t.id));
  if (candidateId && validIds.has(candidateId)) {
    return candidateId;
  }
  if (candidateId) {
    const replacement = replacementMap[candidateId];
    if (replacement && validIds.has(replacement)) {
      return replacement;
    }
  }
  if (fallbackId && validIds.has(fallbackId)) {
    return fallbackId;
  }
  return selectableCatalogue[0]?.id ?? "rasa-express";
}

/**
 * Mengembalikan tepat `limit` templat terbaik daripada katalog aktif semasa (`templates.ts`).
 * Apabila templat baharu ditambah ke `shared/template-registry.json`, ia dinilai secara automatik.
 */
export function recommendTemplatesForActivity<T extends TemplateRecommendationCandidate>(
  categoryName: string,
  customCategory: string,
  catalogue: readonly T[],
  limit = 5,
): T[] {
  const categoryObj = findCategoryByName(categoryName);
  const targetActivityId = categoryObj?.id ?? null;
  const targetSlug = categoryObj?.businessCategorySlug ?? "general_business";
  const recommendedId = categoryObj?.recommendedTemplateId ?? "nova-business";
  const queryTokens = `${categoryObj?.keywords ?? ""} ${categoryName} ${customCategory}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);

  const scored = catalogue.map((tpl, index) => {
    let score = 0;
    if (tpl.id === recommendedId) score += 1200;
    if (targetActivityId && tpl.activityCategoryId === targetActivityId) score += 600;
    if (tpl.flagship) score += 150;
    if (tpl.businessCategorySlug === targetSlug) score += 500;
    if (tpl.isLegacy === false) score += 60;

    const haystack = `${tpl.name} ${tpl.category} ${tpl.description} ${tpl.styleHint ?? ""}`.toLowerCase();
    for (const token of queryTokens) {
      if (haystack.includes(token)) {
        score += 100;
      }
    }

    if (VERSATILE_FALLBACK_IDS.has(tpl.id)) {
      score += 20;
    }

    return { tpl, score, index };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((item) => item.tpl);
}

export type WizardProductItem = {
  id: string;
  name: string;
  description: string;
  imageAssetKey?: string | null;
  imageFileName?: string | null;
};

export function validateWhatsappPhone(phone: string): { valid: boolean; error?: string } {
  const trimmed = phone.trim();
  if (!trimmed) {
    return { valid: false, error: "Sila masukkan nombor WhatsApp perniagaan anda." };
  }
  if (!/^[+\d\s()-]{8,20}$/.test(trimmed)) {
    return {
      valid: false,
      error: "Format nombor WhatsApp tidak sah. Gunakan nombor seperti +60 12-345 6789.",
    };
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) {
    return {
      valid: false,
      error: "Nombor WhatsApp mesti mempunyai antara 9 hingga 15 digit.",
    };
  }
  return { valid: true };
}

export type WizardDraftState = {
  step: WizardStepIndex;
  ownerEmail?: string;
  // Step 1: Aktiviti Perniagaan
  businessCategory: string;
  customCategory: string;
  // Step 2: Maklumat Perniagaan
  businessName: string;
  slug: string;
  isSlugManuallyEdited: boolean;
  showLogo: boolean;
  noLogo: boolean;
  logoAssetKey: string | null;
  logoDataUrl: string | null;
  logoFileName: string | null;
  tagline: string;
  servicesSummary: string;
  sellingPoints: string[];
  location: string;
  // Step 3: Hubungan & WhatsApp
  contactEmail: string;
  officePhone: string;
  operatingHours: string;
  whatsappPhone: string;
  whatsappOrderEnabled: boolean;
  ctaButtonText: string;
  products: WizardProductItem[];
  mediaMode: MediaSourceMode;
  aiImageSlots: Record<MediaSlotId, boolean>;
  aiImageCount: number;
  // Step 4: Reka Bentuk Website
  templateId: string;
  colorTheme: WizardColorThemeId;
  fontStyle: WizardFontStyleId;
  visualStyle: WizardVisualStyleId;
  buttonShape: WizardButtonShapeId;
  headerAlignment: WizardHeaderAlignmentId;
  sections: Record<WizardSectionId, boolean>;
  updatedAt: string;
};

export function createDefaultWizardDraft(initialTemplateId = "food-restaurant"): WizardDraftState {
  const defaultBusiness = "Dapur Warisan Selera";
  return {
    step: 0,
    businessCategory: "",
    customCategory: "",
    businessName: defaultBusiness,
    slug: generateSuggestedSlug(defaultBusiness),
    isSlugManuallyEdited: false,
    showLogo: false,
    noLogo: false,
    logoAssetKey: null,
    logoDataUrl: null,
    logoFileName: null,
    tagline: "",
    servicesSummary: "",
    sellingPoints: [],
    location: "",
    contactEmail: "nama@perniagaan.com",
    officePhone: "+60 12-345 6789",
    operatingHours: "Isnin – Sabtu, 9.00 pagi – 6.00 petang",
    whatsappPhone: "+60 12-345 6789",
    whatsappOrderEnabled: true,
    ctaButtonText: "Tempah via WhatsApp",
    products: [
      { id: "prod-1", name: "Nasi Ayam Berempah", description: "Hidangan nasi ayam berempah dengan sambal istimewa." },
      { id: "prod-2", name: "Mee Goreng Mamak", description: "Mee goreng mamak original dengan rasa yang memikat." },
      { id: "prod-3", name: "Set Nasi Lemak", description: "Nasi lemak lengkap dengan sambal, telur dan ayam goreng." },
    ],
    mediaMode: "library",
    aiImageSlots: {
      hero: true,
      services: true,
      about: true,
    },
    aiImageCount: 2,
    templateId: initialTemplateId,
    colorTheme: "emerald",
    fontStyle: "modern",
    visualStyle: "professional",
    buttonShape: "soft",
    headerAlignment: "left",
    sections: {
      hero: true,
      about: true,
      products: true,
      benefits: true,
      gallery: true,
      faq: true,
      contact: true,
      location: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function readWizardDraft(): WizardDraftState | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(WIZARD_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WizardDraftState>;
    if (typeof parsed.businessName !== "string" || typeof parsed.slug !== "string") {
      return null;
    }
    const currentEmail = getAuthSession()?.email?.trim().toLowerCase() || null;
    const draftOwnerEmail =
      typeof parsed.ownerEmail === "string" && parsed.ownerEmail.trim().length > 0
        ? parsed.ownerEmail.trim().toLowerCase()
        : null;
    if (currentEmail && draftOwnerEmail && draftOwnerEmail !== currentEmail) {
      window.localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
      return null;
    }
    const base = createDefaultWizardDraft(
      typeof parsed.templateId === "string" ? parsed.templateId : "food-restaurant",
    );
    return {
      ...base,
      ...parsed,
      sections: { ...base.sections, ...(parsed.sections ?? {}) },
      aiImageSlots: { ...base.aiImageSlots, ...(parsed.aiImageSlots ?? {}) },
      aiImageCount:
        typeof parsed.aiImageCount === "number" && Number.isFinite(parsed.aiImageCount)
          ? Math.min(6, Math.max(1, Math.round(parsed.aiImageCount)))
          : base.aiImageCount,
      sellingPoints: Array.isArray(parsed.sellingPoints) ? parsed.sellingPoints.slice(0, 5) : base.sellingPoints,
      products: Array.isArray(parsed.products) ? parsed.products.slice(0, 10) : base.products,
    };
  } catch {
    return null;
  }
}

export function writeWizardDraft(draft: WizardDraftState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const ownerEmail = getAuthSession()?.email?.trim().toLowerCase() || draft.ownerEmail;
    window.localStorage.setItem(
      WIZARD_DRAFT_STORAGE_KEY,
      JSON.stringify({
        ...draft,
        ...(ownerEmail ? { ownerEmail } : {}),
        updatedAt: new Date().toISOString(),
      }),
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearWizardDraft(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function mapPlanCodeToPackage(planCode?: string | null): "free" | "grow" | "pro" | "elite" {
  const normalized = (planCode ?? "starter").trim().toLowerCase();
  if (normalized === "grow") return "grow";
  if (normalized === "pro" || normalized === "professional") return "pro";
  if (normalized === "elite" || normalized === "business") return "elite";
  return "free";
}

export const MAX_GENERATION_DESCRIPTION_CHARS = 4000;

/**
 * Membina konteks berstruktur deterministik untuk `business.description` W1 tanpa memotong secara senyap.
 * Nota: Kaedah ini menghantar konteks kepada W1 tetapi bukan penyimpanan berstruktur kekal bagi semua produk/profil.
 */
export function buildGenerationDescriptionFull(
  draft: WizardDraftState,
  templateName: string,
  templateCategory: string,
): string {
  const colorTheme = WIZARD_COLOR_THEMES.find((item) => item.id === draft.colorTheme);
  const fontStyle = WIZARD_FONT_STYLES.find((item) => item.id === draft.fontStyle);
  const visualStyle = WIZARD_VISUAL_STYLES.find((item) => item.id === draft.visualStyle);
  const buttonShape = WIZARD_BUTTON_SHAPES.find((item) => item.id === draft.buttonShape);
  const headerAlign = WIZARD_HEADER_ALIGNMENTS.find((item) => item.id === draft.headerAlignment);
  const activeSections = WIZARD_SECTION_OPTIONS.filter((s) => draft.sections[s.id]).map((s) => s.label);
  const productSummary = draft.products
    .filter((p) => p.name.trim().length > 0)
    .map((p) => (p.description.trim() ? `${p.name.trim()} (${p.description.trim()})` : p.name.trim()))
    .join("; ");
  const pointsSummary = draft.sellingPoints.map((p) => p.trim()).filter(Boolean).join("; ");
  const resolvedCategory =
    draft.businessCategory === "Lain-lain" && draft.customCategory.trim()
      ? `Lain-lain (${draft.customCategory.trim()})`
      : draft.businessCategory;
  const mediaLabel = draft.mediaMode === "ai_generate" ? "Jana imej AI" : "Imej kategori";

  const parts = [
    resolvedCategory ? `Kategori: ${resolvedCategory}` : "",
    draft.tagline.trim() ? `Tagline: ${draft.tagline.trim()}` : "",
    draft.servicesSummary.trim(),
    pointsSummary ? `Kelebihan Utama: ${pointsSummary}` : "",
    productSummary ? `Produk/Perkhidmatan: ${productSummary}` : "",
    draft.location.trim() ? `Lokasi: ${draft.location.trim()}` : "",
    draft.operatingHours.trim() ? `Waktu Operasi: ${draft.operatingHours.trim()}` : "",
    draft.contactEmail.trim() ? `E-mel: ${draft.contactEmail.trim()}` : "",
    draft.officePhone.trim() ? `Telefon: ${draft.officePhone.trim()}` : "",
    draft.whatsappOrderEnabled
      ? `WhatsApp: ${draft.whatsappPhone.trim()} (Aktif, CTA: "${draft.ctaButtonText.trim() || "Tempah via WhatsApp"}")`
      : "WhatsApp: Tidak diaktifkan",
    `Reka Bentuk: Templat ${templateName} (${templateCategory}), Tema Warna ${colorTheme?.name ?? "GOSME Emerald"}, Font ${fontStyle?.name ?? "Moden"} (${fontStyle?.fontNames ?? "Inter / Poppins"}), Gaya Visual ${visualStyle?.label ?? draft.visualStyle}, Butang CTA ${buttonShape?.label ?? draft.buttonShape}, Logo Header ${headerAlign?.label ?? draft.headerAlignment}, Sumber Media ${mediaLabel}`,
    activeSections.length > 0 ? `Seksyen: ${activeSections.join(", ")}` : "",
    `Cadangan Subdomain: ${draft.slug.trim().toLowerCase()}.gosme.my`,
  ];

  return parts.filter(Boolean).join(". ");
}

export function buildGenerationDescription(
  draft: WizardDraftState,
  templateName: string,
  templateCategory: string,
): string {
  return buildGenerationDescriptionFull(draft, templateName, templateCategory).slice(
    0,
    MAX_GENERATION_DESCRIPTION_CHARS,
  );
}

export type WizardAiImageSpec = {
  assetId: string;
  slotLabel: string;
  aspectRatio: "16:9" | "1:1" | "3:2";
  promptEn: string;
};

/**
 * Builds up to 6 deterministic English image-generation specs grounded in the customer's business info.
 * Zero text/watermark instructions are enforced to keep generated visuals clean across all templates.
 */
export function buildWizardAiImageSpecs(
  draft: WizardDraftState,
  requestedCount: number,
): WizardAiImageSpec[] {
  const count = Math.min(6, Math.max(0, Math.floor(requestedCount)));
  if (count === 0) return [];

  const category =
    draft.businessCategory === "Lain-lain" && draft.customCategory.trim()
      ? draft.customCategory.trim()
      : draft.businessCategory.trim() || "modern local business";
  const businessName = draft.businessName.trim() || "Malaysian business";
  const location = draft.location.trim() || "Malaysia";
  const summary = draft.servicesSummary.trim().slice(0, 220);
  const styleLabel = draft.visualStyle || "modern";
  const products = draft.products
    .filter((p) => p.name.trim().length > 0)
    .slice(0, 3);

  const clampPrompt = (text: string): string => text.replace(/\s+/g, " ").trim().slice(0, 950);

  const candidates: WizardAiImageSpec[] = [
    {
      assetId: "wizard-hero",
      slotLabel: "Hero",
      aspectRatio: "16:9",
      promptEn: clampPrompt(
        `Professional editorial wide hero photograph for ${businessName}, a ${category} business in ${location}. ${summary}. Aesthetic: ${styleLabel}, natural warm lighting, crisp depth of field, authentic Southeast Asian setting, ultra clean composition, no text, no logos, no watermark.`,
      ),
    },
    {
      assetId: "wizard-about",
      slotLabel: "Tentang Kami",
      aspectRatio: "16:9",
      promptEn: clampPrompt(
        `Warm behind-the-scenes editorial photograph representing the team, craft, and workspace of ${businessName} (${category}) in ${location}. Aesthetic: ${styleLabel}, inviting atmosphere, realistic photography, high detail, no text, no logos, no watermark.`,
      ),
    },
    {
      assetId: "wizard-item-1",
      slotLabel: products[0]?.name.trim() ? `Produk: ${products[0].name.trim()}` : "Produk 1",
      aspectRatio: "1:1",
      promptEn: clampPrompt(
        `Commercial square photograph showcasing ${products[0]?.name.trim() || `signature offering of ${category}`}${products[0]?.description.trim() ? ` (${products[0].description.trim().slice(0, 120)})` : ""} for ${businessName}. Clean studio-natural lighting, refined ${styleLabel} aesthetic, sharp focus, no text, no labels, no watermark.`,
      ),
    },
    {
      assetId: "wizard-item-2",
      slotLabel: products[1]?.name.trim() ? `Produk: ${products[1].name.trim()}` : "Produk 2",
      aspectRatio: "1:1",
      promptEn: clampPrompt(
        `Commercial square photograph showcasing ${products[1]?.name.trim() || `popular service of ${category}`}${products[1]?.description.trim() ? ` (${products[1].description.trim().slice(0, 120)})` : ""} for ${businessName}. Clean natural lighting, refined ${styleLabel} aesthetic, sharp focus, no text, no labels, no watermark.`,
      ),
    },
    {
      assetId: "wizard-item-3",
      slotLabel: products[2]?.name.trim() ? `Produk: ${products[2].name.trim()}` : "Produk 3",
      aspectRatio: "1:1",
      promptEn: clampPrompt(
        `Commercial square photograph showcasing ${products[2]?.name.trim() || `featured package of ${category}`}${products[2]?.description.trim() ? ` (${products[2].description.trim().slice(0, 120)})` : ""} for ${businessName}. Clean natural lighting, refined ${styleLabel} aesthetic, sharp focus, no text, no labels, no watermark.`,
      ),
    },
    {
      assetId: "wizard-gallery-1",
      slotLabel: "Galeri",
      aspectRatio: "3:2",
      promptEn: clampPrompt(
        `Lifestyle gallery photograph highlighting the customer experience and quality details of ${businessName} (${category}) in ${location}. Natural daylight, cohesive ${styleLabel} editorial mood, realistic photography, no text, no logos, no watermark.`,
      ),
    },
  ];

  return candidates.slice(0, count);
}
