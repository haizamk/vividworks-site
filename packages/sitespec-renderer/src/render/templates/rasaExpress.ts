/**
 * Dedicated renderer for GOSME WhatsApp Food Ordering Template — Rasa Express (`rasa-express` v1.0).
 *
 * Strictly isolated from `Sajian Signature` (`ss-*`) and `Rasa & Table` (`rt-*`):
 *   - Unique CSS prefix: `re-*` and custom properties `--re-*`
 *   - Registered via `catalogRegistry.ts` (`engine.ts`, `sajianSignature.ts`, `rasaTable.ts` untouched)
 *   - Dedicated media directory: `/templates/media/rasa-express/`
 *   - ZERO backend, ZERO database, ZERO login, ZERO table reservation, ZERO server payment gateway
 *
 * Visual reference: Owner-approved Master Mockup Rasa Express v1.0.
 * Design tokens (WCAG AA compliant):
 *   - Deep Olive:       #2B3E23 (darker footer #23331C — 12.1:1 with white)
 *   - Terracotta:       #9A3B1E (hover #7C2D12, active #63220D — 6.9:1 with white)
 *   - Warm Cream:       #FAF6F0 (header #FFFDF9, cards #FFFFFF, soft sand #F2ECE2)
 *   - Ink / Muted:      #22301D / #556151 (≥5.5:1 on cream & white)
 *   - Display Font:     Playfair Display (600, 700, italic 500)
 *   - Body & UI Font:   Plus Jakarta Sans (400, 500, 600, 700, 800)
 */
import { businessDisplayName } from "../../contact/resolver.js";
import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type {
  ProjectContactProfile,
  RenderContext,
  SiteSpecItem,
  SiteSpecPage,
  SiteSpecSection,
  SiteSpecSeo,
  SiteSpecV11,
} from "../../types.js";
import { ICON_MENU_SVG, escapeLinkHref, safeHex } from "./sharedHelpers.js";

export const RASA_EXPRESS_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

/**
 * Structured keyword mapping for Malaysian WhatsApp food ordering businesses.
 * Local tokens use `[lokasi]` placeholder — never fabricate cities or locations.
 */
export const RASA_EXPRESS_KEYWORD_MAP = {
  primary: [
    "pesan makanan whatsapp",
    "menu makanan digital",
    "kedai makan tempatan",
  ],
  secondary: [
    "nasi lemak ayam berempah",
    "nasi kerabu ayam bakar",
    "mee kari special",
    "set nasi ayam",
    "kuih seri muka",
    "makanan bungkus takeaway",
  ],
  local: [
    "kedai makan [lokasi]",
    "pesan makanan [lokasi]",
    "penghantaran makanan [lokasi]",
  ],
} as const;

// Clean inline SVGs (decorative beside text carry aria-hidden="true")
const ICON_BOWL_LOGO_DARK = `<svg class="re-logo-svg" width="38" height="36" viewBox="0 0 40 38" fill="none" aria-hidden="true"><path d="M13 12c0-2.2 1.2-3.2 1.2-5.2M20 11c0-2.2 1.2-3.2 1.2-5.2M27 12c0-2.2 1.2-3.2 1.2-5.2" stroke="#9A3B1E" stroke-width="2" stroke-linecap="round"/><path d="M5 18h30c0 9-6.6 15-15 15S5 27 5 18Z" fill="#9A3B1E"/><path d="M4 17.5h32" stroke="#2B3E23" stroke-width="2.2" stroke-linecap="round"/><path d="M14 33h12v2.4H14z" fill="#2B3E23"/><path d="M8 22.5c3.5 3 8.5 4.2 12 4.2 4 0 8.5-1.2 12-4.2" stroke="#FAF6F0" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.72"/></svg>`;
const ICON_BOWL_LOGO_LIGHT = `<svg class="re-logo-svg" width="34" height="32" viewBox="0 0 40 38" fill="none" aria-hidden="true"><path d="M13 12c0-2.2 1.2-3.2 1.2-5.2M20 11c0-2.2 1.2-3.2 1.2-5.2M27 12c0-2.2 1.2-3.2 1.2-5.2" stroke="#F0E8DA" stroke-width="2" stroke-linecap="round"/><path d="M5 18h30c0 9-6.6 15-15 15S5 27 5 18Z" fill="none" stroke="#F0E8DA" stroke-width="2.2"/><path d="M4 17.5h32" stroke="#F0E8DA" stroke-width="2.2" stroke-linecap="round"/><path d="M14 33h12v2.4H14z" fill="#F0E8DA"/></svg>`;
const ICON_WHATSAPP = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_WHATSAPP_LG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_BAG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
const ICON_CHEF_HAT = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.46.32-.84.73-1.04a4 4 0 0 0-2.13-7.59 5 5 0 0 0-9.2 0 4 4 0 0 0-2.13 7.59c.41.2.73.58.73 1.04V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/></svg>`;
const ICON_SCOOTER = `<svg width="28" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M9 17.5h6M16 17.5 13 9h3l2 4"/><path d="M4 17.5V12h4l2 2h3"/><path d="M12.5 9h3.5"/></svg>`;
const ICON_CLIPBOARD = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/></svg>`;
const ICON_CHECK_CIRCLE = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 5-5"/></svg>`;
const ICON_CLOCK = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
const ICON_PIN = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_LEAF_SM = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`;
const ICON_BOWL_SM = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16c0 5-3.6 8-8 8s-8-3-8-8Z"/><path d="M9 7c0-1 .8-1.5.8-2.5M12 7c0-1 .8-1.5.8-2.5M15 7c0-1 .8-1.5.8-2.5"/></svg>`;
const ICON_HEART_SM = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
const ICON_CROWN = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7Zm3 16h14v2H5v-2Z"/></svg>`;
const ICON_STAR = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
const ICON_CHEVRON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
const ICON_CLOSE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
const ICON_TRASH = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`;
const ICON_FB = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.33-.04-1.56-.14-2.86-.14C11.93 2 10 3.66 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`;
const ICON_IG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_TT = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`;

const BOTANICAL_LEFT = `<svg class="re-botanical re-botanical-hero" viewBox="0 0 160 280" fill="none" stroke="#6E7C64" stroke-width="1.4" aria-hidden="true"><path d="M-12 270C18 205 46 138 78 24"/><path d="M24 185c-24-4-42-20-46-40 24 2 42 18 46 40Z" fill="#9AA68D" fill-opacity="0.34"/><path d="M38 150c24-10 44-32 48-54-26 6-46 28-48 54Z" fill="#9AA68D" fill-opacity="0.3"/><path d="M10 220c26-6 48-24 54-46-26 2-48 20-54 46Z" fill="#9AA68D" fill-opacity="0.34"/><path d="M52 110c-18-6-32-24-36-42 20 4 34 22 36 42Z" fill="#9AA68D" fill-opacity="0.28"/><path d="M66 68c18-10 30-26 32-44-20 8-32 24-32 44Z" fill="#9AA68D" fill-opacity="0.26"/></svg>`;
const BOTANICAL_SPRIG_LEFT = `<svg class="re-sprig re-sprig-left" width="68" height="28" viewBox="0 0 68 28" fill="none" stroke="#5A6C4F" stroke-width="1.3" aria-hidden="true"><path d="M4 20c18-6 38-8 60-6"/><path d="M18 16c-2-7 4-12 10-12-1 6-5 11-10 12Z" fill="#9AA68D" fill-opacity="0.28"/><path d="M36 14c1-6 6-10 12-9-2 5-6 9-12 9Z" fill="#9AA68D" fill-opacity="0.26"/><path d="M28 17c2 6 8 9 14 7-3-5-8-8-14-7Z" fill="#9AA68D" fill-opacity="0.24"/></svg>`;
const BOTANICAL_SPRIG_RIGHT = `<svg class="re-sprig re-sprig-right" width="68" height="28" viewBox="0 0 68 28" fill="none" stroke="#5A6C4F" stroke-width="1.3" aria-hidden="true"><path d="M64 20c-18-6-38-8-60-6"/><path d="M50 16c2-7-4-12-10-12 1 6 5 11 10 12Z" fill="#9AA68D" fill-opacity="0.28"/><path d="M32 14c-1-6-6-10-12-9 2 5 6 9 12 9Z" fill="#9AA68D" fill-opacity="0.26"/><path d="M40 17c-2 6-8 9-14 7 3-5 8-8 14-7Z" fill="#9AA68D" fill-opacity="0.24"/></svg>`;
const HERO_ACCENT_MARKS = `<svg class="re-accent-marks" width="28" height="32" viewBox="0 0 28 32" fill="none" stroke="#2B3E23" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 10 17 4"/><path d="M7 18 24 14"/><path d="M5 25 18 27"/></svg>`;
const BRUSH_UNDERLINE = `<svg class="re-brush" width="160" height="10" viewBox="0 0 160 10" fill="none" aria-hidden="true"><path d="M3 6.5C45 2.5 115 2.2 157 5.5" stroke="#9A3B1E" stroke-width="4" stroke-linecap="round" stroke-opacity="0.82"/></svg>`;
const BOTANICAL_FOOTER = `<svg class="re-botanical-footer" viewBox="0 0 180 120" fill="none" stroke="#B6BFA7" stroke-width="1.2" aria-hidden="true"><path d="M18 118c26-34 62-66 130-104"/><path d="M56 84c-4-20 8-34 26-36-2 18-12 32-26 36Z"/><path d="M88 60c6-18 20-30 36-30-6 18-20 28-36 30Z"/><path d="M74 78c16 8 34 6 46-6-16-6-32-4-46 6Z"/><path d="M112 44c16 8 32 6 42-6-14-6-30-4-42 6Z"/></svg>`;

function normalizeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function normalizeBaseOriginUrl(raw: string | null | undefined): string | null {
  const valid = normalizeHttpsUrl(raw);
  if (!valid) return null;
  return valid.replace(/\/+$/, "");
}

function hasValidGeo(project: ProjectContactProfile): boolean {
  return (
    typeof project.geo_lat === "number" &&
    Number.isFinite(project.geo_lat) &&
    project.geo_lat >= -90 &&
    project.geo_lat <= 90 &&
    typeof project.geo_lng === "number" &&
    Number.isFinite(project.geo_lng) &&
    project.geo_lng >= -180 &&
    project.geo_lng <= 180
  );
}

function whatsappDigits(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\D+/g, "");
}

function formatMoney(amount: number): string {
  return `RM${amount.toFixed(2)}`;
}

function slugCategory(raw: string | undefined): string {
  const clean = (raw ?? "hidangan-utama").trim().toLowerCase();
  if (/combo|set|pakej|package/.test(clean)) return "set-combo";
  if (/minum|drink|beverage|kopi|teh|air/.test(clean)) return "minuman";
  if (/cuci|mulut|dessert|kuih|manis|kek/.test(clean)) return "pencuci-mulut";
  if (/hidang|utama|main|nasi|lauk|mi|mee/.test(clean)) return "hidangan-utama";
  return clean.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hidangan-utama";
}

function resolveMediaUrl(
  ctx: RenderContext,
  ref: string | undefined,
  fallbackRef: string,
): string {
  const key = ref && ctx.media[ref] ? ref : fallbackRef;
  return ctx.media[key] ?? `/templates/media/rasa-express/${fallbackRef}.jpg`;
}

function badgeIcon(badge: string): string {
  const lower = badge.toLowerCase();
  if (lower.includes("popular")) return ICON_CROWN;
  if (lower.includes("chef")) return ICON_CHEF_HAT.replace('width="26" height="26"', 'width="11" height="11"');
  return ICON_STAR;
}

function resolveMergedSeo(
  spec: SiteSpecV11,
  page: SiteSpecPage,
): SiteSpecSeo {
  return {
    ...(spec.seo ?? {}),
    ...(page.seo ?? {}),
  };
}

function buildPageUrl(baseOrigin: string | null, slug: string): string | null {
  if (!baseOrigin) return null;
  if (!slug || slug === "home") return `${baseOrigin}/`;
  return `${baseOrigin}/${slug}.html`;
}

export function buildRasaExpressRobotsTxt(baseUrl: string | null): string {
  const origin = normalizeBaseOriginUrl(baseUrl);
  if (!origin) return "User-agent: *\nAllow: /\n";
  return `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
}

export function buildRasaExpressSitemapXml(
  spec: SiteSpecV11,
  baseUrl: string | null,
  lastmod?: string,
): string | null {
  const origin = normalizeBaseOriginUrl(baseUrl);
  if (!origin) return null;
  const dateTag = lastmod && /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `<lastmod>${lastmod}</lastmod>` : "";
  const urls = spec.pages
    .map((page) => {
      const loc = buildPageUrl(origin, page.slug);
      if (!loc) return "";
      const priority = page.slug === "home" ? "1.0" : "0.8";
      return `<url><loc>${escapeHtml(loc)}</loc>${dateTag}<changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
    })
    .filter(Boolean)
    .join("");
  if (!urls) return null;
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

interface DefaultMenuEntry {
  heading: string;
  description: string;
  category: string;
  badge?: string;
  price: string;
  image_ref: string;
  alt: string;
}

const DEFAULT_MENU: readonly DefaultMenuEntry[] = [
  {
    heading: "Nasi Lemak Ayam Berempah",
    description: "Nasi lemak wangi bersama ayam berempah rangup.",
    category: "Hidangan Utama",
    badge: "Popular",
    price: "RM12.90",
    image_ref: "menu-nasi-lemak",
    alt: "Nasi lemak ayam berempah rangup di atas daun pisang dengan sambal, telur rebus, timun dan ikan bilis",
  },
  {
    heading: "Nasi Kerabu Ayam Bakar",
    description: "Nasi kerabu berwarna semula jadi dengan ayam bakar istimewa.",
    category: "Hidangan Utama",
    badge: "Chef's Choice",
    price: "RM14.90",
    image_ref: "menu-nasi-kerabu",
    alt: "Nasi kerabu biru bunga telang bersama ayam bakar berempah, ulam segar dan keropok",
  },
  {
    heading: "Mee Kari Special",
    description: "Mee kari berkuah pekat, kaya rasa dan menyelerakan.",
    category: "Hidangan Utama",
    badge: "Istimewa",
    price: "RM11.90",
    image_ref: "menu-mee-kari",
    alt: "Semangkuk mee kari special berkuah santan pekat dengan telur rebus, tauhu pok dan sayur segar",
  },
  {
    heading: "Set Nasi Ayam",
    description: "Nasi ayam lengkap dengan sup dan sos istimewa.",
    category: "Set & Combo",
    price: "RM10.90",
    image_ref: "menu-set-nasi-ayam",
    alt: "Set nasi ayam lengkap dengan ayam kukus lembut, sup jernih dan sos cili bawang putih",
  },
  {
    heading: "Teh Ais",
    description: "Teh ais kaw yang menyegarkan.",
    category: "Minuman",
    price: "RM3.50",
    image_ref: "menu-teh-ais",
    alt: "Segelas teh ais kaw berbuih dengan ketulan ais sejuk di atas meja kayu",
  },
  {
    heading: "Kuih Seri Muka",
    description: "Kuih tradisional lembut, manis dan berlemak.",
    category: "Pencuci Mulut",
    price: "RM4.50",
    image_ref: "menu-kuih-seri-muka",
    alt: "Potongan kuih seri muka tradisional berlapis pandan hijau dan pulut putih di atas daun pisang",
  },
];

function findSection(page: SiteSpecPage, type: string, idHint?: string): SiteSpecSection | undefined {
  if (idHint) {
    const byId = page.sections.find((s) => s.id === idHint);
    if (byId) return byId;
  }
  return page.sections.find((s) => s.type === type);
}

function buildFoodEstablishmentJsonLd(
  spec: SiteSpecV11,
  ctx: RenderContext,
  canonicalUrl: string | null,
  heroImg: string,
  description: string,
): string {
  const project = ctx.project;
  const businessName = businessDisplayName(project) || spec.site.name || "Rasa Express";
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FoodEstablishment",
    name: businessName,
    description,
    inLanguage: spec.site.language || "ms",
    servesCuisine: "Malaysian",
    image: heroImg,
  };
  if (canonicalUrl) data.url = canonicalUrl;
  const phone = project.primary_phone?.trim() || project.primary_whatsapp?.trim() || null;
  if (phone) data.telephone = phone;
  const email = project.primary_email?.trim() || null;
  if (email) data.email = email;
  if (project.business_address?.trim()) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: project.business_address.trim(),
      addressCountry: "MY",
    };
  }
  if (project.operating_hours?.trim()) {
    data.openingHours = project.operating_hours.trim();
  }
  if (project.price_range?.trim()) {
    data.priceRange = project.price_range.trim();
  }
  if (hasValidGeo(project)) {
    data.geo = {
      "@type": "GeoCoordinates",
      latitude: project.geo_lat,
      longitude: project.geo_lng,
    };
  }
  if (project.google_maps_url) {
    const maps = normalizeHttpsUrl(project.google_maps_url);
    if (maps) data.hasMap = maps;
  }
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function buildSocialLinksHtml(project: ProjectContactProfile): string {
  const links = project.social_links;
  if (!links) return "";
  const items: Array<{ label: string; url: string | null; icon: string }> = [
    { label: "Facebook", url: normalizeHttpsUrl(links.facebook), icon: ICON_FB },
    { label: "Instagram", url: normalizeHttpsUrl(links.instagram), icon: ICON_IG },
    { label: "TikTok", url: normalizeHttpsUrl(links.tiktok), icon: ICON_TT },
  ];
  const active = items.filter((item): item is { label: string; url: string; icon: string } => Boolean(item.url));
  if (active.length === 0) return "";
  return `<div class="re-socials" aria-label="Media sosial">${active
    .map(
      (item) =>
        `<a class="re-social-btn" href="${escapeLinkHref(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(item.label)}">${item.icon}</a>`,
    )
    .join("")}</div>`;
}

export function buildRasaExpressCss(
  _template: Partial<TemplateConfig>,
  primaryColor?: string,
): string {
  const terra = safeHex(primaryColor ?? "#9A3B1E", "#9A3B1E");
  return `/* GOSME Rasa Express v1.0 — Dedicated Isolated Stylesheet (re-* / --re-*) */
:root {
  --re-olive: #2B3E23;
  --re-olive-dark: #23331C;
  --re-olive-soft: #3D5234;
  --re-terra: ${terra};
  --re-terra-hover: #7C2D12;
  --re-terra-active: #63220D;
  --re-cream: #FAF6F0;
  --re-header-bg: #FFFDF9;
  --re-card: #FFFFFF;
  --re-sand: #F2ECE2;
  --re-border: #E5DDD0;
  --re-ink: #22301D;
  --re-muted: #556151;
  --re-gold: #F0C35E;
  --re-gold-alt: #E6C386;
  --re-badge-ink: #22301D;
  --re-wa-float: #25D366;
  --re-wa-float-hover: #1EBE5A;
  --re-radius-sm: 8px;
  --re-radius-md: 14px;
  --re-radius-lg: 18px;
  --re-radius-pill: 999px;
  --re-shadow-sm: 0 2px 10px rgba(34, 48, 29, 0.06);
  --re-shadow-md: 0 10px 28px rgba(34, 48, 29, 0.11);
  --re-shadow-drawer: -8px 0 36px rgba(34, 48, 29, 0.18);
  --re-font-display: "Playfair Display", Georgia, serif;
  --re-font-body: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --re-container: 1200px;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body.re-body {
  margin: 0;
  background: var(--re-cream);
  color: var(--re-ink);
  font-family: var(--re-font-body);
  font-size: 15px;
  line-height: 1.6;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
body.re-body ::selection { background: rgba(154, 59, 30, 0.18); color: var(--re-ink); }
img { max-width: 100%; height: auto; display: block; }
a { color: inherit; }
button, input, textarea, select { font-family: inherit; }
button { cursor: pointer; touch-action: manipulation; }
a { touch-action: manipulation; }
:focus-visible { outline: 2px solid var(--re-terra); outline-offset: 2px; }

.re-container {
  width: 100%;
  max-width: var(--re-container);
  margin: 0 auto;
  padding: 0 24px;
}

/* Header */
.re-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgba(255, 253, 249, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(229, 221, 208, 0.75);
}
.re-header-in {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 76px;
}
.re-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  flex-shrink: 0;
}
.re-brand-stack {
  display: flex;
  flex-direction: column;
  line-height: 0.96;
}
.re-brand-top {
  font-family: var(--re-font-display);
  font-weight: 700;
  font-size: 1.38rem;
  letter-spacing: 0.04em;
  color: var(--re-olive);
}
.re-brand-bot {
  font-family: var(--re-font-body);
  font-weight: 800;
  font-size: 0.98rem;
  letter-spacing: 0.09em;
  color: var(--re-terra);
  margin-top: 2px;
}
.re-nav {
  display: flex;
  align-items: center;
  gap: 28px;
}
.re-nav a {
  text-decoration: none;
  font-size: 0.94rem;
  font-weight: 600;
  color: var(--re-ink);
  padding: 6px 0;
  position: relative;
  transition: color 180ms ease;
}
.re-nav a:hover { color: var(--re-terra); }
.re-nav a.re-nav-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--re-terra);
  border-radius: 2px;
}
.re-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

/* Buttons */
.re-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: var(--re-radius-pill);
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.1;
  text-decoration: none;
  padding: 11px 20px;
  min-height: 44px;
  transition: background-color 180ms ease, color 180ms ease, transform 160ms ease, box-shadow 180ms ease;
}
.re-btn:active { transform: translateY(1px); }
.re-btn-olive { background: var(--re-olive); color: #FFFFFF; }
.re-btn-olive:hover { background: var(--re-olive-dark); }
.re-btn-terra { background: var(--re-terra); color: #FFFFFF; }
.re-btn-terra:hover { background: var(--re-terra-hover); }
.re-btn-terra:active { background: var(--re-terra-active); }
.re-btn-outline {
  background: transparent;
  color: var(--re-ink);
  border: 1.5px solid var(--re-olive);
}
.re-btn-outline:hover { background: var(--re-sand); }
.re-btn-sm { padding: 9px 15px; min-height: 40px; font-size: 0.86rem; }

.re-cart-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 42px;
  min-width: 42px;
  padding: 0 13px;
  border-radius: var(--re-radius-pill);
  border: 1.5px solid var(--re-border);
  background: var(--re-card);
  color: var(--re-ink);
  font-size: 0.86rem;
  font-weight: 700;
  transition: border-color 180ms ease, background-color 180ms ease;
}
.re-cart-trigger:hover { border-color: var(--re-olive); background: var(--re-sand); }
.re-cart-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--re-terra);
  color: #FFFFFF;
  font-size: 0.72rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.re-cart-badge[hidden] { display: none; }

/* Mobile menu */
.re-mobile-menu { display: none; position: relative; }
.re-mobile-menu summary {
  list-style: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--re-radius-sm);
  border: 1px solid var(--re-border);
  background: var(--re-card);
  color: var(--re-ink);
  cursor: pointer;
}
.re-mobile-menu summary::-webkit-details-marker { display: none; }
.re-mobile-drawer {
  position: absolute;
  right: 0;
  top: 52px;
  width: 240px;
  background: var(--re-card);
  border: 1px solid var(--re-border);
  border-radius: var(--re-radius-md);
  box-shadow: var(--re-shadow-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 60;
}
.re-mobile-drawer a {
  text-decoration: none;
  padding: 10px 12px;
  border-radius: var(--re-radius-sm);
  font-weight: 600;
  font-size: 0.94rem;
}
.re-mobile-drawer a:hover { background: var(--re-sand); }
.re-mobile-drawer .re-btn { width: 100%; margin-top: 6px; color: #FFFFFF; }

/* Hero */
.re-hero {
  position: relative;
  background: var(--re-cream);
  overflow: hidden;
  padding: 0 0 28px;
}
.re-hero-wrap {
  position: relative;
  max-width: 1440px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  align-items: center;
  min-height: 430px;
}
.re-botanical-hero {
  position: absolute;
  left: -18px;
  top: 12px;
  width: 155px;
  height: auto;
  opacity: 0.55;
  pointer-events: none;
  z-index: 1;
}
.re-hero-copy {
  position: relative;
  z-index: 2;
  padding: 46px 28px 66px max(24px, calc((100vw - var(--re-container)) / 2 + 24px));
}
.re-hero-copy h1 {
  margin: 0;
  font-family: var(--re-font-display);
  font-size: clamp(2.15rem, 3.65vw, 3.35rem);
  font-weight: 700;
  line-height: 1.09;
  letter-spacing: -0.02em;
  color: var(--re-ink);
  text-wrap: balance;
}
.re-accent-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--re-terra);
}
.re-accent-marks { flex-shrink: 0; transform: translateY(-2px); }
.re-hero-lead {
  margin: 16px 0 24px;
  font-size: 1.02rem;
  color: var(--re-muted);
  max-width: 34ch;
  line-height: 1.55;
}
.re-hero-ctas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.re-hero-media {
  position: relative;
  height: 100%;
  min-height: 430px;
  overflow: hidden;
}
.re-hero-media::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 36%;
  background: linear-gradient(90deg, var(--re-cream) 0%, rgba(250, 246, 240, 0.72) 48%, rgba(250, 246, 240, 0) 100%);
  z-index: 1;
  pointer-events: none;
}
.re-hero-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 62% center;
}

/* Trust Bar */
.re-trust-wrap {
  position: relative;
  z-index: 3;
  margin-top: -46px;
}
.re-trust-bar {
  background: var(--re-olive);
  color: #FFFFFF;
  border-radius: var(--re-radius-md);
  box-shadow: var(--re-shadow-md);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 18px 16px;
}
.re-trust-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 4px 18px;
  border-right: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.3;
}
.re-trust-item:last-child { border-right: 0; }
.re-trust-icon { color: #E8F0E0; flex-shrink: 0; display: inline-flex; }
.re-trust-item span { display: block; }
.re-trust-sub { font-weight: 400; opacity: 0.88; font-size: 0.82rem; }

/* Menu Section */
.re-section { padding: 52px 0; }
.re-section-head {
  text-align: center;
  margin-bottom: 24px;
}
.re-heading-ornament {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.re-section-head h2 {
  margin: 0;
  font-family: var(--re-font-display);
  font-size: clamp(1.75rem, 2.8vw, 2.35rem);
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--re-ink);
  line-height: 1.15;
}
.re-section-head p {
  margin: 8px auto 0;
  color: var(--re-muted);
  font-size: 0.96rem;
  max-width: 58ch;
}

.re-filters {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 22px 0 28px;
}
.re-filter-btn {
  border: 1.5px solid var(--re-border);
  background: var(--re-card);
  color: var(--re-ink);
  border-radius: var(--re-radius-pill);
  padding: 9px 20px;
  min-height: 40px;
  font-size: 0.88rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease;
}
.re-filter-btn:hover { border-color: var(--re-olive); background: var(--re-sand); }
.re-filter-btn.is-active {
  background: var(--re-terra);
  border-color: var(--re-terra);
  color: #FFFFFF;
}

.re-menu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}
.re-menu-card {
  background: var(--re-card);
  border: 1px solid var(--re-border);
  border-radius: var(--re-radius-md);
  overflow: hidden;
  box-shadow: var(--re-shadow-sm);
  display: flex;
  flex-direction: column;
  transition: transform 200ms ease, box-shadow 200ms ease;
}
.re-menu-card:hover { transform: translateY(-2px); box-shadow: var(--re-shadow-md); }
.re-menu-card[hidden] { display: none; }
.re-card-media {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--re-sand);
}
.re-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 280ms ease;
}
.re-menu-card:hover .re-card-media img { transform: scale(1.03); }
.re-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: var(--re-radius-pill);
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.01em;
  background: var(--re-gold);
  color: var(--re-badge-ink);
  box-shadow: 0 2px 6px rgba(34, 48, 29, 0.16);
}
.re-badge.is-alt { background: var(--re-gold-alt); }
.re-card-body {
  padding: 16px 16px 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.re-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.re-card-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: var(--re-ink);
  line-height: 1.3;
}
.re-card-price {
  margin: 0;
  font-size: 1.04rem;
  font-weight: 800;
  color: var(--re-terra);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.re-card-desc {
  margin: 6px 0 14px;
  font-size: 0.85rem;
  color: var(--re-muted);
  line-height: 1.48;
  flex: 1;
}
.re-card-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: auto;
}
.re-qty-box {
  display: inline-flex;
  align-items: center;
  border: 1.5px solid var(--re-border);
  border-radius: var(--re-radius-pill);
  background: var(--re-cream);
  height: 42px;
  padding: 2px;
  flex-shrink: 0;
}
.re-qty-btn {
  width: 34px;
  height: 36px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--re-ink);
  font-size: 1.08rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 160ms ease;
}
.re-qty-btn:hover { background: var(--re-sand); }
.re-qty-val {
  min-width: 24px;
  text-align: center;
  font-size: 0.88rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.re-add-btn {
  flex: 1;
  min-height: 42px;
  padding: 8px 14px;
  border: 0;
  border-radius: var(--re-radius-pill);
  background: var(--re-terra);
  color: #FFFFFF;
  font-size: 0.85rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color 180ms ease, transform 150ms ease;
}
.re-add-btn:hover { background: var(--re-terra-hover); }
.re-add-btn:active { background: var(--re-terra-active); transform: translateY(1px); }

/* How to Order */
.re-steps-bar {
  background: var(--re-sand);
  border: 1px solid rgba(229, 221, 208, 0.85);
  border-radius: var(--re-radius-md);
  padding: 24px 30px;
  display: grid;
  grid-template-columns: minmax(190px, 0.9fr) minmax(0, 2.4fr);
  align-items: center;
  gap: 24px;
}
.re-steps-title h2 {
  margin: 0;
  font-family: var(--re-font-display);
  font-size: clamp(1.45rem, 2.2vw, 1.85rem);
  font-weight: 700;
  line-height: 1.15;
  color: var(--re-ink);
}
.re-brush { display: block; margin-top: 6px; }
.re-steps-list {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 12px;
}
.re-step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}
.re-step-top {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--re-olive);
}
.re-step-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--re-olive);
  color: #FFFFFF;
  font-size: 0.78rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}
.re-step-text {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--re-ink);
  line-height: 1.35;
  max-width: 17ch;
}
.re-step-arrow { color: var(--re-muted); display: inline-flex; }

/* About Section */
.re-about-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  align-items: center;
  gap: 40px;
}
.re-about-media {
  border-radius: var(--re-radius-md);
  overflow: hidden;
  box-shadow: var(--re-shadow-sm);
  aspect-ratio: 16 / 10;
}
.re-about-media img { width: 100%; height: 100%; object-fit: cover; }
.re-about-label {
  display: block;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--re-muted);
  margin-bottom: 6px;
}
.re-about-copy h2 {
  margin: 0 0 12px;
  font-family: var(--re-font-display);
  font-size: clamp(1.7rem, 2.6vw, 2.25rem);
  font-weight: 700;
  color: var(--re-ink);
  line-height: 1.15;
}
.re-about-copy p {
  margin: 0 0 20px;
  color: var(--re-ink);
  font-size: 0.96rem;
  line-height: 1.65;
  max-width: 56ch;
}
.re-about-values {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  color: var(--re-olive);
}
.re-value-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--re-ink);
}
.re-value-item svg { color: var(--re-olive); }

/* Promo Banner */
.re-promo-banner {
  position: relative;
  border-radius: var(--re-radius-md);
  overflow: hidden;
  background: var(--re-olive);
  color: #FFFFFF;
  min-height: 164px;
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  align-items: center;
  box-shadow: var(--re-shadow-md);
}
.re-promo-copy {
  position: relative;
  z-index: 2;
  padding: 28px 34px;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) 1px minmax(0, 1fr);
  align-items: center;
  gap: 24px;
}
.re-promo-copy h2 {
  margin: 0;
  font-family: var(--re-font-display);
  font-size: clamp(1.45rem, 2.3vw, 2rem);
  font-weight: 700;
  line-height: 1.15;
  color: #FFFFFF;
}
.re-promo-divider {
  width: 1px;
  height: 62px;
  background: rgba(255, 255, 255, 0.28);
}
.re-promo-copy p {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.92);
}
.re-promo-media {
  position: relative;
  height: 100%;
  min-height: 164px;
  overflow: hidden;
}
.re-promo-media::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 48%;
  background: linear-gradient(90deg, var(--re-olive) 0%, rgba(43, 62, 35, 0.65) 45%, rgba(43, 62, 35, 0) 100%);
  z-index: 1;
}
.re-promo-media img { width: 100%; height: 100%; object-fit: cover; object-position: 75% center; }

/* Contact Info Bar */
.re-contact-section { padding: 36px 0 42px; }
.re-contact-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  gap: 0;
}
.re-contact-item {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 14px;
  padding: 12px 24px;
  border-right: 1px solid var(--re-border);
}
.re-contact-item:last-child { border-right: 0; }
.re-contact-icon {
  color: var(--re-olive);
  flex-shrink: 0;
  margin-top: 2px;
}
.re-contact-icon.is-terra { color: var(--re-terra); }
.re-contact-label {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--re-ink);
  margin: 0 0 2px;
}
.re-contact-val {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--re-muted);
  line-height: 1.45;
}
.re-contact-val a { color: var(--re-terra); text-decoration: none; font-weight: 800; }
.re-contact-val a:hover { text-decoration: underline; }
.re-wa-big {
  font-size: 1.12rem;
  font-weight: 800;
  color: var(--re-terra);
  font-variant-numeric: tabular-nums;
}
.re-maps-link {
  display: inline-block;
  margin-top: 4px;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--re-olive);
  text-decoration: underline;
}

/* Footer */
.re-footer {
  position: relative;
  background: var(--re-olive);
  color: #FFFFFF;
  padding: 28px 0 24px;
  overflow: hidden;
}
.re-footer-in {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.re-footer-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}
.re-footer-brand .re-brand-top { color: #FFFFFF; font-size: 1.24rem; }
.re-footer-brand .re-brand-bot { color: #E8F0E0; font-size: 0.88rem; }
.re-footer-nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
  font-size: 0.9rem;
  font-weight: 600;
}
.re-footer-nav a {
  color: rgba(255, 255, 255, 0.92);
  text-decoration: none;
  padding-right: 18px;
  border-right: 1px solid rgba(255, 255, 255, 0.28);
}
.re-footer-nav a:last-child { border-right: 0; padding-right: 0; }
.re-footer-nav a:hover { color: #FFFFFF; text-decoration: underline; }
.re-socials { display: flex; align-items: center; gap: 10px; }
.re-social-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.34);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
  text-decoration: none;
  transition: background-color 180ms ease;
}
.re-social-btn:hover { background: rgba(255, 255, 255, 0.14); }
.re-footer-bottom {
  text-align: center;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.84);
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}
.re-botanical-footer {
  position: absolute;
  right: 8%;
  bottom: -6px;
  width: 190px;
  opacity: 0.22;
  pointer-events: none;
}

/* Floating WhatsApp & Mobile Sticky Bar */
.re-float-wa {
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 45;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 3px solid #FFFFFF;
  background: var(--re-wa-float);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(34, 48, 29, 0.28);
  text-decoration: none;
  transition: transform 180ms ease, background-color 180ms ease;
}
.re-float-wa:hover { background: var(--re-wa-float-hover); transform: translateY(-2px); }

.re-sticky-bar {
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: 16px;
  z-index: 44;
  max-width: 480px;
  margin: 0 auto;
  background: var(--re-olive);
  color: #FFFFFF;
  border-radius: var(--re-radius-pill);
  padding: 10px 12px 10px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-shadow: 0 12px 30px rgba(34, 48, 29, 0.3);
}
.re-sticky-bar[hidden] { display: none; }
.re-sticky-summary { font-size: 0.88rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.re-sticky-btn {
  background: var(--re-terra);
  color: #FFFFFF;
  border: 0;
  border-radius: var(--re-radius-pill);
  padding: 9px 16px;
  min-height: 40px;
  font-size: 0.84rem;
  font-weight: 700;
}
.re-sticky-btn:hover { background: var(--re-terra-hover); }

/* Toast */
.re-toast {
  position: fixed;
  left: 50%;
  bottom: 84px;
  transform: translateX(-50%);
  z-index: 80;
  background: var(--re-ink);
  color: #FFFFFF;
  padding: 10px 18px;
  border-radius: var(--re-radius-pill);
  font-size: 0.86rem;
  font-weight: 600;
  box-shadow: var(--re-shadow-md);
  white-space: nowrap;
}
.re-toast[hidden] { display: none; }

/* Cart Drawer */
.re-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: rgba(24, 34, 21, 0.52);
  display: flex;
  justify-content: flex-end;
}
.re-drawer-backdrop[hidden] { display: none; }
.re-drawer {
  width: min(440px, 100vw);
  height: 100%;
  background: var(--re-card);
  box-shadow: var(--re-shadow-drawer);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.re-drawer-head {
  padding: 18px 20px;
  background: var(--re-header-bg);
  border-bottom: 1px solid var(--re-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.re-drawer-head h2 {
  margin: 0;
  font-family: var(--re-font-display);
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--re-ink);
}
.re-drawer-close {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--re-border);
  background: var(--re-card);
  color: var(--re-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.re-drawer-close:hover { background: var(--re-sand); }
.re-drawer-body {
  padding: 18px 20px;
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.re-empty-cart {
  text-align: center;
  padding: 36px 12px;
  color: var(--re-muted);
}
.re-empty-cart p { margin: 8px 0 18px; font-size: 0.94rem; }
.re-cart-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--re-border);
  border-radius: var(--re-radius-sm);
  background: var(--re-cream);
}
.re-cart-item-name { margin: 0; font-size: 0.92rem; font-weight: 700; color: var(--re-ink); }
.re-cart-item-meta { margin: 3px 0 0; font-size: 0.82rem; color: var(--re-muted); font-variant-numeric: tabular-nums; }
.re-cart-item-ctrl { display: flex; align-items: center; gap: 6px; }
.re-cart-mini-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid var(--re-border);
  background: var(--re-card);
  color: var(--re-ink);
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.re-cart-mini-btn:hover { background: var(--re-sand); }
.re-cart-del-btn {
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #991B1B;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.re-cart-del-btn:hover { background: rgba(153, 27, 27, 0.1); }

.re-order-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--re-border);
}
.re-field label {
  display: block;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--re-ink);
  margin-bottom: 4px;
}
.re-field input,
.re-field textarea,
.re-field select {
  width: 100%;
  padding: 10px 12px;
  border: 1.5px solid var(--re-border);
  border-radius: var(--re-radius-sm);
  background: var(--re-card);
  color: var(--re-ink);
  font-size: 0.9rem;
}
.re-field textarea { min-height: 64px; resize: vertical; }
.re-method-row { display: flex; gap: 8px; }
.re-method-opt {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 10px;
  border: 1.5px solid var(--re-border);
  border-radius: var(--re-radius-sm);
  background: var(--re-card);
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--re-ink);
}
.re-method-opt.is-active {
  border-color: var(--re-olive);
  background: rgba(43, 62, 35, 0.08);
  color: var(--re-olive);
}

.re-min-warn {
  background: #FEF3C7;
  color: #78350F;
  border: 1px solid #F59E0B;
  border-radius: var(--re-radius-sm);
  padding: 9px 12px;
  font-size: 0.82rem;
  font-weight: 600;
}
.re-min-warn[hidden] { display: none; }
.re-no-wa-box {
  background: var(--re-sand);
  border: 1px solid var(--re-border);
  border-radius: var(--re-radius-sm);
  padding: 10px 12px;
  font-size: 0.8rem;
  color: var(--re-ink);
}
.re-no-wa-box[hidden] { display: none; }
.re-msg-preview {
  white-space: pre-wrap;
  background: var(--re-card);
  border: 1px solid var(--re-border);
  border-radius: 6px;
  padding: 8px;
  font-size: 0.78rem;
  margin: 8px 0;
  max-height: 150px;
  overflow-y: auto;
}

.re-drawer-foot {
  padding: 16px 20px 20px;
  border-top: 1px solid var(--re-border);
  background: var(--re-header-bg);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.re-sum-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.88rem;
  color: var(--re-muted);
  font-variant-numeric: tabular-nums;
}
.re-sum-row.is-total {
  font-size: 1.04rem;
  font-weight: 800;
  color: var(--re-ink);
  padding-top: 6px;
  border-top: 1px dashed var(--re-border);
}

/* Responsive */
@media (max-width: 1023px) {
  .re-menu-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .re-steps-bar { grid-template-columns: 1fr; }
  .re-promo-banner { grid-template-columns: 1fr; }
  .re-promo-copy { grid-template-columns: 1fr; gap: 10px; }
  .re-promo-divider { display: none; }
  .re-promo-media { min-height: 190px; }
  .re-promo-media::before { display: none; }
}

@media (max-width: 767px) {
  .re-container { padding: 0 16px; }
  .re-nav, .re-header-cta { display: none; }
  .re-mobile-menu { display: block; }
  .re-header-in { min-height: 66px; }
  .re-brand-top { font-size: 1.18rem; }
  .re-brand-bot { font-size: 0.86rem; }
  .re-hero-wrap { grid-template-columns: 1fr; min-height: 0; }
  .re-botanical-hero { display: none; }
  .re-accent-marks { display: none; }
  .re-hero-copy { padding: 28px 16px 24px; }
  .re-hero-copy h1 { font-size: clamp(1.85rem, 8vw, 2.3rem); }
  .re-hero-lead { max-width: none; font-size: 0.96rem; margin: 12px 0 18px; }
  .re-hero-ctas { flex-direction: column; align-items: stretch; }
  .re-hero-ctas .re-btn { width: 100%; }
  .re-hero-media { min-height: 240px; }
  .re-hero-media::before { display: none; }
  .re-trust-wrap { margin-top: -18px; }
  .re-trust-bar { grid-template-columns: 1fr; padding: 12px 14px; }
  .re-trust-item {
    justify-content: flex-start;
    border-right: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.16);
    padding: 10px 6px;
  }
  .re-trust-item:last-child { border-bottom: 0; }
  .re-section { padding: 38px 0; }
  .re-sprig { display: none; }
  .re-filters {
    justify-content: flex-start;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 6px;
    -webkit-overflow-scrolling: touch;
  }
  .re-menu-grid { grid-template-columns: 1fr; gap: 16px; }
  .re-qty-box { height: 44px; }
  .re-qty-btn { width: 38px; height: 40px; }
  .re-add-btn { min-height: 44px; }
  .re-steps-bar { padding: 20px 18px; }
  .re-steps-list { grid-template-columns: 1fr; gap: 14px; }
  .re-step-arrow { transform: rotate(90deg); justify-self: center; }
  .re-about-grid { grid-template-columns: 1fr; gap: 22px; }
  .re-contact-grid { grid-template-columns: 1fr; }
  .re-contact-item {
    justify-content: flex-start;
    border-right: 0;
    border-bottom: 1px solid var(--re-border);
    padding: 14px 4px;
  }
  .re-contact-item:last-child { border-bottom: 0; }
  .re-footer-top { flex-direction: column; align-items: flex-start; }
  .re-float-wa { right: 14px; bottom: 78px; width: 52px; height: 52px; }
  .re-sticky-bar { left: 10px; right: 10px; bottom: 10px; }
  .re-body { padding-bottom: 72px; }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;
}

export function renderRasaExpressPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  _template: TemplateConfig,
  cssHref: string,
): string {
  const project = ctx.project;
  const businessName = businessDisplayName(project) || spec.site.name || "Rasa Express";
  const heroSec = findSection(page, "hero", "hero");
  const menuSec = findSection(page, "products", "menu") ?? findSection(page, "services", "menu");
  const aboutSec = findSection(page, "about", "tentang");

  const seo = resolveMergedSeo(spec, page);
  const seoTitle =
    seo.title?.trim() || `${page.title || "Utama"} — ${businessName} | Pesan Makanan Terus di WhatsApp`;
  const heroLead =
    heroSec?.description?.trim() || "Menu kegemaran anda, disediakan segar setiap hari.";
  const seoDesc =
    seo.description?.trim() ||
    `${heroLead} Lihat menu digital dan pesan terus melalui WhatsApp tanpa aplikasi.`;
  const originUrl = normalizeBaseOriginUrl(project.public_url);
  const canonicalUrl = normalizeHttpsUrl(seo.canonical_url) ?? buildPageUrl(originUrl, page.slug);
  const robots = seo.robots?.trim() || "index, follow";

  const heroImg = resolveMediaUrl(ctx, heroSec?.image_ref, "hero-nasi-lemak");
  const aboutImg = resolveMediaUrl(ctx, aboutSec?.image_ref, "about-dish");
  const promoImg = resolveMediaUrl(ctx, undefined, "promo-ayam-bakar");
  const ogImage = normalizeHttpsUrl(seo.og_image) ?? heroImg;

  const waRaw = project.primary_whatsapp?.trim() || "";
  const waDigits = whatsappDigits(waRaw);
  const hasWa = waDigits.length >= 8;
  const waGeneralHref = hasWa
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Assalamualaikum ${businessName}, saya ingin membuat pesanan makanan.`)}`
    : "#menu";

  // Ordering config (no fabricated defaults)
  const pickupEnabled = project.pickup_enabled !== false;
  const deliveryEnabled = project.delivery_enabled !== false;
  const minOrder =
    typeof project.minimum_order === "number" && Number.isFinite(project.minimum_order) && project.minimum_order > 0
      ? project.minimum_order
      : 0;
  const deliveryCharge =
    typeof project.delivery_charge === "number" && Number.isFinite(project.delivery_charge) && project.delivery_charge > 0
      ? project.delivery_charge
      : 0;

  // Editable menu cards (SiteSpec items override defaults)
  const rawItems: Array<SiteSpecItem | DefaultMenuEntry> =
    menuSec?.items && menuSec.items.length > 0 ? menuSec.items : [...DEFAULT_MENU];

  const categories: Array<{ slug: string; label: string }> = [
    { slug: "semua", label: "Semua" },
    { slug: "hidangan-utama", label: "Hidangan Utama" },
    { slug: "set-combo", label: "Set & Combo" },
    { slug: "minuman", label: "Minuman" },
    { slug: "pencuci-mulut", label: "Pencuci Mulut" },
  ];

  const menuCardsHtml = rawItems
    .map((item, idx) => {
      const catLabel = item.category?.trim() || "Hidangan Utama";
      const catSlug = slugCategory(catLabel);
      const fallbackRef = DEFAULT_MENU[idx % DEFAULT_MENU.length]!.image_ref;
      const imgUrl = resolveMediaUrl(ctx, item.image_ref, fallbackRef);
      const imgAlt =
        item.alt?.trim() ||
        ("alt" in item && typeof item.alt === "string" ? item.alt : "") ||
        `${item.heading} — hidangan ${businessName}`;
      const priceText = item.price?.trim() || "RM12.90";
      const badgeText = item.badge?.trim() || "";
      const badgeClass = idx === 1 ? "re-badge is-alt" : "re-badge";
      const badgeHtml = badgeText
        ? `<span class="${badgeClass}">${badgeIcon(badgeText)}<span>${escapeHtml(badgeText)}</span></span>`
        : "";
      return `<article class="re-menu-card" data-category="${escapeHtml(catSlug)}" data-item-key="item-${idx + 1}">
  <div class="re-card-media">
    ${badgeHtml}
    <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(imgAlt)}" width="640" height="400" loading="lazy" />
  </div>
  <div class="re-card-body">
    <div class="re-card-head">
      <h3 class="re-card-title">${escapeHtml(item.heading)}</h3>
      <p class="re-card-price">${escapeHtml(priceText)}</p>
    </div>
    <p class="re-card-desc">${escapeHtml(item.description ?? "Hidangan segar disediakan khas untuk pesanan anda.")}</p>
    <div class="re-card-actions">
      <div class="re-qty-box" role="group" aria-label="Kuantiti ${escapeHtml(item.heading)}">
        <button type="button" class="re-qty-btn" data-qty-minus aria-label="Kurangkan kuantiti">&minus;</button>
        <span class="re-qty-val" data-qty-val>1</span>
        <button type="button" class="re-qty-btn" data-qty-plus aria-label="Tambah kuantiti">+</button>
      </div>
      <button type="button" class="re-add-btn" data-add-to-cart>${ICON_WHATSAPP}<span>Pesan WhatsApp</span></button>
    </div>
  </div>
</article>`;
    })
    .join("\n");

  const filterButtonsHtml = categories
    .map(
      (cat, idx) =>
        `<button type="button" class="re-filter-btn${idx === 0 ? " is-active" : ""}" data-filter="${escapeHtml(cat.slug)}" aria-pressed="${idx === 0 ? "true" : "false"}">${escapeHtml(cat.label)}</button>`,
    )
    .join("");

  const heroHeadingRaw = heroSec?.heading?.trim() || "Hidangan Enak, Pesan Terus di WhatsApp";
  const heroHeadingHtml = /whatsapp/i.test(heroHeadingRaw)
    ? escapeHtml(heroHeadingRaw).replace(
        /(\s+di\s+)?(WhatsApp)/i,
        (_, prefix: string | undefined, word: string) =>
          `${prefix ? ` ${prefix.trim()} ` : ""}<span class="re-accent-line"><span>${word}</span>${HERO_ACCENT_MARKS}</span>`,
      )
    : escapeHtml(heroHeadingRaw);

  const hoursText = project.operating_hours?.trim() || "[Masukkan waktu operasi]";
  const addressText = project.business_address?.trim() || "[Masukkan alamat perniagaan]";
  const mapsUrl = normalizeHttpsUrl(project.google_maps_url);
  const year = new Date().getFullYear();

  const jsonLd = buildFoodEstablishmentJsonLd(spec, ctx, canonicalUrl, heroImg, seoDesc);

  const nameParts = businessName.trim().split(/\s+/);
  const brandTop = nameParts[0] || "RASA";
  const brandBot = nameParts.slice(1).join(" ") || "EXPRESS";

  const canonicalTag = canonicalUrl
    ? `\n<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    : "";

  const deliveryMethodHtml = [
    deliveryEnabled
      ? `<button type="button" class="re-method-opt is-active" data-method="Penghantaran" aria-pressed="true">Penghantaran${deliveryCharge > 0 ? ` (+${escapeHtml(formatMoney(deliveryCharge))})` : ""}</button>`
      : "",
    pickupEnabled
      ? `<button type="button" class="re-method-opt${!deliveryEnabled ? " is-active" : ""}" data-method="Ambil Sendiri" aria-pressed="${!deliveryEnabled ? "true" : "false"}">Ambil Sendiri</button>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const defaultMethod = deliveryEnabled ? "Penghantaran" : "Ambil Sendiri";

  const navLinks = `
    <a href="#hero" class="re-nav-active">Utama</a>
    <a href="#menu">Menu</a>
    <a href="#tentang">Tentang Kami</a>
    <a href="#hubungi">Hubungi</a>`;

  return `<!doctype html>
<html lang="ms">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(seoTitle)}</title>
<meta name="description" content="${escapeHtml(seoDesc)}" />
<meta name="robots" content="${escapeHtml(robots)}" />${canonicalTag}
<meta property="og:title" content="${escapeHtml(seo.og_title?.trim() || seoTitle)}" />
<meta property="og:description" content="${escapeHtml(seo.og_description?.trim() || seoDesc)}" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="ms_MY" />
<meta property="og:site_name" content="${escapeHtml(businessName)}" />
<meta property="og:image" content="${escapeHtml(ogImage)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(seo.og_title?.trim() || seoTitle)}" />
<meta name="twitter:description" content="${escapeHtml(seo.og_description?.trim() || seoDesc)}" />
<meta name="twitter:image" content="${escapeHtml(ogImage)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${escapeHtml(RASA_EXPRESS_FONTS_URL)}" />
<link rel="stylesheet" href="${escapeHtml(cssHref)}" />
<script type="application/ld+json">${jsonLd}</script>
</head>
<body class="re-body">
<div id="re-order-config" hidden
  data-business-name="${escapeHtml(businessName)}"
  data-whatsapp="${escapeHtml(waDigits)}"
  data-pickup="${pickupEnabled ? "1" : "0"}"
  data-delivery="${deliveryEnabled ? "1" : "0"}"
  data-default-method="${escapeHtml(defaultMethod)}"
  data-min-order="${escapeHtml(String(minOrder))}"
  data-delivery-charge="${escapeHtml(String(deliveryCharge))}"></div>

<header class="re-header" data-section="header">
  <div class="re-container re-header-in">
    <a class="re-brand" href="#hero" aria-label="${escapeHtml(businessName)} — Laman Utama">
      ${ICON_BOWL_LOGO_DARK}
      <span class="re-brand-stack">
        <span class="re-brand-top">${escapeHtml(brandTop.toUpperCase())}</span>
        <span class="re-brand-bot">${escapeHtml(brandBot.toUpperCase())}</span>
      </span>
    </a>
    <nav class="re-nav" aria-label="Navigasi Utama">${navLinks}</nav>
    <div class="re-header-actions">
      <button type="button" class="re-cart-trigger" id="re-open-cart" aria-label="Buka troli pesanan">
        ${ICON_BAG}
        <span class="re-cart-badge" id="re-cart-count" hidden>0</span>
      </button>
      <a class="re-btn re-btn-olive re-header-cta" href="${escapeLinkHref(waGeneralHref)}"${hasWa ? ' target="_blank" rel="noopener noreferrer"' : ""}>${ICON_WHATSAPP}<span>Pesan di WhatsApp</span></a>
      <details class="re-mobile-menu">
        <summary aria-label="Buka menu navigasi">${ICON_MENU_SVG}</summary>
        <div class="re-mobile-drawer">
          ${navLinks}
          <a class="re-btn re-btn-olive" href="${escapeLinkHref(waGeneralHref)}"${hasWa ? ' target="_blank" rel="noopener noreferrer"' : ""}>${ICON_WHATSAPP}<span>Pesan di WhatsApp</span></a>
        </div>
      </details>
    </div>
  </div>
</header>

<main>
  <!-- SECTION 2: HERO -->
  <section id="hero" class="re-hero" data-section="hero">
    <div class="re-hero-wrap">
      ${BOTANICAL_LEFT}
      <div class="re-hero-copy">
        <h1>${heroHeadingHtml}</h1>
        <p class="re-hero-lead">${escapeHtml(heroLead)}</p>
        <div class="re-hero-ctas">
          <a class="re-btn re-btn-outline" href="#menu"><span>Lihat Menu</span>${ICON_CHEVRON}</a>
          <a class="re-btn re-btn-terra" href="#menu">${ICON_WHATSAPP}<span>Pesan Sekarang</span></a>
        </div>
      </div>
      <div class="re-hero-media">
        <img src="${escapeHtml(heroImg)}" alt="${escapeHtml(heroSec?.image_alt?.trim() || `${businessName} — nasi lemak ayam berempah di atas daun pisang`)}" width="960" height="540" fetchpriority="high" />
      </div>
    </div>

    <!-- SECTION 3: TRUST / BENEFITS -->
    <div class="re-container re-trust-wrap" data-section="trust">
      <div class="re-trust-bar">
        <div class="re-trust-item">
          <span class="re-trust-icon">${ICON_CHEF_HAT}</span>
          <div><span>Dimasak Segar</span><span>Setiap Hari</span></div>
        </div>
        <div class="re-trust-item">
          <span class="re-trust-icon">${ICON_SCOOTER}</span>
          <div><span>Mudah Dipesan</span><span>Tanpa Aplikasi</span></div>
        </div>
        <div class="re-trust-item">
          <span class="re-trust-icon">${ICON_WHATSAPP_LG}</span>
          <div><span>Terus ke WhatsApp</span><span class="re-trust-sub">Berbual &amp; Tempah</span></div>
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 4: DIGITAL FOOD MENU -->
  <section id="menu" class="re-section" data-section="menu">
    <div class="re-container">
      <div class="re-section-head">
        <div class="re-heading-ornament">
          ${BOTANICAL_SPRIG_LEFT}
          <h2>${escapeHtml(menuSec?.heading?.trim() || "Menu Pilihan Kami")}</h2>
          ${BOTANICAL_SPRIG_RIGHT}
        </div>
        <p>${escapeHtml(menuSec?.description?.trim() || "Hidangan popular yang ramai suka, sedia untuk dipesan sekarang.")}</p>
      </div>
      <div class="re-filters" role="group" aria-label="Tapis kategori menu">${filterButtonsHtml}</div>
      <div class="re-menu-grid">
        ${menuCardsHtml}
      </div>
    </div>
  </section>

  <!-- SECTION 5: HOW TO ORDER -->
  <section class="re-section" style="padding-top: 10px; padding-bottom: 36px;" data-section="cara-pesan">
    <div class="re-container">
      <div class="re-steps-bar">
        <div class="re-steps-title">
          <h2>Cara Pesan<br />Sangat Mudah</h2>
          ${BRUSH_UNDERLINE}
        </div>
        <div class="re-steps-list">
          <div class="re-step-item">
            <div class="re-step-top"><span class="re-step-num">1</span>${ICON_CLIPBOARD}</div>
            <p class="re-step-text">Pilih menu kegemaran anda.</p>
          </div>
          <span class="re-step-arrow">${ICON_CHEVRON}</span>
          <div class="re-step-item">
            <div class="re-step-top"><span class="re-step-num">2</span>${ICON_WHATSAPP_LG}</div>
            <p class="re-step-text">Tekan Pesan WhatsApp.</p>
          </div>
          <span class="re-step-arrow">${ICON_CHEVRON}</span>
          <div class="re-step-item">
            <div class="re-step-top"><span class="re-step-num">3</span>${ICON_CHECK_CIRCLE}</div>
            <p class="re-step-text">Hantar pesanan kepada kami di WhatsApp.</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 6: ABOUT BUSINESS -->
  <section id="tentang" class="re-section" style="padding-top: 20px; padding-bottom: 36px;" data-section="tentang">
    <div class="re-container">
      <div class="re-about-grid">
        <div class="re-about-media">
          <img src="${escapeHtml(aboutImg)}" alt="${escapeHtml(aboutSec?.image_alt?.trim() || `Masakan tradisi ${businessName} yang dimasak segar`)}" width="800" height="500" loading="lazy" />
        </div>
        <div class="re-about-copy">
          <span class="re-about-label">Tentang Kami</span>
          <h2>${escapeHtml(aboutSec?.heading?.trim() || businessName)}</h2>
          <p>${escapeHtml(aboutSec?.description?.trim() || `${businessName} menyajikan hidangan kegemaran tempatan dengan resipi asli dan bahan segar. Kami komited menyediakan makanan yang enak, berkualiti dan mudah dipesan terus melalui WhatsApp.`)}</p>
          <div class="re-about-values">
            <span class="re-value-item">${ICON_LEAF_SM}<span>Resipi Tradisi</span></span>
            <span class="re-value-item">${ICON_BOWL_SM}<span>Bahan Segar</span></span>
            <span class="re-value-item">${ICON_HEART_SM}<span>Rasa Yang Memuaskan</span></span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 7: BRAND PROMOTIONAL BANNER -->
  <section class="re-section" style="padding-top: 6px; padding-bottom: 24px;" data-section="promo">
    <div class="re-container">
      <div class="re-promo-banner">
        <div class="re-promo-copy">
          <h2>Rasa Asli,<br />Dibuat Dengan Hati</h2>
          <span class="re-promo-divider" aria-hidden="true"></span>
          <p>Hidangan tempatan yang menyelerakan, sesuai untuk makan bersama keluarga.</p>
        </div>
        <div class="re-promo-media">
          <img src="${escapeHtml(promoImg)}" alt="Ayam bakar berempah segar di atas daun pisang" width="800" height="450" loading="lazy" />
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 8: CONTACT INFORMATION -->
  <section id="hubungi" class="re-contact-section" data-section="hubungi">
    <div class="re-container">
      <div class="re-contact-grid">
        <div class="re-contact-item">
          <span class="re-contact-icon is-terra">${ICON_WHATSAPP_LG}</span>
          <div>
            <p class="re-contact-label">Pesan Sekarang di WhatsApp</p>
            <p class="re-contact-val">${
              hasWa
                ? `<a class="re-wa-big" href="${escapeLinkHref(waGeneralHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(waRaw)}</a>`
                : `<span>[Masukkan nombor WhatsApp]</span>`
            }</p>
          </div>
        </div>
        <div class="re-contact-item">
          <span class="re-contact-icon">${ICON_CLOCK}</span>
          <div>
            <p class="re-contact-label">Waktu Operasi</p>
            <p class="re-contact-val">${escapeHtml(hoursText)}</p>
          </div>
        </div>
        <div class="re-contact-item">
          <span class="re-contact-icon is-terra">${ICON_PIN}</span>
          <div>
            <p class="re-contact-label">Lokasi Kami</p>
            <p class="re-contact-val">${escapeHtml(addressText)}</p>
            ${
              mapsUrl
                ? `<a class="re-maps-link" href="${escapeLinkHref(mapsUrl)}" target="_blank" rel="noopener noreferrer">Lihat di Google Maps</a>`
                : ""
            }
          </div>
        </div>
      </div>
    </div>
  </section>
</main>

<!-- SECTION 9: FOOTER -->
<footer class="re-footer" data-section="footer">
  ${BOTANICAL_FOOTER}
  <div class="re-container re-footer-in">
    <div class="re-footer-top">
      <a class="re-brand re-footer-brand" href="#hero" aria-label="${escapeHtml(businessName)}">
        ${ICON_BOWL_LOGO_LIGHT}
        <span class="re-brand-stack">
          <span class="re-brand-top">${escapeHtml(brandTop.toUpperCase())}</span>
          <span class="re-brand-bot">${escapeHtml(brandBot.toUpperCase())}</span>
        </span>
      </a>
      <nav class="re-footer-nav" aria-label="Pautan Footer">
        <a href="#hero">Utama</a>
        <a href="#menu">Menu</a>
        <a href="#tentang">Tentang Kami</a>
        <a href="#hubungi">Hubungi</a>
      </nav>
      ${buildSocialLinksHtml(project)}
    </div>
    <div class="re-footer-bottom">
      &copy; ${year} ${escapeHtml(businessName)}. Hak Cipta Terpelihara.
    </div>
  </div>
</footer>

<!-- Floating WhatsApp Button -->
<a class="re-float-wa" href="${escapeLinkHref(waGeneralHref)}"${hasWa ? ' target="_blank" rel="noopener noreferrer"' : ""} aria-label="Pesan melalui WhatsApp">
  ${ICON_WHATSAPP_LG}
</a>

<!-- Sticky Bottom Cart Summary Bar -->
<div class="re-sticky-bar" id="re-sticky-bar" hidden>
  <span class="re-sticky-summary" id="re-sticky-summary">0 item &middot; RM0.00</span>
  <button type="button" class="re-sticky-btn" id="re-sticky-open">Semak Pesanan</button>
</div>

<div class="re-toast" id="re-toast" role="status" aria-live="polite" hidden></div>

<!-- Client-side Cart & WhatsApp Order Drawer -->
<div class="re-drawer-backdrop" id="re-cart-backdrop" hidden>
  <div class="re-drawer" id="re-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="re-drawer-title">
    <div class="re-drawer-head">
      <h2 id="re-drawer-title">Ringkasan Pesanan</h2>
      <button type="button" class="re-drawer-close" id="re-close-cart" aria-label="Tutup troli">${ICON_CLOSE}</button>
    </div>
    <div class="re-drawer-body">
      <div class="re-empty-cart" id="re-empty-cart">
        ${ICON_BAG}
        <p>Troli anda masih kosong. Pilih hidangan kegemaran untuk mula memesan.</p>
        <button type="button" class="re-btn re-btn-terra re-btn-sm" id="re-browse-menu">Lihat Menu</button>
      </div>
      <div id="re-cart-items"></div>

      <div class="re-order-fields" id="re-order-fields" hidden>
        ${
          deliveryMethodHtml
            ? `<div class="re-field"><label>Kaedah Penerimaan</label><div class="re-method-row" role="group" aria-label="Kaedah penerimaan">${deliveryMethodHtml}</div></div>`
            : ""
        }
        <div class="re-field">
          <label for="re-cust-name">Nama</label>
          <input id="re-cust-name" type="text" placeholder="Contoh: Aina Rahman" autocomplete="name" />
        </div>
        <div class="re-field" id="re-address-wrap"${!deliveryEnabled ? " hidden" : ""}>
          <label for="re-cust-address">Alamat Penghantaran</label>
          <textarea id="re-cust-address" placeholder="No. rumah, jalan, kawasan"></textarea>
        </div>
        <div class="re-min-warn" id="re-min-warn" hidden></div>
        <div class="re-no-wa-box" id="re-no-wa-box" hidden>
          <strong>Nombor WhatsApp belum ditetapkan oleh pemilik.</strong>
          <div class="re-msg-preview" id="re-msg-preview"></div>
          <button type="button" class="re-btn re-btn-outline re-btn-sm" id="re-copy-msg" style="width:100%;">Salin Mesej Pesanan</button>
        </div>
      </div>
    </div>
    <div class="re-drawer-foot" id="re-drawer-foot" hidden>
      <div class="re-sum-row"><span>Subtotal</span><span id="re-subtotal">RM0.00</span></div>
      <div class="re-sum-row" id="re-delivery-row" hidden><span>Caj Penghantaran</span><span id="re-delivery-fee">RM0.00</span></div>
      <div class="re-sum-row is-total"><span>Jumlah Anggaran</span><span id="re-grand-total">RM0.00</span></div>
      <a class="re-btn re-btn-terra" id="re-send-wa" href="#menu" target="_blank" rel="noopener noreferrer" style="width:100%; margin-top:4px;">${ICON_WHATSAPP}<span>Hantar Pesanan di WhatsApp</span></a>
    </div>
  </div>
</div>

<script>
(function () {
  var cfg = document.getElementById('re-order-config');
  if (!cfg) return;
  var waDigits = (cfg.getAttribute('data-whatsapp') || '').replace(/\\D+/g, '');
  var minOrder = parseFloat(cfg.getAttribute('data-min-order') || '0') || 0;
  var deliveryFee = parseFloat(cfg.getAttribute('data-delivery-charge') || '0') || 0;
  var selectedMethod = cfg.getAttribute('data-default-method') || 'Penghantaran';
  var cart = [];

  var backdrop = document.getElementById('re-cart-backdrop');
  var countEl = document.getElementById('re-cart-count');
  var stickyBar = document.getElementById('re-sticky-bar');
  var stickySum = document.getElementById('re-sticky-summary');
  var emptyEl = document.getElementById('re-empty-cart');
  var itemsEl = document.getElementById('re-cart-items');
  var fieldsEl = document.getElementById('re-order-fields');
  var footEl = document.getElementById('re-drawer-foot');
  var subEl = document.getElementById('re-subtotal');
  var delRow = document.getElementById('re-delivery-row');
  var delEl = document.getElementById('re-delivery-fee');
  var totEl = document.getElementById('re-grand-total');
  var minWarn = document.getElementById('re-min-warn');
  var noWaBox = document.getElementById('re-no-wa-box');
  var previewEl = document.getElementById('re-msg-preview');
  var sendBtn = document.getElementById('re-send-wa');
  var nameInput = document.getElementById('re-cust-name');
  var addrWrap = document.getElementById('re-address-wrap');
  var addrInput = document.getElementById('re-cust-address');
  var toastEl = document.getElementById('re-toast');
  var toastTimer;

  function rm(n) { return 'RM' + Number(n || 0).toFixed(2); }
  function parsePrice(str) {
    var m = String(str || '').replace(/,/g, '').match(/\\d+(?:\\.\\d{1,2})?/);
    return m ? parseFloat(m[0]) : 0;
  }
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }
  function openDrawer() {
    if (!backdrop) return;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    if (!backdrop) return;
    backdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function buildMessage() {
    var subtotal = 0;
    var lines = ['Assalamualaikum.', '', 'Saya ingin membuat pesanan:', ''];
    for (var i = 0; i < cart.length; i++) {
      var item = cart[i];
      subtotal += item.price * item.qty;
      lines.push((i + 1) + '. ' + item.name);
      lines.push('   Kuantiti: ' + item.qty);
      lines.push('   Harga: ' + rm(item.price));
      lines.push('');
    }
    var charge = (selectedMethod === 'Penghantaran' && deliveryFee > 0) ? deliveryFee : 0;
    if (charge > 0) {
      lines.push('Caj penghantaran: ' + rm(charge));
    }
    lines.push('Jumlah anggaran: ' + rm(subtotal + charge));
    lines.push('');
    lines.push('Nama: ' + (nameInput ? nameInput.value.trim() : ''));
    if (selectedMethod === 'Penghantaran') {
      lines.push('Alamat penghantaran: ' + (addrInput ? addrInput.value.trim() : ''));
    }
    lines.push('Kaedah penerimaan: ' + selectedMethod);
    lines.push('');
    lines.push('Terima kasih.');
    return lines.join('\\n');
  }

  function renderCart() {
    var totalQty = 0;
    var subtotal = 0;
    for (var i = 0; i < cart.length; i++) {
      totalQty += cart[i].qty;
      subtotal += cart[i].price * cart[i].qty;
    }
    if (countEl) {
      countEl.textContent = String(totalQty);
      countEl.hidden = totalQty === 0;
    }
    var charge = (selectedMethod === 'Penghantaran' && deliveryFee > 0 && cart.length > 0) ? deliveryFee : 0;
    var grand = subtotal + charge;

    if (stickyBar && stickySum) {
      stickyBar.hidden = totalQty === 0;
      stickySum.textContent = totalQty + ' item \\u00b7 ' + rm(grand);
    }

    var isEmpty = cart.length === 0;
    if (emptyEl) emptyEl.hidden = !isEmpty;
    if (fieldsEl) fieldsEl.hidden = isEmpty;
    if (footEl) footEl.hidden = isEmpty;
    if (itemsEl) {
      itemsEl.innerHTML = '';
      for (var j = 0; j < cart.length; j++) {
        (function (entry) {
          var row = document.createElement('div');
          row.className = 're-cart-item';
          var info = document.createElement('div');
          var title = document.createElement('p');
          title.className = 're-cart-item-name';
          title.textContent = entry.name;
          var meta = document.createElement('p');
          meta.className = 're-cart-item-meta';
          meta.textContent = rm(entry.price) + ' \\u00d7 ' + entry.qty + ' = ' + rm(entry.price * entry.qty);
          info.appendChild(title);
          info.appendChild(meta);

          var ctrl = document.createElement('div');
          ctrl.className = 're-cart-item-ctrl';
          var bMin = document.createElement('button');
          bMin.type = 'button';
          bMin.className = 're-cart-mini-btn';
          bMin.setAttribute('aria-label', 'Kurangkan ' + entry.name);
          bMin.textContent = '\\u2212';
          bMin.addEventListener('click', function () {
            entry.qty -= 1;
            if (entry.qty <= 0) cart = cart.filter(function (c) { return c.key !== entry.key; });
            renderCart();
          });
          var qSpan = document.createElement('span');
          qSpan.className = 're-qty-val';
          qSpan.textContent = String(entry.qty);
          var bPlus = document.createElement('button');
          bPlus.type = 'button';
          bPlus.className = 're-cart-mini-btn';
          bPlus.setAttribute('aria-label', 'Tambah ' + entry.name);
          bPlus.textContent = '+';
          bPlus.addEventListener('click', function () {
            if (entry.qty < 99) entry.qty += 1;
            renderCart();
          });
          var bDel = document.createElement('button');
          bDel.type = 'button';
          bDel.className = 're-cart-del-btn';
          bDel.setAttribute('aria-label', 'Buang ' + entry.name);
          bDel.textContent = '\\u00d7';
          bDel.addEventListener('click', function () {
            cart = cart.filter(function (c) { return c.key !== entry.key; });
            renderCart();
          });
          ctrl.appendChild(bMin);
          ctrl.appendChild(qSpan);
          ctrl.appendChild(bPlus);
          ctrl.appendChild(bDel);

          row.appendChild(info);
          row.appendChild(ctrl);
          itemsEl.appendChild(row);
        })(cart[j]);
      }
    }

    if (subEl) subEl.textContent = rm(subtotal);
    if (delRow && delEl) {
      delRow.hidden = charge === 0;
      delEl.textContent = rm(charge);
    }
    if (totEl) totEl.textContent = rm(grand);

    if (minWarn) {
      if (minOrder > 0 && subtotal < minOrder && !isEmpty) {
        minWarn.hidden = false;
        minWarn.textContent = 'Pesanan minimum ialah ' + rm(minOrder) + '. Tambah ' + rm(minOrder - subtotal) + ' lagi.';
      } else {
        minWarn.hidden = true;
      }
    }

    var msg = buildMessage();
    if (previewEl) previewEl.textContent = msg;
    if (waDigits.length >= 8) {
      if (noWaBox) noWaBox.hidden = true;
      if (sendBtn) {
        sendBtn.hidden = false;
        sendBtn.setAttribute('href', 'https://wa.me/' + waDigits + '?text=' + encodeURIComponent(msg));
      }
    } else {
      if (noWaBox) noWaBox.hidden = false;
      if (sendBtn) {
        sendBtn.hidden = true;
        sendBtn.setAttribute('href', '#menu');
      }
    }
  }

  // Category filter pills
  var filterBtns = document.querySelectorAll('.re-filter-btn');
  var cards = document.querySelectorAll('.re-menu-card');
  for (var f = 0; f < filterBtns.length; f++) {
    filterBtns[f].addEventListener('click', function () {
      var slug = this.getAttribute('data-filter') || 'semua';
      for (var k = 0; k < filterBtns.length; k++) {
        var active = filterBtns[k] === this;
        filterBtns[k].classList.toggle('is-active', active);
        filterBtns[k].setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      for (var c = 0; c < cards.length; c++) {
        var cardCat = cards[c].getAttribute('data-category') || '';
        cards[c].hidden = slug !== 'semua' && cardCat !== slug;
      }
    });
  }

  // Card quantity controls & Add to Cart (reads live DOM for GrapesJS resilience)
  for (var m = 0; m < cards.length; m++) {
    (function (card) {
      var valEl = card.querySelector('[data-qty-val]');
      var btnMin = card.querySelector('[data-qty-minus]');
      var btnPlus = card.querySelector('[data-qty-plus]');
      var btnAdd = card.querySelector('[data-add-to-cart]');
      if (btnMin && valEl) {
        btnMin.addEventListener('click', function () {
          var v = Math.max(1, (parseInt(valEl.textContent || '1', 10) || 1) - 1);
          valEl.textContent = String(v);
        });
      }
      if (btnPlus && valEl) {
        btnPlus.addEventListener('click', function () {
          var v = Math.min(99, (parseInt(valEl.textContent || '1', 10) || 1) + 1);
          valEl.textContent = String(v);
        });
      }
      if (btnAdd && valEl) {
        btnAdd.addEventListener('click', function () {
          var key = card.getAttribute('data-item-key') || 'item';
          var titleEl = card.querySelector('.re-card-title');
          var priceEl = card.querySelector('.re-card-price');
          var name = titleEl ? titleEl.textContent.trim() : 'Hidangan';
          var price = parsePrice(priceEl ? priceEl.textContent : '0');
          var qty = Math.max(1, parseInt(valEl.textContent || '1', 10) || 1);
          var existing = null;
          for (var i = 0; i < cart.length; i++) {
            if (cart[i].key === key) { existing = cart[i]; break; }
          }
          if (existing) {
            existing.name = name;
            existing.price = price;
            existing.qty = Math.min(99, existing.qty + qty);
          } else {
            cart.push({ key: key, name: name, price: price, qty: qty });
          }
          renderCart();
          showToast(name + ' (' + qty + ') ditambah ke troli');
        });
      }
    })(cards[m]);
  }

  // Delivery vs Pickup selector
  var methodBtns = document.querySelectorAll('.re-method-opt');
  for (var mb = 0; mb < methodBtns.length; mb++) {
    methodBtns[mb].addEventListener('click', function () {
      selectedMethod = this.getAttribute('data-method') || 'Penghantaran';
      for (var k = 0; k < methodBtns.length; k++) {
        var active = methodBtns[k] === this;
        methodBtns[k].classList.toggle('is-active', active);
        methodBtns[k].setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      if (addrWrap) addrWrap.hidden = selectedMethod !== 'Penghantaran';
      renderCart();
    });
  }

  if (nameInput) nameInput.addEventListener('input', renderCart);
  if (addrInput) addrInput.addEventListener('input', renderCart);

  var openBtn = document.getElementById('re-open-cart');
  var stickyOpenBtn = document.getElementById('re-sticky-open');
  var closeBtn = document.getElementById('re-close-cart');
  var browseBtn = document.getElementById('re-browse-menu');
  var copyBtn = document.getElementById('re-copy-msg');

  if (openBtn) openBtn.addEventListener('click', openDrawer);
  if (stickyOpenBtn) stickyOpenBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (browseBtn) browseBtn.addEventListener('click', function () { closeDrawer(); location.hash = '#menu'; });
  if (backdrop) {
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeDrawer(); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && backdrop && !backdrop.hidden) closeDrawer();
  });
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var msg = buildMessage();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () { showToast('Mesej pesanan disalin'); }, function () {});
      }
    });
  }

  renderCart();
})();
</script>
</body>
</html>`;
}
