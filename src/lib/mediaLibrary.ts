export type MediaSlotId = "hero" | "services" | "about";

export type MediaCategorySlug =
  | "fnb"
  | "automotive"
  | "beauty-wellness"
  | "photography"
  | "retail"
  | "services"
  | "general";

export type MediaSourceMode = "library" | "ai_generate";

export type MediaSelectionState = {
  mode: MediaSourceMode;
  categorySlug: MediaCategorySlug;
  selectedAssetIds: string[];
  aiSlots: Record<MediaSlotId, boolean>;
};

export const STARTER_MAX_AI_IMAGES = 3;
export const GROW_MAX_AI_IMAGES_PER_MONTH = 20;

export type PlanMediaTier = "starter" | "grow";

export const PLAN_MEDIA_CONFIG: Record<
  PlanMediaTier,
  { maxAiImages: number; periodLabel: string; modelTier: "budget" | "hq"; allowPrivateLibrary: boolean }
> = {
  starter: {
    maxAiImages: STARTER_MAX_AI_IMAGES,
    periodLabel: "sepanjang hayat",
    modelTier: "budget",
    allowPrivateLibrary: false,
  },
  grow: {
    maxAiImages: GROW_MAX_AI_IMAGES_PER_MONTH,
    periodLabel: "sebulan",
    modelTier: "hq",
    allowPrivateLibrary: true,
  },
};

export const MEDIA_SLOTS: { id: MediaSlotId; label: string; hint: string }[] = [
  {
    id: "hero",
    label: "Banner Utama (Hero)",
    hint: "Imej latar atau visual utama di bahagian atas laman.",
  },
  {
    id: "services",
    label: "Servis & Produk",
    hint: "Visual sokongan untuk memaparkan tawaran utama anda.",
  },
  {
    id: "about",
    label: "Tentang Kami",
    hint: "Gambar suasana perniagaan atau pasukan untuk bina kepercayaan.",
  },
];

export const MEDIA_CATEGORIES: { slug: MediaCategorySlug; label: string; r2Prefix: string }[] = [
  { slug: "fnb", label: "Makanan & Minuman", r2Prefix: "media-library/fnb/" },
  { slug: "automotive", label: "Automotif & Servis", r2Prefix: "media-library/automotive/" },
  { slug: "beauty-wellness", label: "Kecantikan & Kesihatan", r2Prefix: "media-library/beauty-wellness/" },
  { slug: "photography", label: "Fotografi & Kreatif", r2Prefix: "media-library/photography/" },
  { slug: "retail", label: "Runcit & Butik", r2Prefix: "media-library/retail/" },
  { slug: "services", label: "Perkhidmatan Profesional", r2Prefix: "media-library/services/" },
  { slug: "general", label: "Perniagaan Umum", r2Prefix: "media-library/general/" },
];

export function mapTemplateCategoryToMediaSlug(category?: string | null): MediaCategorySlug {
  const c = (category ?? "").toLowerCase();
  // Check exact/professional categories FIRST so "Servis Profesional" never hits the "servis" automotive rule.
  if (
    c.includes("profesional") ||
    c.includes("korporat") ||
    c.includes("guaman") ||
    c.includes("akaun") ||
    c.includes("konsultan") ||
    c.includes("agensi") ||
    c.includes("pendidikan") ||
    c.includes("latihan") ||
    c.includes("tuisyen") ||
    c.includes("servis-profesional") ||
    c.includes("pendidikan-latihan")
  ) {
    return "services";
  }
  if (
    c.includes("makan") ||
    c.includes("minum") ||
    c.includes("f&b") ||
    c.includes("fnb") ||
    c.includes("kafe") ||
    c.includes("restoran") ||
    c.includes("katering") ||
    c.includes("pertanian") ||
    c.includes("segar")
  ) {
    return "fnb";
  }
  if (
    c.includes("auto") ||
    c.includes("bengkel") ||
    c.includes("aircond") ||
    c.includes("rumah") ||
    c.includes("pembinaan") ||
    c.includes("hartanah") ||
    c.includes("servis rumah")
  ) {
    return "automotive";
  }
  if (
    c.includes("fesyen") ||
    c.includes("runcit") ||
    c.includes("butik") ||
    c.includes("kedai") ||
    c.includes("floris") ||
    c.includes("hadiah")
  ) {
    return "retail";
  }
  if (
    c.includes("cantik") ||
    c.includes("spa") ||
    c.includes("klinik") ||
    c.includes("sihat") ||
    c.includes("salon") ||
    c.includes("kecergasan") ||
    c.includes("sejahtera")
  ) {
    return "beauty-wellness";
  }
  if (
    c.includes("foto") ||
    c.includes("kreatif") ||
    c.includes("digital") ||
    c.includes("studio") ||
    c.includes("reka") ||
    c.includes("media")
  ) {
    return "photography";
  }
  return "general";
}

export function countSelectedAiSlots(slots: Record<MediaSlotId, boolean>): number {
  return MEDIA_SLOTS.reduce((total, slot) => (slots[slot.id] ? total + 1 : total), 0);
}
