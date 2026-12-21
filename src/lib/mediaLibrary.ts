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
  if (c.includes("makan") || c.includes("f&b") || c.includes("fnb") || c.includes("kafe") || c.includes("restoran")) {
    return "fnb";
  }
  if (c.includes("auto") || c.includes("aircond") || c.includes("bengkel") || c.includes("servis")) {
    return "automotive";
  }
  if (c.includes("cantik") || c.includes("spa") || c.includes("klinik") || c.includes("sihat") || c.includes("salon")) {
    return "beauty-wellness";
  }
  if (c.includes("foto") || c.includes("kreatif") || c.includes("studio") || c.includes("reka")) {
    return "photography";
  }
  if (c.includes("runcit") || c.includes("butik") || c.includes("kedai") || c.includes("fesyen")) {
    return "retail";
  }
  if (c.includes("profesional") || c.includes("konsultan") || c.includes("agensi") || c.includes("pendidikan")) {
    return "services";
  }
  return "general";
}

export function countSelectedAiSlots(slots: Record<MediaSlotId, boolean>): number {
  return MEDIA_SLOTS.reduce((total, slot) => (slots[slot.id] ? total + 1 : total), 0);
}
