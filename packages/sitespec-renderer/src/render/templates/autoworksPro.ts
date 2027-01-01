/**
 * Dedicated renderer for GOSME Pilot-1 — AutoWorks Pro v1.0 (`autoworks-pro`).
 *
 * Phase 2 upgrade: Professional Malaysian copywriting (all 8 sections), complete SEO Foundation
 * (editable metadata, canonical, OG/Twitter, AutoRepair JSON-LD, robots.txt & sitemap.xml helpers),
 * WCAG AA CTA contrast remediation (#C2410C on white-text interactive controls while preserving
 * Safety Orange #EA580C brand identity), and full SiteSpec / GrapesJS editability.
 *
 * Visual reference: Owner-approved Master Mockup AutoWorks Pro v1.0 (1 Jan 2027, LOCKED).
 * Design tokens:
 *   - Safety Orange (brand/decorative): #EA580C
 *   - Accessible CTA fill (WCAG AA 5.18:1): #C2410C (hover #9A3412, active #7C2D12)
 *   - Deep Slate:    #1E293B (darker ink/footer #0F172A)
 *   - Clean Surface: #F8FAFC / #FFFFFF / #EEF2F6
 *   - Typography:    Outfit (headings) + Work Sans (body & UI)
 */
import { businessDisplayName, resolveContactRef } from "../../contact/resolver.js";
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
import {
  ICON_MENU_SVG,
  escapeLinkHref,
  safeHex,
} from "./sharedHelpers.js";

export const AUTOWORKS_PRO_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Work+Sans:wght@400;500;600;700&display=swap";

/**
 * Structured keyword mapping for Malaysian automotive workshops.
 * Local patterns intentionally use `[lokasi]` placeholder — never inject fake locations.
 */
export const AUTOWORKS_PRO_KEYWORD_MAP = {
  primary: ["bengkel kereta", "servis kereta", "pembaikan kereta"],
  secondary: [
    "servis berkala kereta",
    "pemeriksaan enjin",
    "servis brek kereta",
    "pembaikan aircond kereta",
    "diagnostik kereta",
  ],
  local: [
    "bengkel kereta [lokasi]",
    "servis kereta [lokasi]",
    "bengkel kereta berhampiran",
  ],
} as const;

// Clean inline SVGs (consistent stroke weight, decorative aria-hidden="true")
const ICON_LOGO_MARK = `<svg class="awp-logo-svg" width="46" height="32" viewBox="0 0 64 40" fill="none" aria-hidden="true"><path d="M12 29a18 18 0 0 1 31-14" stroke="#EA580C" stroke-width="5" stroke-linecap="round"/><path d="M20 7l3-4h6l2 5M10 13l-4 1-1 5 4 2" stroke="#EA580C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 27c2-4 6-7 13-8h17c6 0 11 3 15 8h4v5H8v-5h2Z" fill="#0F172A"/><path d="M24 20l4-4h12l6 4H24Z" fill="#F8FAFC" opacity=".9"/><circle cx="20" cy="31" r="4.5" fill="#F8FAFC" stroke="#0F172A" stroke-width="2.5"/><circle cx="46" cy="31" r="4.5" fill="#F8FAFC" stroke="#0F172A" stroke-width="2.5"/></svg>`;
const ICON_CLOCK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_CALENDAR = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`;
const ICON_WHATSAPP = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_PIN = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_PIN_SM = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_CLOCK_LG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const ICON_PHONE_LG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_CHEVRON = `<svg class="awp-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
const ICON_SEARCH = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
const ICON_CLIPBOARD = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`;
const ICON_SHIELD_GEAR = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`;
const ICON_STEP_ARROW = `<svg class="awp-step-arrow" width="120" height="14" viewBox="0 0 120 14" fill="none" aria-hidden="true"><line x1="0" y1="7" x2="112" y2="7" stroke="#64748B" stroke-width="1.5"/><path d="M108 2l8 5-8 5" stroke="#94A3B8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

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

function renderBrandLockup(brand: string, dark = false): string {
  const clean = brand.trim() || "AutoWorks Pro";
  if (/^autoworks\s+pro$/i.test(clean)) {
    return `<span class="awp-brand-word${dark ? " awp-brand-word--dark" : ""}">AutoWorks <span class="awp-brand-accent">Pro</span></span>`;
  }
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    const last = parts.pop()!;
    return `<span class="awp-brand-word${dark ? " awp-brand-word--dark" : ""}">${escapeHtml(parts.join(" "))} <span class="awp-brand-accent">${escapeHtml(last)}</span></span>`;
  }
  return `<span class="awp-brand-word${dark ? " awp-brand-word--dark" : ""}">${escapeHtml(clean)}</span>`;
}

function renderEditableImg(
  src: string | undefined,
  alt: string,
  className: string,
  dims: { width: number; height: number },
  eager = false,
): string {
  if (src) {
    const loadingAttr = eager
      ? 'fetchpriority="high" decoding="async"'
      : 'loading="lazy" decoding="async"';
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${dims.width}" height="${dims.height}" ${loadingAttr} />`;
  }
  return `<div class="awp-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function whatsappHrefFor(ctx: RenderContext, message: string): string {
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  if (wa.status === "ok") {
    return `${wa.href}?text=${encodeURIComponent(message)}`;
  }
  return "#hubungi";
}

function phoneHrefFor(ctx: RenderContext): { href: string; display: string; isReal: boolean } {
  const phone = resolveContactRef("primary_phone", ctx.project);
  if (phone.status === "ok" && ctx.project.primary_phone) {
    return {
      href: phone.href,
      display: ctx.project.primary_phone.trim(),
      isReal: true,
    };
  }
  return {
    href: "#hubungi",
    display: "03-XXXX XXXX (boleh disunting)",
    isReal: false,
  };
}

function resolveCanonicalUrl(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
): string | null {
  const explicit = normalizeHttpsUrl(page.seo?.canonical_url ?? spec.seo?.canonical_url);
  if (explicit) return explicit;
  const base = normalizeBaseOriginUrl(ctx.project.public_url);
  if (!base) return null;
  return page.slug === "home" ? `${base}/` : `${base}/${encodeURIComponent(page.slug)}.html`;
}

function resolveSeoMetadata(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  brand: string,
  heroDesc: string,
  heroImageUrl: string | undefined,
): {
  title: string;
  description: string;
  canonicalUrl: string | null;
  ogTitle: string;
  ogDescription: string;
  ogImage: string | null;
  robots: string;
} {
  const mergedSeo: SiteSpecSeo = {
    ...(spec.seo ?? {}),
    ...(page.seo ?? {}),
  };
  const title =
    mergedSeo.title?.trim() ||
    `${page.title} — ${brand} | Bengkel Servis & Pembaikan Kereta`;
  const description = (mergedSeo.description?.trim() || heroDesc).slice(0, 160);
  const canonicalUrl = resolveCanonicalUrl(spec, page, ctx);
  const ogTitle = mergedSeo.og_title?.trim() || title;
  const ogDescription = (mergedSeo.og_description?.trim() || description).slice(0, 200);
  const rawOgImage = mergedSeo.og_image?.trim() || heroImageUrl || null;
  const ogImage = rawOgImage ? rawOgImage : null;
  const robots = mergedSeo.robots?.trim() || "index, follow";
  return { title, description, canonicalUrl, ogTitle, ogDescription, ogImage, robots };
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

function buildAutoRepairJsonLd(
  spec: SiteSpecV11,
  ctx: RenderContext,
  brand: string,
  description: string,
  canonicalUrl: string | null,
  imageUrl: string | null,
): string {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    name: brand,
    description,
    inLanguage: spec.site.language || "ms",
  };
  const safeUrl = canonicalUrl || normalizeHttpsUrl(ctx.project.public_url);
  if (safeUrl) {
    schema.url = safeUrl;
  }
  if (ctx.project.primary_phone?.trim()) {
    schema.telephone = ctx.project.primary_phone.trim();
  }
  if (ctx.project.primary_email?.trim()) {
    schema.email = ctx.project.primary_email.trim();
  }
  if (ctx.project.business_address?.trim()) {
    schema.address = {
      "@type": "PostalAddress",
      streetAddress: ctx.project.business_address.trim(),
      addressCountry: "MY",
    };
  }
  if (hasValidGeo(ctx.project)) {
    schema.geo = {
      "@type": "GeoCoordinates",
      latitude: ctx.project.geo_lat,
      longitude: ctx.project.geo_lng,
    };
  }
  if (ctx.project.operating_hours?.trim()) {
    schema.openingHours = ctx.project.operating_hours.trim();
  }
  if (ctx.project.price_range?.trim()) {
    schema.priceRange = ctx.project.price_range.trim();
  }
  if (imageUrl) {
    schema.image = imageUrl;
  }
  // Safe JSON serialization avoiding closing </script> breakout
  const json = JSON.stringify(schema).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

/**
 * Pure Technical SEO helper: generates `robots.txt` for an AutoWorks Pro site.
 * Only references `sitemap.xml` when a real `https://` public base URL is provided.
 */
export function buildAutoWorksProRobotsTxt(publicBaseUrl?: string | null): string {
  const base = normalizeBaseOriginUrl(publicBaseUrl);
  const lines = ["User-agent: *", "Allow: /"];
  if (base) {
    lines.push("", `Sitemap: ${base}/sitemap.xml`);
  }
  return `${lines.join("\n")}\n`;
}

/**
 * Pure Technical SEO helper: generates `sitemap.xml` containing ONLY real indexable `https://` URLs.
 * Returns `null` when no valid `https://` base URL exists (never emits placeholder domains).
 */
export function buildAutoWorksProSitemapXml(
  spec: SiteSpecV11,
  publicBaseUrl?: string | null,
  lastModIso?: string,
): string | null {
  const base = normalizeBaseOriginUrl(publicBaseUrl);
  if (!base) return null;

  const validDate =
    lastModIso && /^\d{4}-\d{2}-\d{2}$/.test(lastModIso) ? lastModIso : null;
  const entries: string[] = [];

  for (const page of spec.pages) {
    const robots = (page.seo?.robots ?? spec.seo?.robots ?? "index, follow").toLowerCase();
    if (robots.includes("noindex")) continue;

    const explicitCanonical = normalizeHttpsUrl(page.seo?.canonical_url);
    const loc =
      explicitCanonical ||
      (page.slug === "home" ? `${base}/` : `${base}/${encodeURIComponent(page.slug)}.html`);

    const parts = [`  <url>`, `    <loc>${escapeHtml(loc)}</loc>`];
    if (validDate) {
      parts.push(`    <lastmod>${escapeHtml(validDate)}</lastmod>`);
    }
    parts.push(`  </url>`);
    entries.push(parts.join("\n"));
  }

  if (entries.length === 0) return null;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

const DEFAULT_SERVICES: ReadonlyArray<SiteSpecItem> = [
  {
    heading: "Servis Berkala",
    description:
      "Penukaran minyak enjin, penapis dan pemeriksaan keselamatan asas untuk mencegah kehausan awal serta memastikan enjin kekal lancar.",
    image_ref: "service-periodic",
    alt: "Servis berkala penukaran minyak enjin kereta di bengkel",
    cta_label: "Tanya harga",
  },
  {
    heading: "Diagnostik & Enjin",
    description:
      "Imbasan komputer untuk mengesan punca lampu amaran, enjin semput atau penggunaan minyak tinggi sebelum kerosakan menjadi lebih serius.",
    image_ref: "service-diagnostic",
    alt: "Diagnostik komputer dan pemeriksaan sistem enjin kereta",
    cta_label: "Tanya harga",
  },
  {
    heading: "Brek & Suspensi",
    description:
      "Pemeriksaan dan penggantian pad brek, cakera serta penyerap hentak (absorber) bagi mengatasi bunyi geseran, getaran dan memastikan kawalan stabil.",
    image_ref: "service-brake",
    alt: "Pemeriksaan pad brek, cakera dan sistem suspensi kenderaan",
    cta_label: "Tanya harga",
  },
  {
    heading: "Aircond & Elektrikal",
    description:
      "Penyelesaian masalah aircond kurang sejuk, kebocoran gas, bateri dan sistem elektrik supaya kabin kekal dingin serta pemanduan lebih selesa.",
    image_ref: "service-aircond",
    alt: "Pemeriksaan tekanan gas aircond dan sistem elektrikal kereta",
    cta_label: "Tanya harga",
  },
];

const DEFAULT_PROCESS_STEPS: ReadonlyArray<SiteSpecItem> = [
  {
    heading: "Hubungi & tempah pemeriksaan",
    description:
      "Hubungi kami melalui WhatsApp atau telefon untuk memilih slot pemeriksaan yang sesuai dengan jadual anda.",
  },
  {
    heading: "Terima pemeriksaan & sebut harga",
    description:
      "Kami periksa kenderaan anda, terangkan punca masalah sebenar dan berikan sebut harga telus dahulu sebelum kerja bermula.",
  },
  {
    heading: "Pembaikan & semakan akhir",
    description:
      "Kerja pembaikan dijalankan dengan teliti dan kenderaan melalui semakan akhir sebelum diserahkan kepada anda.",
  },
];

const DEFAULT_ABOUT_PILLARS: ReadonlyArray<SiteSpecItem> = [
  {
    heading: "Pemeriksaan teliti",
    description:
      "Mengenal pasti punca sebenar menggunakan peralatan diagnostik yang sesuai sebelum sebarang cadangan dibuat.",
  },
  {
    heading: "Penerangan sebelum pembaikan",
    description:
      "Kami jelaskan keadaan komponen, pilihan penyelesaian dan anggaran kos dahulu tanpa caj tersembunyi.",
  },
  {
    heading: "Semakan sebelum serahan",
    description:
      "Setiap kenderaan disemak semula selepas pembaikan bagi memastikan ia selamat dan sedia dipandu.",
  },
];

const DEFAULT_GALLERY: ReadonlyArray<SiteSpecItem> = [
  {
    heading: "Ruang kerja dan lif hidraulik bengkel",
    alt: "Ruang kerja bengkel kereta dengan lif hidraulik dan kenderaan di bay servis",
    image_ref: "gallery-bay",
  },
  {
    heading: "Mekanik menjalankan pemeriksaan enjin",
    alt: "Mekanik menjalankan pemeriksaan enjin dan imbasan tablet di bengkel",
    image_ref: "hero-mechanic",
  },
  {
    heading: "Pemeriksaan cakera dan pad brek",
    alt: "Proses pemeriksaan ketebalan cakera dan pad brek kenderaan",
    image_ref: "service-brake",
  },
  {
    heading: "Pengimbasan diagnostik komputer kenderaan",
    alt: "Diagnostik enjin menggunakan peranti imbasan komputer automotif",
    image_ref: "service-diagnostic",
  },
];

const DEFAULT_FAQS: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "Perlu buat temujanji sebelum datang ke bengkel?",
    a: "Temujanji digalakkan supaya ruang kerja dan slot pemeriksaan tersedia tanpa perlu menunggu lama. Pelanggan walk-in tetap dialu-alukan tertakluk kepada kapasiti bengkel pada hari tersebut.",
  },
  {
    q: "Adakah sebut harga diberikan sebelum kerja pembaikan bermula?",
    a: "Ya. Selepas pemeriksaan dilakukan, kami akan menerangkan punca masalah dan menyediakan anggaran kos secara jelas. Tiada kerja pembaikan atau penggantian alat ganti dijalankan tanpa persetujuan anda.",
  },
  {
    q: "Berapa lama masa diperlukan untuk pemeriksaan atau servis berkala?",
    a: "Pemeriksaan asas atau diagnostik komputer lazimnya mengambil masa sekitar 30 hingga 60 minit, manakala servis berkala bergantung kepada jenis kenderaan serta skop penyelenggaraan yang dipilih.",
  },
  {
    q: "Bolehkah saya hantar kereta jika lampu amaran (check engine) menyala?",
    a: "Ya. Anda boleh menghubungi kami untuk slot diagnostik komputer bagi membaca kod ralat dan mengenal pasti punca sebenar lampu amaran sebelum kerosakan menjadi lebih serius.",
  },
  {
    q: "Apakah jenis servis dan pembaikan kereta yang disediakan?",
    a: "Kami mengendalikan servis berkala, diagnostik dan pemeriksaan enjin, sistem brek dan suspensi, serta servis aircond dan pemeriksaan elektrikal asas kenderaan.",
  },
  {
    q: "Adakah pilihan alat ganti dibincangkan mengikut keperluan dan bajet saya?",
    a: "Ya. Setiap pilihan alat ganti dan cadangan pembaikan akan diterangkan terlebih dahulu supaya anda boleh membuat keputusan yang paling sesuai mengikut keperluan penggunaan dan bajet anda.",
  },
  {
    q: "Bagaimana cara membuat tempahan slot atau bertanya anggaran kos?",
    a: "Tekan butang WhatsApp atau telefon di halaman ini dan kongsikan model kereta serta simptom masalah ringkas. Pasukan kami akan membantu menyemak slot pemeriksaan yang tersedia.",
  },
];

function extractProcessSteps(sections: readonly SiteSpecSection[]): ReadonlyArray<SiteSpecItem> {
  const sec = sections.find(
    (s) => s.id === "proses" || s.id === "process" || /proses|cara tempah/i.test(s.heading),
  );
  if (sec?.items && sec.items.length >= 3) {
    return sec.items.slice(0, 3);
  }
  return DEFAULT_PROCESS_STEPS;
}

function extractAboutPillars(aboutSec: SiteSpecSection | undefined): ReadonlyArray<SiteSpecItem> {
  if (aboutSec?.items && aboutSec.items.length >= 3) {
    return aboutSec.items.slice(0, 3);
  }
  return DEFAULT_ABOUT_PILLARS;
}

function extractFaqItems(sections: readonly SiteSpecSection[]): ReadonlyArray<{ q: string; a: string }> {
  const faqSec = sections.find(
    (s) => s.id === "faq" || /soalan|faq/i.test(s.heading),
  );
  if (faqSec?.items && faqSec.items.length > 0) {
    return faqSec.items.map((it) => ({
      q: it.heading,
      a: it.description ?? "Sila hubungi kami melalui WhatsApp untuk maklumat lanjut.",
    }));
  }
  return DEFAULT_FAQS;
}

export function renderAutoWorksProPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  _template: TemplateConfig,
  cssHref: string,
): string {
  const brand = businessDisplayName(ctx.project) || "AutoWorks Pro";
  const heroSec = page.sections.find((s) => s.type === "hero");
  const servicesSec = page.sections.find((s) => s.type === "services" || s.type === "products");
  const processSec = page.sections.find(
    (s) => s.id === "proses" || s.id === "process" || /proses|cara tempah/i.test(s.heading),
  );
  const aboutSec = page.sections.find((s) => s.type === "about");
  const gallerySec = page.sections.find((s) => s.type === "gallery");
  const faqSec = page.sections.find((s) => s.id === "faq" || /soalan|faq/i.test(s.heading));
  const contactSec = page.sections.find((s) => s.type === "contact");

  const phoneInfo = phoneHrefFor(ctx);
  const hasRealAddress = Boolean(ctx.project.business_address?.trim());
  const addressText = ctx.project.business_address?.trim() || "Kawasan anda (boleh disunting)";
  const hoursText = ctx.project.operating_hours?.trim() || "Isnin–Sabtu | 9:00 pagi – 6:00 petang";
  const mapsHref = hasRealAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}`
    : "#hubungi";

  const heroTitle =
    heroSec?.heading?.trim() || "Penjagaan Kereta, Dengan Ketelitian Yang Anda Percayai.";
  const heroDesc =
    heroSec?.description?.trim() ||
    "Pemeriksaan teliti, penerangan jelas dan sebut harga telus sebelum kerja bermula — memastikan kereta anda selamat, selesa dan sentiasa dalam keadaan terbaik.";
  const heroImageUrl = heroSec?.image_ref ? ctx.media[heroSec.image_ref] : ctx.media["hero-mechanic"];
  const heroAlt =
    heroSec?.image_alt?.trim() || `${brand} — Mekanik menjalankan pemeriksaan enjin kereta`;

  const defaultHeroWaHref = whatsappHrefFor(
    ctx,
    `Halo ${brand}, saya ingin menempah slot pemeriksaan / servis kereta.`,
  );
  const heroPrimaryLabel = heroSec?.cta?.label?.trim() || "Tempah via WhatsApp";
  const heroPrimaryHref = heroSec?.cta?.href?.trim() || defaultHeroWaHref;
  const waIsExternal = heroPrimaryHref.startsWith("https://");
  const waTargetAttrs = waIsExternal ? ' target="_blank" rel="noopener noreferrer"' : "";

  const heroSecondaryLabel = heroSec?.secondary_cta?.label?.trim() || "Lihat Senarai Servis";
  const heroSecondaryHref = heroSec?.secondary_cta?.href?.trim() || "#servis";

  const servicesItems =
    servicesSec?.items && servicesSec.items.length > 0 ? servicesSec.items : DEFAULT_SERVICES;
  const servicesHeading = servicesSec?.heading?.trim() || "Servis Untuk Setiap Perjalanan";
  const servicesLead =
    servicesSec?.description?.trim() ||
    "Servis dan pembaikan kereta harian yang jelas skopnya untuk membantu anda memandu dengan tenang.";

  const processHeading =
    processSec?.heading?.trim() || "Proses Yang Jelas. Keputusan Tanpa Kejutan.";
  const processSteps = extractProcessSteps(page.sections);

  const aboutHeading = aboutSec?.heading?.trim() || "Bengkel Yang Mengutamakan Ketelitian";
  const aboutLead =
    aboutSec?.description?.trim() ||
    "Kami komited menyediakan servis dan pembaikan kereta yang telus, tersusun dan mudah difahami — supaya anda tahu keadaan sebenar kenderaan sebelum membuat keputusan.";
  const aboutImageUrl =
    (aboutSec?.image_ref ? ctx.media[aboutSec.image_ref] : undefined) ||
    ctx.media["about-diagnostic"] ||
    ctx.media["service-diagnostic"];
  const aboutAlt =
    aboutSec?.image_alt?.trim() ||
    `${brand} — Juruteknik menjalankan pemeriksaan diagnostik komputer`;
  const aboutPillars = extractAboutPillars(aboutSec);
  const pillarIcons = [ICON_SEARCH, ICON_CLIPBOARD, ICON_SHIELD_GEAR];

  const galleryItems =
    gallerySec?.items && gallerySec.items.length > 0
      ? gallerySec.items.slice(0, 4)
      : DEFAULT_GALLERY;
  const galleryHeading = gallerySec?.heading?.trim() || "Kerja Bengkel, Dari Dekat";
  const galleryLead =
    gallerySec?.description?.trim() ||
    "Gambaran ruang kerja, peralatan diagnostik dan ketelitian proses servis harian di bengkel kami.";

  const faqHeading = faqSec?.heading?.trim() || "Soalan Lazim (FAQ)";
  const faqLead =
    faqSec?.description?.trim() ||
    "Jawapan ringkas untuk soalan yang sering ditanya oleh pemilik kenderaan sebelum menempah servis.";
  const faqs = extractFaqItems(page.sections);

  const contactHeading = contactSec?.heading?.trim() || "Hubungi & Kunjungi Kami";
  const contactLead =
    contactSec?.description?.trim() ||
    "Ada bunyi luar biasa, lampu amaran menyala atau sudah tiba masa servis berkala? Hubungi kami sekarang untuk menempah slot pemeriksaan dengan mudah.";
  const contactWaLabel = contactSec?.cta?.label?.trim() || "WhatsApp Bengkel";
  const contactWaHref = contactSec?.cta?.href?.trim() || defaultHeroWaHref;
  const contactWaTargetAttrs = contactWaHref.startsWith("https://")
    ? ' target="_blank" rel="noopener noreferrer"'
    : "";

  const seo = resolveSeoMetadata(spec, page, ctx, brand, heroDesc, heroImageUrl);
  const currentYear = new Date().getFullYear();

  const canonicalTag = seo.canonicalUrl
    ? `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />\n`
    : "";
  const ogUrlTag = seo.canonicalUrl
    ? `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />\n`
    : "";
  const ogImageTag = seo.ogImage
    ? `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />\n`
    : "";
  const twitterImageTag = seo.ogImage
    ? `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />\n`
    : "";

  const navLinks = `
    <a href="#servis">Servis</a>
    <a href="#proses">Cara Tempah</a>
    <a href="#tentang">Tentang</a>
    <a href="#galeri">Galeri</a>
    <a href="#hubungi">Hubungi</a>
  `.trim();

  const serviceCardsHtml = servicesItems
    .map((item) => {
      const imgUrl = item.image_ref ? ctx.media[item.image_ref] : undefined;
      const itemAlt = item.alt?.trim() || item.heading;
      const itemCtaLabel = item.cta_label?.trim() || "Tanya harga";
      const itemWa =
        item.cta_href?.trim() ||
        whatsappHrefFor(
          ctx,
          `Halo ${brand}, saya ingin bertanya anggaran harga bagi ${item.heading}.`,
        );
      const itemWaAttrs = itemWa.startsWith("https://")
        ? ' target="_blank" rel="noopener noreferrer"'
        : "";
      return `<article class="awp-service-card">
  <div class="awp-service-media">${renderEditableImg(imgUrl, itemAlt, "awp-img", { width: 800, height: 600 })}</div>
  <div class="awp-service-body">
    <h3>${escapeHtml(item.heading)}</h3>
    ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
    <a class="awp-service-link" href="${escapeLinkHref(itemWa)}"${itemWaAttrs}>${escapeHtml(itemCtaLabel)} ${ICON_ARROW_RIGHT}</a>
  </div>
</article>`;
    })
    .join("\n");

  const processStepsHtml = processSteps
    .map(
      (step, idx) => `<div class="awp-step">
  <div class="awp-step-top">
    <span class="awp-step-num">${idx + 1}</span>
    ${idx < processSteps.length - 1 ? ICON_STEP_ARROW : ""}
  </div>
  <h3>${escapeHtml(step.heading)}</h3>
  ${step.description ? `<p>${escapeHtml(step.description)}</p>` : ""}
</div>`,
    )
    .join("\n");

  const aboutPillarsHtml = aboutPillars
    .map(
      (pillar, idx) => `<div class="awp-pillar">
  <div class="awp-pillar-head">
    <span class="awp-pillar-icon" aria-hidden="true">${pillarIcons[idx] ?? ICON_SEARCH}</span>
    <h3>${escapeHtml(pillar.heading)}</h3>
  </div>
  ${pillar.description ? `<p>${escapeHtml(pillar.description)}</p>` : ""}
</div>`,
    )
    .join("\n");

  const galleryHtml = galleryItems
    .map((item) => {
      const imgUrl = item.image_ref ? ctx.media[item.image_ref] : undefined;
      const altText = item.alt?.trim() || item.heading;
      return `<figure class="awp-gallery-item">${renderEditableImg(imgUrl, altText, "awp-img", { width: 800, height: 600 })}</figure>`;
    })
    .join("\n");

  const faqHtml = faqs
    .map(
      (f) => `<details class="awp-faq-item">
  <summary class="awp-faq-q"><span>${escapeHtml(f.q)}</span>${ICON_CHEVRON}</summary>
  <div class="awp-faq-a"><p>${escapeHtml(f.a)}</p></div>
</details>`,
    )
    .join("\n");

  const footerContactBits: string[] = [];
  if (phoneInfo.isReal) {
    footerContactBits.push(
      `<a href="${escapeLinkHref(phoneInfo.href)}">${escapeHtml(phoneInfo.display)}</a>`,
    );
  }
  if (hasRealAddress) {
    footerContactBits.push(`<span>${escapeHtml(addressText)}</span>`);
  }
  const footerContactHtml =
    footerContactBits.length > 0
      ? `<div class="awp-footer-contact">${footerContactBits.join(' <span aria-hidden="true">·</span> ')}</div>`
      : "";

  return `<!doctype html>
<html lang="${escapeHtml(spec.site.language || "ms")}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(seo.title)}</title>
<meta name="description" content="${escapeHtml(seo.description)}" />
<meta name="robots" content="${escapeHtml(seo.robots)}" />
${canonicalTag}<meta property="og:title" content="${escapeHtml(seo.ogTitle)}" />
<meta property="og:description" content="${escapeHtml(seo.ogDescription)}" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="ms_MY" />
<meta property="og:site_name" content="${escapeHtml(brand)}" />
${ogUrlTag}${ogImageTag}<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(seo.ogTitle)}" />
<meta name="twitter:description" content="${escapeHtml(seo.ogDescription)}" />
${twitterImageTag}<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${escapeHtml(AUTOWORKS_PRO_FONTS_URL)}" />
<link rel="stylesheet" href="${escapeHtml(cssHref)}" />
${buildAutoRepairJsonLd(spec, ctx, brand, seo.description, seo.canonicalUrl, seo.ogImage)}
</head>
<body class="awp-body">
<div class="awp-topbar">
  <div class="awp-container awp-topbar-in">
    <p class="awp-topbar-left">Servis <span aria-hidden="true">·</span> Diagnostik <span aria-hidden="true">·</span> Pembaikan</p>
    <div class="awp-topbar-right">
      <span class="awp-topbar-item">${ICON_CLOCK}<span>${escapeHtml(hoursText)}</span></span>
      <span class="awp-topbar-sep" aria-hidden="true">|</span>
      <a class="awp-topbar-item awp-topbar-link" href="${escapeLinkHref(phoneInfo.href)}">${ICON_PHONE}<span>${escapeHtml(phoneInfo.isReal ? phoneInfo.display : "03-XXXX XXXX")}</span></a>
    </div>
  </div>
</div>

<header class="awp-header" data-section="header">
  <div class="awp-container awp-header-in">
    <a class="awp-brand" href="#hero" aria-label="${escapeHtml(brand)} — Laman Utama">
      ${ICON_LOGO_MARK}
      <span class="awp-brand-text">
        ${renderBrandLockup(brand, false)}
        <span class="awp-brand-sub">BENGKEL SERVIS &amp; PEMBAIKAN KERETA</span>
      </span>
    </a>
    <nav class="awp-nav" aria-label="Navigasi Utama">${navLinks}</nav>
    <a class="awp-btn awp-btn-primary awp-header-cta" href="${escapeLinkHref(heroPrimaryHref)}"${waTargetAttrs}>${ICON_CALENDAR}<span>Tempah Servis</span></a>
    <details class="awp-mobile-menu">
      <summary aria-label="Buka menu navigasi">${ICON_MENU_SVG}</summary>
      <div class="awp-mobile-drawer">
        ${navLinks}
        <a class="awp-btn awp-btn-primary awp-drawer-cta" href="${escapeLinkHref(heroPrimaryHref)}"${waTargetAttrs}>${ICON_CALENDAR}<span>Tempah Servis</span></a>
      </div>
    </details>
  </div>
</header>

<main>
  <!-- SECTION 1: HERO + QUICK INFO STRIP -->
  <section id="hero" class="awp-hero" data-section="hero">
    <div class="awp-hero-inner">
      <div class="awp-hero-copy">
        <h1>${escapeHtml(heroTitle)}</h1>
        <div class="awp-accent-bar" aria-hidden="true"></div>
        <p class="awp-hero-lead">${escapeHtml(heroDesc)}</p>
        <div class="awp-hero-actions">
          <a class="awp-btn awp-btn-primary" href="${escapeLinkHref(heroPrimaryHref)}"${waTargetAttrs}>${ICON_WHATSAPP}<span>${escapeHtml(heroPrimaryLabel)}</span></a>
          <a class="awp-link-arrow" href="${escapeLinkHref(heroSecondaryHref)}">${escapeHtml(heroSecondaryLabel)} <span class="awp-arrow-accent">${ICON_ARROW_RIGHT}</span></a>
        </div>
      </div>
      <div class="awp-hero-media">
        ${renderEditableImg(heroImageUrl, heroAlt, "awp-img awp-hero-photo", { width: 1200, height: 800 }, true)}
      </div>
    </div>

    <div class="awp-container awp-infobar-wrap">
      <div class="awp-infobar" role="region" aria-label="Maklumat ringkas bengkel">
        <div class="awp-info-item">
          <span class="awp-info-icon" aria-hidden="true">${ICON_PIN}</span>
          <div>
            <strong>Lokasi Bengkel</strong>
            <span>${escapeHtml(addressText)}</span>
          </div>
        </div>
        <div class="awp-info-item">
          <span class="awp-info-icon" aria-hidden="true">${ICON_CLOCK_LG}</span>
          <div>
            <strong>Waktu Operasi</strong>
            <span>${escapeHtml(hoursText)}</span>
          </div>
        </div>
        <div class="awp-info-item">
          <span class="awp-info-icon" aria-hidden="true">${ICON_PHONE_LG}</span>
          <div>
            <strong>Hubungi Terus</strong>
            <a href="${escapeLinkHref(phoneInfo.href)}">${escapeHtml(phoneInfo.display)}</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 2: SERVIS -->
  <section id="servis" class="awp-section awp-bg-surface" data-section="services">
    <div class="awp-container">
      <div class="awp-section-head">
        <div>
          <div class="awp-accent-bar awp-accent-bar--sm" aria-hidden="true"></div>
          <h2>${escapeHtml(servicesHeading)}</h2>
        </div>
        <p class="awp-section-lead">${escapeHtml(servicesLead)}</p>
      </div>
      <div class="awp-services-grid">
        ${serviceCardsHtml}
      </div>
    </div>
  </section>

  <!-- SECTION 3: PROSES 3 LANGKAH (DARK BAND) -->
  <section id="proses" class="awp-process" data-section="process">
    <div class="awp-container awp-process-in">
      <div class="awp-process-head">
        <div class="awp-accent-bar awp-accent-bar--sm" aria-hidden="true"></div>
        <h2>${escapeHtml(processHeading)}</h2>
      </div>
      <div class="awp-steps-grid">
        ${processStepsHtml}
      </div>
    </div>
  </section>

  <!-- SECTION 4: TENTANG BENGKEL -->
  <section id="tentang" class="awp-section awp-bg-white" data-section="about">
    <div class="awp-container awp-about-grid">
      <div class="awp-about-media">
        ${renderEditableImg(aboutImageUrl, aboutAlt, "awp-img", { width: 960, height: 600 })}
      </div>
      <div class="awp-about-copy">
        <div class="awp-accent-bar awp-accent-bar--sm" aria-hidden="true"></div>
        <h2>${escapeHtml(aboutHeading)}</h2>
        <p class="awp-about-lead">${escapeHtml(aboutLead)}</p>
        <div class="awp-pillars">
          ${aboutPillarsHtml}
        </div>
      </div>
    </div>
  </section>

  <!-- SECTION 5: GALERI -->
  <section id="galeri" class="awp-section awp-bg-surface" data-section="gallery">
    <div class="awp-container">
      <div class="awp-section-head">
        <div>
          <div class="awp-accent-bar awp-accent-bar--sm" aria-hidden="true"></div>
          <h2>${escapeHtml(galleryHeading)}</h2>
        </div>
        <p class="awp-section-lead">${escapeHtml(galleryLead)}</p>
      </div>
      <div class="awp-gallery-grid">
        ${galleryHtml}
      </div>
    </div>
  </section>

  <!-- SECTION 6: FAQ -->
  <section id="faq" class="awp-section awp-bg-white" data-section="faq">
    <div class="awp-container awp-faq-grid">
      <div class="awp-faq-intro">
        <h2>${escapeHtml(faqHeading)}</h2>
        <p>${escapeHtml(faqLead)}</p>
      </div>
      <div class="awp-faq-list">
        ${faqHtml}
      </div>
    </div>
  </section>

  <!-- SECTION 7: HUBUNGI & PETA -->
  <section id="hubungi" class="awp-contact" data-section="contact">
    <div class="awp-container awp-contact-grid">
      <a class="awp-map-card" href="${escapeLinkHref(mapsHref)}"${hasRealAddress ? ' target="_blank" rel="noopener noreferrer"' : ""} aria-label="Peta lokasi bengkel — ${escapeHtml(addressText)}">
        <svg class="awp-map-bg" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="180" fill="#E9EEF2"/>
          <path d="M-10 42 L110 72 L240 28 L370 54" stroke="#FFFFFF" stroke-width="11" fill="none"/>
          <path d="M-10 132 L130 112 L270 148 L370 122" stroke="#FFFFFF" stroke-width="10" fill="none"/>
          <path d="M72 -10 L108 190" stroke="#FFFFFF" stroke-width="9" fill="none"/>
          <path d="M238 -10 L208 190" stroke="#FFFFFF" stroke-width="12" fill="none"/>
          <path d="M148 0 L168 180" stroke="#F8FAFC" stroke-width="5" fill="none"/>
          <rect x="115" y="18" width="52" height="32" rx="4" fill="#DCE5DD"/>
          <rect x="260" y="72" width="66" height="38" rx="4" fill="#DCE5DD"/>
        </svg>
        <div class="awp-map-overlay">
          <span class="awp-map-pin" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#EA580C" stroke="#FFFFFF" stroke-width="1.5"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="#FFFFFF"/></svg>
          </span>
          <strong>Peta Lokasi Bengkel</strong>
          <span>${escapeHtml(hasRealAddress ? "Buka di Google Maps" : "(Boleh disunting dalam GOSME)")}</span>
        </div>
      </a>

      <div class="awp-contact-info">
        <h2>${escapeHtml(contactHeading)}</h2>
        <p class="awp-contact-lead">${escapeHtml(contactLead)}</p>
        <ul class="awp-contact-list">
          <li><span class="awp-ci-icon" aria-hidden="true">${ICON_PIN_SM}</span><div><strong>Lokasi :</strong> ${escapeHtml(addressText)}</div></li>
          <li><span class="awp-ci-icon" aria-hidden="true">${ICON_CLOCK}</span><div><strong>Waktu Operasi :</strong> ${escapeHtml(hoursText)}</div></li>
          <li><span class="awp-ci-icon" aria-hidden="true">${ICON_PHONE}</span><div><strong>Telefon :</strong> <a href="${escapeLinkHref(phoneInfo.href)}">${escapeHtml(phoneInfo.display)}</a></div></li>
        </ul>
      </div>

      <div class="awp-contact-ctas">
        <a class="awp-btn awp-btn-primary awp-btn-block" href="${escapeLinkHref(contactWaHref)}"${contactWaTargetAttrs}>${ICON_WHATSAPP}<span>${escapeHtml(contactWaLabel)}</span></a>
        <a class="awp-btn awp-btn-dark awp-btn-block" href="${escapeLinkHref(phoneInfo.href)}">${ICON_PHONE}<span>Panggil Sekarang</span></a>
      </div>
    </div>
  </section>
</main>

<!-- SECTION 8: FOOTER -->
<footer class="awp-footer" data-section="footer">
  <div class="awp-container awp-footer-in">
    <a class="awp-footer-brand" href="#hero" aria-label="${escapeHtml(brand)}">
      ${ICON_LOGO_MARK}
      ${renderBrandLockup(brand, true)}
    </a>
    <nav class="awp-footer-nav" aria-label="Pautan Footer">${navLinks}</nav>
    ${footerContactHtml}
    <p class="awp-copy">&copy; ${currentYear} ${escapeHtml(brand)}. Hak cipta terpelihara.</p>
  </div>
</footer>

<!-- MOBILE STICKY ACTION BAR (< 768px) -->
<div class="awp-mobile-bar" role="region" aria-label="Tindakan pantas bengkel">
  <a class="awp-btn awp-btn-dark" href="${escapeLinkHref(phoneInfo.href)}">${ICON_PHONE}<span>Panggil</span></a>
  <a class="awp-btn awp-btn-primary" href="${escapeLinkHref(contactWaHref)}"${contactWaTargetAttrs}>${ICON_WHATSAPP}<span>${escapeHtml(contactWaLabel)}</span></a>
</div>
</body>
</html>
`;
}

export function buildAutoWorksProCss(_template: TemplateConfig, primaryColor?: string): string {
  const accent = safeHex(primaryColor, "#EA580C");
  return `
:root {
  --awp-orange: ${accent};
  --awp-cta-bg: #C2410C;
  --awp-cta-hover: #9A3412;
  --awp-cta-active: #7C2D12;
  --awp-orange-text: #C2410C;
  --awp-orange-on-dark: #FB923C;
  --awp-orange-soft: #FFF7ED;
  --awp-slate: #1E293B;
  --awp-slate-deep: #0F172A;
  --awp-slate-mid: #334155;
  --awp-bg: #F8FAFC;
  --awp-surface: #FFFFFF;
  --awp-surface-soft: #EEF2F6;
  --awp-border: #E2E8F0;
  --awp-text: #0F172A;
  --awp-muted: #475569;
  --awp-on-dark-muted: #CBD5E1;
  --awp-radius-sm: 6px;
  --awp-radius-md: 10px;
  --awp-radius-lg: 14px;
  --awp-radius-xl: 18px;
  --awp-shadow-card: 0 2px 12px rgba(15, 23, 42, 0.06);
  --awp-shadow-float: 0 8px 28px rgba(15, 23, 42, 0.08);
  --awp-font-heading: "Outfit", system-ui, -apple-system, sans-serif;
  --awp-font-body: "Work Sans", system-ui, -apple-system, sans-serif;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 84px; }
body.awp-body {
  margin: 0;
  font-family: var(--awp-font-body);
  font-size: 15px;
  line-height: 1.6;
  color: var(--awp-text);
  background: var(--awp-bg);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
::selection { background: var(--awp-orange-soft); color: var(--awp-slate-deep); }
a { color: inherit; }
a:focus-visible, summary:focus-visible, button:focus-visible {
  outline: 2px solid var(--awp-orange);
  outline-offset: 2px;
}
.awp-topbar a:focus-visible,
.awp-process a:focus-visible,
.awp-footer a:focus-visible {
  outline-color: var(--awp-orange-on-dark);
}

.awp-container { max-width: 1240px; margin: 0 auto; padding: 0 24px; }
.awp-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.awp-fallback {
  display: flex; align-items: center; justify-content: center;
  background: #E2E8F0; color: var(--awp-muted); font-size: 0.85rem; font-weight: 600;
  text-align: center; padding: 16px;
}
.awp-accent-bar {
  width: 56px; height: 4px; border-radius: 999px; background: var(--awp-orange); margin: 18px 0 20px;
}
.awp-accent-bar--sm { width: 42px; height: 3.5px; margin: 0 0 12px; }

/* TOP UTILITY STRIP */
.awp-topbar {
  background: var(--awp-slate);
  color: #E2E8F0;
  font-size: 12.5px;
  font-weight: 500;
}
.awp-topbar-in {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; min-height: 36px; padding-top: 6px; padding-bottom: 6px;
}
.awp-topbar-left { margin: 0; color: #CBD5E1; letter-spacing: 0.01em; }
.awp-topbar-left span { margin: 0 6px; color: #64748B; }
.awp-topbar-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.awp-topbar-item { display: inline-flex; align-items: center; gap: 6px; color: #E2E8F0; text-decoration: none; font-variant-numeric: tabular-nums; }
.awp-topbar-link:hover { color: #FFFFFF; }
.awp-topbar-sep { color: #475569; }

/* STICKY HEADER */
.awp-header {
  position: sticky; top: 0; z-index: 40;
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--awp-border);
}
.awp-header-in {
  display: flex; align-items: center; justify-content: space-between; gap: 20px; min-height: 74px;
}
.awp-brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; flex-shrink: 0; }
.awp-logo-svg { flex-shrink: 0; }
.awp-brand-text { display: flex; flex-direction: column; line-height: 1.05; }
.awp-brand-word {
  font-family: var(--awp-font-heading); font-size: 1.35rem; font-weight: 800;
  color: var(--awp-slate-deep); letter-spacing: -0.02em;
}
.awp-brand-word--dark { color: #FFFFFF; font-size: 1.15rem; }
.awp-brand-accent { color: var(--awp-orange); }
.awp-brand-word--dark .awp-brand-accent { color: var(--awp-orange-on-dark); }
.awp-brand-sub {
  font-size: 11px; font-weight: 600; letter-spacing: 0.03em; color: var(--awp-muted);
  margin-top: 2px;
}
.awp-nav { display: flex; align-items: center; gap: 28px; }
.awp-nav a {
  text-decoration: none; font-size: 14px; font-weight: 600; color: var(--awp-slate-deep);
  transition: color 180ms ease-out;
}
.awp-nav a:hover { color: var(--awp-orange-text); }

/* BUTTONS (WCAG AA 5.18:1 white on #C2410C; Safety Orange #EA580C preserved for brand accents) */
.awp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 10px 20px; border-radius: var(--awp-radius-md);
  font-family: var(--awp-font-body); font-size: 14px; font-weight: 700;
  text-decoration: none; cursor: pointer; border: 0;
  transition: background-color 180ms ease-out, transform 180ms ease-out, box-shadow 180ms ease-out;
  white-space: nowrap;
}
.awp-btn-primary {
  background: var(--awp-cta-bg); color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(194, 65, 12, 0.28);
}
.awp-btn-primary:hover { background: var(--awp-cta-hover); transform: translateY(-1px); }
.awp-btn-primary:active { background: var(--awp-cta-active); transform: translateY(0); }
.awp-btn-primary:focus-visible { outline: 2px solid var(--awp-slate-deep); outline-offset: 2px; }
.awp-btn-dark { background: var(--awp-slate); color: #FFFFFF; }
.awp-btn-dark:hover { background: var(--awp-slate-deep); transform: translateY(-1px); }
.awp-btn-dark:active { background: #020617; transform: translateY(0); }
.awp-btn-block { width: 100%; min-height: 48px; }

/* MOBILE MENU */
.awp-mobile-menu { display: none; position: relative; }
.awp-mobile-menu summary {
  list-style: none; cursor: pointer; width: 44px; height: 44px;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--awp-radius-md); border: 1px solid var(--awp-border);
  background: #FFFFFF; color: var(--awp-slate-deep);
}
.awp-mobile-menu summary::-webkit-details-marker { display: none; }
.awp-mobile-drawer {
  position: absolute; right: 0; top: 52px; width: min(260px, 82vw);
  background: #FFFFFF; border: 1px solid var(--awp-border); border-radius: var(--awp-radius-lg);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14); padding: 12px;
  display: flex; flex-direction: column; gap: 4px; z-index: 50;
}
.awp-mobile-drawer a {
  padding: 11px 12px; border-radius: 8px; text-decoration: none;
  font-weight: 600; font-size: 14.5px; color: var(--awp-slate-deep);
}
.awp-mobile-drawer a:hover { background: var(--awp-surface-soft); color: var(--awp-orange-text); }
.awp-drawer-cta { margin-top: 6px; color: #FFFFFF !important; }
.awp-drawer-cta:hover { background: var(--awp-cta-hover) !important; }

/* SECTION 1: HERO */
.awp-hero {
  background: linear-gradient(180deg, #EEF2F6 0%, #F8FAFC 100%);
  padding-bottom: 28px;
}
.awp-hero-inner {
  max-width: 1440px; margin: 0 auto;
  display: grid; grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
  align-items: stretch;
}
.awp-hero-copy {
  padding: 58px 44px 56px max(24px, calc((100vw - 1240px) / 2 + 24px));
  display: flex; flex-direction: column; justify-content: center;
}
.awp-hero-copy h1 {
  margin: 0; font-family: var(--awp-font-heading);
  font-size: clamp(2.1rem, 4.1vw, 3.2rem);
  font-weight: 800; line-height: 1.08; letter-spacing: -0.028em;
  color: var(--awp-slate-deep); text-wrap: balance;
}
.awp-hero-lead {
  margin: 0 0 28px; max-width: 46ch; font-size: 16px; line-height: 1.62; color: var(--awp-slate-mid);
}
.awp-hero-actions { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
.awp-link-arrow {
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px;
  text-decoration: none; font-size: 14.5px; font-weight: 700; color: var(--awp-slate-deep);
  transition: color 180ms ease-out;
}
.awp-link-arrow:hover { color: var(--awp-orange-text); }
.awp-arrow-accent { display: inline-flex; color: var(--awp-orange); }
.awp-hero-media { min-height: 360px; max-height: 500px; overflow: hidden; background: var(--awp-slate); }
.awp-hero-photo { object-position: center 22%; }

/* 3-COL QUICK INFO STRIP */
.awp-infobar-wrap { margin-top: 22px; }
.awp-infobar {
  background: var(--awp-surface); border: 1px solid var(--awp-border);
  border-radius: var(--awp-radius-lg); box-shadow: var(--awp-shadow-float);
  display: grid; grid-template-columns: repeat(3, 1fr);
}
.awp-info-item {
  display: flex; align-items: center; gap: 14px; padding: 18px 24px;
  min-width: 0;
}
.awp-info-item + .awp-info-item { border-left: 1px solid var(--awp-border); }
.awp-info-icon {
  width: 42px; height: 42px; border-radius: 50%; flex-shrink: 0;
  display: grid; place-items: center;
  background: var(--awp-orange-soft); color: var(--awp-orange);
}
.awp-info-item strong {
  display: block; font-family: var(--awp-font-heading); font-size: 14.5px;
  font-weight: 700; color: var(--awp-slate-deep);
}
.awp-info-item > div span, .awp-info-item > div a {
  display: block; font-size: 13px; color: var(--awp-muted); text-decoration: none;
  font-variant-numeric: tabular-nums;
}
.awp-info-item > div a:hover { color: var(--awp-orange-text); }

/* SECTIONS */
.awp-section { padding: 68px 0; }
.awp-bg-surface { background: var(--awp-bg); }
.awp-bg-white { background: var(--awp-surface); }
.awp-section-head {
  display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr);
  gap: 24px; align-items: end; margin-bottom: 34px;
}
.awp-section-head h2, .awp-about-copy h2, .awp-faq-intro h2, .awp-contact-info h2 {
  margin: 0; font-family: var(--awp-font-heading);
  font-size: clamp(1.55rem, 2.7vw, 2.05rem); font-weight: 800;
  line-height: 1.18; letter-spacing: -0.02em; color: var(--awp-slate-deep);
}
.awp-section-lead { margin: 0; color: var(--awp-muted); font-size: 14.5px; line-height: 1.6; }

/* SECTION 2: SERVICES GRID */
.awp-services-grid {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px;
}
.awp-service-card {
  background: var(--awp-surface); border: 1px solid var(--awp-border);
  border-radius: var(--awp-radius-lg); overflow: hidden; box-shadow: var(--awp-shadow-card);
  display: flex; flex-direction: column;
  transition: transform 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out;
}
.awp-service-card:hover {
  transform: translateY(-2px); box-shadow: 0 10px 24px rgba(15, 23, 42, 0.09);
  border-color: #CBD5E1;
}
.awp-service-media { aspect-ratio: 4 / 3; overflow: hidden; background: var(--awp-surface-soft); }
.awp-service-body { padding: 18px 18px 20px; display: flex; flex-direction: column; flex: 1; }
.awp-service-body h3 {
  margin: 0 0 8px; font-family: var(--awp-font-heading); font-size: 17.5px;
  font-weight: 700; color: var(--awp-slate-deep); line-height: 1.25;
}
.awp-service-body p { margin: 0 0 16px; font-size: 13.5px; line-height: 1.55; color: var(--awp-muted); }
.awp-service-link {
  margin-top: auto; display: inline-flex; align-items: center; gap: 6px; min-height: 44px;
  text-decoration: none; font-size: 13.5px; font-weight: 700; color: var(--awp-orange-text);
}
.awp-service-link:hover { color: var(--awp-cta-hover); }

/* SECTION 3: DARK PROCESS BAND */
.awp-process { background: var(--awp-slate); color: #FFFFFF; padding: 54px 0; }
.awp-process-in {
  display: grid; grid-template-columns: minmax(0, 0.34fr) minmax(0, 0.66fr);
  gap: 36px; align-items: center;
}
.awp-process-head { padding-right: 28px; border-right: 1px solid rgba(148, 163, 184, 0.25); }
.awp-process-head h2 {
  margin: 0; font-family: var(--awp-font-heading);
  font-size: clamp(1.45rem, 2.5vw, 1.9rem); font-weight: 800; line-height: 1.18; color: #FFFFFF;
}
.awp-steps-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 26px; }
.awp-step-top { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.awp-step-num {
  width: 34px; height: 34px; border-radius: 8px; flex-shrink: 0;
  display: grid; place-items: center;
  background: var(--awp-cta-bg); color: #FFFFFF;
  font-family: var(--awp-font-heading); font-size: 16px; font-weight: 800;
}
.awp-step-arrow { flex: 1; max-width: 120px; min-width: 36px; height: 14px; opacity: 0.9; }
.awp-step h3 {
  margin: 0 0 6px; font-family: var(--awp-font-heading); font-size: 15.5px;
  font-weight: 700; color: #FFFFFF; line-height: 1.3;
}
.awp-step p { margin: 0; font-size: 13px; line-height: 1.55; color: var(--awp-on-dark-muted); }

/* SECTION 4: ABOUT + PILLARS */
.awp-about-grid {
  display: grid; grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 44px; align-items: center;
}
.awp-about-media {
  aspect-ratio: 16 / 10; border-radius: var(--awp-radius-xl);
  overflow: hidden; box-shadow: var(--awp-shadow-card); background: var(--awp-surface-soft);
}
.awp-about-lead { margin: 12px 0 26px; color: var(--awp-muted); font-size: 15px; max-width: 56ch; }
.awp-pillars { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.awp-pillar-head {
  display: flex; align-items: flex-start; gap: 8px; margin-bottom: 6px;
}
.awp-pillar-icon {
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  color: var(--awp-orange); margin-top: 1px;
}
.awp-pillar h3 {
  margin: 0; font-family: var(--awp-font-heading); font-size: 14.5px;
  font-weight: 700; color: var(--awp-slate-deep); line-height: 1.28;
}
.awp-pillar p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--awp-muted); }

/* SECTION 5: GALLERY */
.awp-gallery-grid {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px;
}
.awp-gallery-item {
  margin: 0; aspect-ratio: 4 / 3; border-radius: var(--awp-radius-lg);
  overflow: hidden; background: var(--awp-surface-soft); box-shadow: var(--awp-shadow-card);
}

/* SECTION 6: FAQ */
.awp-faq-grid {
  display: grid; grid-template-columns: minmax(0, 0.38fr) minmax(0, 0.62fr);
  gap: 36px; align-items: start;
}
.awp-faq-intro p { margin: 10px 0 0; color: var(--awp-muted); font-size: 14.5px; max-width: 30ch; }
.awp-faq-list { display: flex; flex-direction: column; gap: 12px; }
.awp-faq-item {
  background: var(--awp-surface-soft); border: 1px solid var(--awp-border);
  border-radius: var(--awp-radius-md); overflow: hidden;
}
.awp-faq-q {
  list-style: none; cursor: pointer; padding: 15px 18px; min-height: 52px;
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  font-family: var(--awp-font-heading); font-size: 15px; font-weight: 700;
  color: var(--awp-slate-deep);
}
.awp-faq-q::-webkit-details-marker { display: none; }
.awp-chev { flex-shrink: 0; color: var(--awp-slate-mid); transition: transform 180ms ease-out; }
.awp-faq-item[open] .awp-chev { transform: rotate(180deg); color: var(--awp-orange); }
.awp-faq-a { padding: 0 18px 16px; }
.awp-faq-a p { margin: 0; font-size: 14px; line-height: 1.6; color: var(--awp-slate-mid); }

/* SECTION 7: CONTACT + MAP */
.awp-contact { background: var(--awp-surface-soft); padding: 56px 0; border-top: 1px solid var(--awp-border); }
.awp-contact-grid {
  display: grid; grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.15fr) minmax(0, 0.72fr);
  gap: 32px; align-items: center;
}
.awp-map-card {
  position: relative; display: block; aspect-ratio: 16 / 8.5; min-height: 170px;
  border-radius: var(--awp-radius-lg); overflow: hidden; border: 1px solid #CBD5E1;
  text-decoration: none; box-shadow: var(--awp-shadow-card); background: #E9EEF2;
}
.awp-map-bg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.awp-map-overlay {
  position: relative; z-index: 2; height: 100%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; padding: 14px;
}
.awp-map-pin { margin-bottom: 4px; filter: drop-shadow(0 3px 6px rgba(15, 23, 42, 0.25)); }
.awp-map-overlay strong {
  font-family: var(--awp-font-heading); font-size: 14px; font-weight: 800; color: var(--awp-slate-deep);
}
.awp-map-overlay span { font-size: 12px; font-weight: 500; color: var(--awp-slate-mid); }
.awp-contact-lead { margin: 8px 0 14px; font-size: 14px; color: var(--awp-muted); }
.awp-contact-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 9px; }
.awp-contact-list li { display: flex; align-items: flex-start; gap: 10px; font-size: 13.5px; color: var(--awp-slate-deep); }
.awp-ci-icon { color: var(--awp-orange); display: inline-flex; margin-top: 2px; flex-shrink: 0; }
.awp-contact-list a { color: var(--awp-slate-deep); text-decoration: none; font-weight: 600; font-variant-numeric: tabular-nums; }
.awp-contact-list a:hover { color: var(--awp-orange-text); }
.awp-contact-ctas { display: flex; flex-direction: column; gap: 12px; }

/* SECTION 8: FOOTER */
.awp-footer { background: var(--awp-slate); color: #E2E8F0; padding: 24px 0; }
.awp-footer-in {
  display: flex; align-items: center; justify-content: space-between; gap: 16px 20px; flex-wrap: wrap;
}
.awp-footer-brand { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }
.awp-footer-nav { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.awp-footer-nav a { color: #CBD5E1; text-decoration: none; font-size: 13px; font-weight: 500; }
.awp-footer-nav a:hover { color: #FFFFFF; }
.awp-footer-contact { font-size: 12.5px; color: #CBD5E1; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.awp-footer-contact a { color: #E2E8F0; text-decoration: none; font-weight: 600; font-variant-numeric: tabular-nums; }
.awp-footer-contact a:hover { color: #FFFFFF; }
.awp-copy { margin: 0; font-size: 12.5px; color: #CBD5E1; }

/* MOBILE STICKY ACTION BAR */
.awp-mobile-bar { display: none; }

/* TABLET (<= 1023px) */
@media (max-width: 1023px) {
  .awp-hero-inner { grid-template-columns: 1fr; }
  .awp-hero-copy { padding: 40px 24px 32px; }
  .awp-hero-media { max-height: 360px; min-height: 260px; }
  .awp-services-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awp-process-in { grid-template-columns: 1fr; gap: 28px; }
  .awp-process-head { padding-right: 0; border-right: 0; }
  .awp-step-arrow { display: none; }
  .awp-about-grid { grid-template-columns: 1fr; gap: 28px; }
  .awp-gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awp-faq-grid { grid-template-columns: 1fr; gap: 24px; }
  .awp-contact-grid { grid-template-columns: 1fr 1fr; }
  .awp-contact-ctas { grid-column: 1 / -1; flex-direction: row; }
  .awp-nav, .awp-header-cta { display: none; }
  .awp-mobile-menu { display: block; }
}

/* MOBILE (<= 767px) */
@media (max-width: 767px) {
  .awp-container { padding: 0 16px; }
  .awp-topbar-in { justify-content: center; font-size: 11px; text-align: center; }
  .awp-topbar-right { justify-content: center; gap: 4px 12px; }
  .awp-topbar-left, .awp-topbar-sep { display: none; }
  .awp-header-in { min-height: 64px; gap: 10px; }
  .awp-brand { gap: 8px; min-width: 0; }
  .awp-logo-svg { width: 38px; height: 27px; }
  .awp-brand-word { font-size: 1.18rem; }
  .awp-brand-sub { display: none; }
  .awp-hero-copy { padding: 28px 16px 24px; }
  .awp-hero-copy h1 { font-size: 1.95rem; }
  .awp-hero-actions { flex-direction: column; align-items: stretch; gap: 10px; }
  .awp-hero-actions .awp-link-arrow { justify-content: center; }
  .awp-infobar { grid-template-columns: 1fr; }
  .awp-info-item { padding: 14px 16px; }
  .awp-info-item + .awp-info-item { border-left: 0; border-top: 1px solid var(--awp-border); }
  .awp-section { padding: 48px 0; }
  .awp-section-head { grid-template-columns: 1fr; gap: 10px; margin-bottom: 24px; }
  .awp-services-grid { grid-template-columns: 1fr; gap: 16px; }
  .awp-steps-grid { grid-template-columns: 1fr; gap: 20px; }
  .awp-pillars { grid-template-columns: 1fr; gap: 16px; }
  .awp-gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .awp-contact-grid { grid-template-columns: 1fr; gap: 22px; }
  .awp-contact-ctas { flex-direction: column; }
  .awp-footer { padding-bottom: 92px; }
  .awp-footer-in { flex-direction: column; align-items: flex-start; gap: 14px; }
  .awp-mobile-bar {
    position: fixed; left: 0; right: 0; bottom: 0; width: 100%; z-index: 45;
    display: grid; grid-template-columns: 0.72fr 1.28fr; gap: 10px;
    padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
    background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(8px);
    border-top: 1px solid var(--awp-border);
    box-shadow: 0 -6px 20px rgba(15, 23, 42, 0.1);
  }
  .awp-mobile-bar .awp-btn { min-height: 48px; padding: 10px 12px; font-size: 13.5px; }
}

/* Reduced motion accessibility */
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .awp-btn, .awp-service-card, .awp-chev, .awp-nav a { transition: none; }
  .awp-btn:hover, .awp-service-card:hover { transform: none; }
}
`.trim();
}
