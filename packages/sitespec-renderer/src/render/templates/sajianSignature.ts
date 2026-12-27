/**
 * Dedicated renderer for GOSME Flagship Template #1 — Sajian Signature (`sajian-signature`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (26 Dec 2026):
 *   - Deep Forest Green: #0F3828
 *   - Warm Cream Canvas: #FAF6EE (header #FBF8F1, cards #FFFFFF, testimonials sage #ECEFE9)
 *   - Elegant Gold:      #A67C2E (CTA pill #9A7A2E)
 *   - Display Font:      Playfair Display (serif)
 *   - Body Font:         Plus Jakarta Sans (sans-serif)
 *
 * Strict compliance:
 *   - 100% real semantic HTML (zero flattened screenshots, zero CSS pseudo-element customer text)
 *   - Every image is an individual editable `<img>` replaceable inside GrapesJS
 *   - Consumes SiteSpec v1.1 + ProjectContactProfile + MediaAssetMap dynamically
 *   - ZERO fabricated business details: omits optional fields/sections when absent
 */
import { businessDisplayName, resolveContactRef } from "../../contact/resolver.js";
import { escapeHref, escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type {
  RenderContext,
  SiteSpecItem,
  SiteSpecPage,
  SiteSpecSection,
  SiteSpecV11,
} from "../../types.js";

const DEFAULT_FONT_IMPORT =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

// Clean inline SVGs (decorative only, aria-hidden="true")
const ICON_PIN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_CLOCK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const ICON_WHATSAPP = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_MAIL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_ARROW_LEFT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const ICON_LEAF = `<svg width="28" height="28" viewBox="0 0 24 24" fill="#1F6F4E" aria-hidden="true"><path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"/></svg>`;
const ICON_CHEF = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0F3828" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/></svg>`;
const ICON_HEART = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0F3828" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
const ICON_QUOTE = `<svg width="22" height="18" viewBox="0 0 24 20" fill="#0F3828" aria-hidden="true"><path d="M0 11.4C0 4.6 4.2 1 9.4 0l1 2.5C7 3.6 5.2 6 5 9.2h4.4V20H0v-8.6Zm13.6 0C13.6 4.6 17.8 1 23 0l1 2.5c-3.4 1.1-5.2 3.5-5.4 6.7H23V20h-9.4v-8.6Z"/></svg>`;
const ICON_STAR = `<svg width="13" height="13" viewBox="0 0 24 24" fill="#D49B2A" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

const ICON_FB = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`;
const ICON_IG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_TT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`;
const ICON_YT = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>`;

const LOGO_BOWL_SVG = `<svg class="ss-logo-mark" width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M18 14c0-2.5 2-3.5 2-6M24 13c0-2.5 2-3.5 2-6M30 14c0-2.5 2-3.5 2-6" stroke="#B58E3D" stroke-width="2.2" stroke-linecap="round"/><path d="M8 22h32c0 9.2-6.8 16-16 16S8 31.2 8 22Z" fill="#0F3828"/><path d="M8 22h32v3H8z" fill="#C9A24B"/><path d="M17 39h14" stroke="#B58E3D" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const LOGO_BOWL_LIGHT_SVG = `<svg class="ss-logo-mark" width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M18 14c0-2.5 2-3.5 2-6M24 13c0-2.5 2-3.5 2-6M30 14c0-2.5 2-3.5 2-6" stroke="#D4AF5A" stroke-width="2.2" stroke-linecap="round"/><path d="M8 22h32c0 9.2-6.8 16-16 16S8 31.2 8 22Z" fill="#D4AF5A"/><path d="M8 22h32v3H8z" fill="#FAF6EE"/><path d="M17 39h14" stroke="#D4AF5A" stroke-width="2.6" stroke-linecap="round"/></svg>`;

const HIBISCUS_WATERMARK_SVG = `<svg class="ss-hibiscus-bg" viewBox="0 0 220 220" fill="none" stroke="#C7B284" stroke-width="1.2" opacity="0.5" aria-hidden="true"><path d="M110 112c-16-48 24-88 54-70 30 18 12 72-32 82M110 112c-50-22-72-72-44-94 28-22 72 16 62 72M110 112c-42 30-92 18-92-16 0-34 48-44 86-12M110 112c16 48-16 90-50 76-34-14-24-66 28-84M110 112c48 20 88-10 78-46-10-36-62-28-86 18"/><path d="M110 112c24-22 60-36 86-22" stroke-width="1.6"/><circle cx="192" cy="90" r="3" fill="#C7B284"/><circle cx="182" cy="80" r="2.2" fill="#C7B284"/><circle cx="184" cy="100" r="2.2" fill="#C7B284"/><circle cx="110" cy="112" r="6"/></svg>`;

function escapeExternalHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return "#";
}

function escapeLinkHref(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/") || /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return escapeExternalHref(trimmed);
}

function parsePriceMeta(item: SiteSpecItem): { title: string; description: string; price: string | null } {
  const rawHeading = item.heading.trim();
  const rawDesc = (item.description ?? "").trim();

  // Pattern 1: "Nasi Lemak Signature | RM 9.90"
  const pipeMatch = rawHeading.match(/^(.+?)\s*\|\s*(RM\s*[\d,]+(?:\.\d{2})?)$/i);
  if (pipeMatch) {
    return {
      title: pipeMatch[1]!.trim(),
      description: rawDesc,
      price: pipeMatch[2]!.replace(/\s+/g, " ").toUpperCase(),
    };
  }

  // Pattern 2: "RM 9.90 | Description" in description
  const descPipeMatch = rawDesc.match(/^(RM\s*[\d,]+(?:\.\d{2})?)\s*\|\s*(.+)$/i);
  if (descPipeMatch) {
    return {
      title: rawHeading,
      description: descPipeMatch[2]!.trim(),
      price: descPipeMatch[1]!.replace(/\s+/g, " ").toUpperCase(),
    };
  }

  // Pattern 3: trailing "(RM 9.90)" in heading
  const parenMatch = rawHeading.match(/^(.+?)\s*\((RM\s*[\d,]+(?:\.\d{2})?)\)$/i);
  if (parenMatch) {
    return {
      title: parenMatch[1]!.trim(),
      description: rawDesc,
      price: parenMatch[2]!.replace(/\s+/g, " ").toUpperCase(),
    };
  }

  return { title: rawHeading, description: rawDesc, price: null };
}

function parseRatingMeta(item: SiteSpecItem): { quote: string; author: string; rating: number | null } {
  const rawHeading = item.heading.trim();
  const rawDesc = (item.description ?? "").trim();

  const ratingMatch = rawHeading.match(/^(.+?)\s*\|\s*([1-5])\s*(?:\/\s*5|stars?|bintang)?$/i);
  if (ratingMatch) {
    return {
      author: ratingMatch[1]!.trim(),
      quote: rawDesc,
      rating: Number(ratingMatch[2]),
    };
  }

  return { author: rawHeading, quote: rawDesc, rating: null };
}

function splitBrandLines(brandName: string): { line1: string; line2: string } {
  const words = brandName.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return { line1: brandName.trim(), line2: "" };
  }
  const mid = Math.ceil(words.length / 2);
  return {
    line1: words.slice(0, mid).join(" "),
    line2: words.slice(mid).join(" "),
  };
}

function renderBrandLockup(ctx: RenderContext, light = false): string {
  const brand = businessDisplayName(ctx.project);
  const logoUrl = ctx.project.logo_url?.trim();
  const mark = logoUrl
    ? `<img class="ss-logo-img" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand)}" />`
    : light
      ? LOGO_BOWL_LIGHT_SVG
      : LOGO_BOWL_SVG;
  const { line1, line2 } = splitBrandLines(brand);
  const textHtml = line2
    ? `<span class="ss-brand-text"><span class="ss-brand-line">${escapeHtml(line1)}</span><span class="ss-brand-line">${escapeHtml(line2)}</span></span>`
    : `<span class="ss-brand-text"><span class="ss-brand-line">${escapeHtml(line1)}</span></span>`;
  return `${mark}${textHtml}`;
}

function renderSocialIcons(ctx: RenderContext, variant: "topbar" | "footer"): string {
  const links = ctx.project.social_links;
  if (!links) return "";
  const items: Array<{ key: string; url: string; label: string; icon: string }> = [];
  if (links.facebook?.trim()) items.push({ key: "facebook", url: links.facebook.trim(), label: "Facebook", icon: ICON_FB });
  if (links.instagram?.trim()) items.push({ key: "instagram", url: links.instagram.trim(), label: "Instagram", icon: ICON_IG });
  if (links.tiktok?.trim()) items.push({ key: "tiktok", url: links.tiktok.trim(), label: "TikTok", icon: ICON_TT });
  if (links.youtube?.trim()) items.push({ key: "youtube", url: links.youtube.trim(), label: "YouTube", icon: ICON_YT });
  if (items.length === 0) return "";
  const cls = variant === "footer" ? "ss-footer-socials" : "ss-topbar-socials";
  return `<div class="${cls}">${items
    .map(
      (s) =>
        `<a href="${escapeExternalHref(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(s.label)}">${s.icon}</a>`,
    )
    .join("")}</div>`;
}

function renderTopbar(ctx: RenderContext): string {
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const socials = renderSocialIcons(ctx, "topbar");
  if (!address && !hours && !socials) return "";

  const leftItems: string[] = [];
  if (address) {
    leftItems.push(`<span class="ss-topbar-item">${ICON_PIN}<span>${escapeHtml(address)}</span></span>`);
  }
  if (hours) {
    leftItems.push(`<span class="ss-topbar-item">${ICON_CLOCK}<span>${escapeHtml(hours)}</span></span>`);
  }
  const divider = leftItems.length === 2 ? `<span class="ss-topbar-sep" aria-hidden="true">|</span>` : "";

  return `<div class="ss-topbar" data-section="topbar"><div class="ss-container ss-topbar-inner"><div class="ss-topbar-left">${leftItems.join(divider)}</div>${socials}</div></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const menu = sections.find((s) => s.type === "products");
  const about = sections.find((s) => s.type === "about");
  const gallery = sections.find((s) => s.type === "gallery");
  const contact = sections.find((s) => s.type === "contact");
  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  items.push({
    label: "Utama",
    href: page.slug === "home" && hero ? `#${hero.id}` : "index.html",
    current: page.slug === "home",
  });
  if (menu) items.push({ label: "Menu", href: `#${menu.id}` });
  if (page.slug === "about") {
    items.push({ label: "Tentang Kami", href: about ? `#${about.id}` : "about.html", current: true });
  } else if (about) {
    items.push({ label: "Tentang Kami", href: `#${about.id}` });
  } else if (hasAboutPage) {
    items.push({ label: "Tentang Kami", href: "about.html" });
  }
  if (gallery) items.push({ label: "Galeri", href: `#${gallery.id}` });
  if (page.slug === "contact") {
    items.push({ label: "Hubungi", href: contact ? `#${contact.id}` : "contact.html", current: true });
  } else if (contact) {
    items.push({ label: "Hubungi", href: `#${contact.id}` });
  } else if (hasContactPage) {
    items.push({ label: "Hubungi", href: "contact.html" });
  }

  return items;
}

function renderHeader(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const contactSection = page.sections.find((s) => s.type === "contact");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");
  const ctaHref =
    wa.status === "ok"
      ? wa.href
      : contactSection
        ? `#${contactSection.id}`
        : hasContactPage
          ? "contact.html"
          : "#";
  const ctaTarget = wa.status === "ok" ? ' target="_blank" rel="noopener noreferrer"' : "";

  const linksHtml = navItems
    .map(
      (item) =>
        `<li><a href="${escapeLinkHref(item.href)}"${item.current ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a></li>`,
    )
    .join("");

  return `<header class="ss-header" data-section="header"><div class="ss-container ss-header-inner">
<a class="ss-brand" href="index.html">${renderBrandLockup(ctx, false)}</a>
<nav class="ss-nav-desktop" aria-label="Navigasi utama"><ul class="ss-nav-list">${linksHtml}</ul></nav>
<div class="ss-header-actions">
<a class="ss-cta-gold" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>Tempah via WhatsApp</span></a>
<details class="ss-mobile-nav"><summary class="ss-mobile-toggle" aria-label="Buka menu">${ICON_MENU}</summary><div class="ss-mobile-drawer"><ul class="ss-mobile-list">${linksHtml}</ul><a class="ss-cta-gold ss-mobile-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>Tempah via WhatsApp</span></a></div></details>
</div>
</div></header>`;
}

function renderImgOrFallback(src: string | undefined, alt: string, className: string, eager = false): string {
  if (src) {
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${eager ? "" : ' loading="lazy"'} />`;
  }
  return `<div class="ss-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>Ruang imej: ${escapeHtml(alt)}</span></div>`;
}

function renderHeroSection(section: SiteSpecSection, spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const heroSrc = section.image_ref ? ctx.media[section.image_ref] : undefined;
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const contactSection = page.sections.find((s) => s.type === "contact");
  const primaryHref = section.cta ? escapeHref(section.cta.href) : "#menu";
  const primaryLabel = section.cta ? escapeHtml(section.cta.label) : "Lihat Menu";
  const secondaryHref = wa.status === "ok" ? wa.href : contactSection ? `#${contactSection.id}` : "#";
  const secondaryTarget = wa.status === "ok" ? ' target="_blank" rel="noopener noreferrer"' : "";
  const eyebrow = escapeHtml(spec.site.category.toUpperCase());

  const mediaHtml = heroSrc
    ? `<div class="ss-hero-media"><img class="ss-hero-img" src="${escapeHtml(heroSrc)}" alt="${escapeHtml(section.heading)}" /></div>`
    : `<div class="ss-hero-media ss-hero-media-empty"><div class="ss-img-fallback"><span>Ruang gambar utama</span></div></div>`;

  return `<section class="ss-hero" id="${escapeHtml(section.id)}" data-section="hero">
${mediaHtml}
<div class="ss-hero-scrim" aria-hidden="true"></div>
<div class="ss-container ss-hero-inner">
<div class="ss-hero-copy">
<p class="ss-kicker ss-kicker-left"><span>${eyebrow}</span><span class="ss-kicker-rule" aria-hidden="true"></span></p>
<h1 class="ss-hero-title">${escapeHtml(section.heading)}</h1>
${section.description ? `<p class="ss-hero-desc">${escapeHtml(section.description)}</p>` : ""}
<div class="ss-hero-ctas">
<a class="ss-btn-forest" href="${primaryHref}"><span>${primaryLabel}</span>${ICON_ARROW_RIGHT}</a>
${wa.status === "ok" || contactSection ? `<a class="ss-btn-outline" href="${escapeLinkHref(secondaryHref)}"${secondaryTarget}>${ICON_WHATSAPP}<span>Tempah Sekarang</span></a>` : ""}
</div>
</div>
</div>
</section>`;
}

function renderHighlightsSection(section: SiteSpecSection): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const icons = [ICON_LEAF, ICON_CHEF, ICON_HEART];

  const cards = items
    .slice(0, 3)
    .map((item, idx) => {
      const icon = icons[idx % icons.length]!;
      return `<div class="ss-highlight-item"><div class="ss-highlight-icon">${icon}</div><div class="ss-highlight-copy"><h3>${escapeHtml(item.heading)}</h3>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}</div></div>`;
    })
    .join("");

  return `<section class="ss-highlights-wrap" id="${escapeHtml(section.id)}" data-section="highlights" aria-label="${escapeHtml(section.heading)}"><div class="ss-container"><div class="ss-highlights-card">${cards}</div></div></section>`;
}

function renderMenuSection(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  const cards = items
    .map((item) => {
      const parsed = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      const priceBadge = parsed.price ? `<span class="ss-price-pill">${escapeHtml(parsed.price)}</span>` : "";
      return `<article class="ss-menu-card">
<div class="ss-menu-media">${renderImgOrFallback(src, parsed.title, "ss-menu-img")}</div>
<div class="ss-menu-body">
<div class="ss-menu-row"><h3>${escapeHtml(parsed.title)}</h3>${priceBadge}</div>
${parsed.description ? `<p>${escapeHtml(parsed.description)}</p>` : ""}
</div>
</article>`;
    })
    .join("");

  return `<section class="ss-section ss-menu" id="${escapeHtml(section.id)}" data-section="menu"><div class="ss-container">
<div class="ss-section-heading ss-center">
<p class="ss-kicker ss-kicker-center"><span class="ss-kicker-rule" aria-hidden="true"></span><span>MENU PILIHAN KAMI</span><span class="ss-kicker-rule" aria-hidden="true"></span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p class="ss-section-sub">${escapeHtml(section.description)}</p>` : ""}
</div>
<div class="ss-menu-grid">${cards}</div>
</div></section>`;
}

function renderAboutSection(section: SiteSpecSection, ctx: RenderContext): string {
  const src = section.image_ref ? ctx.media[section.image_ref] : undefined;
  const ctaHtml = section.cta
    ? `<div class="ss-about-cta"><a class="ss-btn-forest" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span>${ICON_ARROW_RIGHT}</a></div>`
    : "";

  return `<section class="ss-section ss-about" id="${escapeHtml(section.id)}" data-section="about">
${HIBISCUS_WATERMARK_SVG}
<div class="ss-container ss-about-grid">
<div class="ss-about-media">${renderImgOrFallback(src, section.heading, "ss-about-img")}</div>
<div class="ss-about-copy">
<p class="ss-kicker ss-kicker-left"><span>TENTANG KAMI</span><span class="ss-kicker-rule" aria-hidden="true"></span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${ctaHtml}
</div>
</div>
</section>`;
}

function renderGallerySection(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const tiles = items
    .map((item) => {
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<figure class="ss-gallery-tile">${renderImgOrFallback(src, item.heading, "ss-gallery-img")}</figure>`;
    })
    .join("");

  return `<section class="ss-section ss-gallery" id="${escapeHtml(section.id)}" data-section="gallery"><div class="ss-container">
<div class="ss-section-heading ss-center">
<p class="ss-kicker ss-kicker-center"><span class="ss-kicker-rule" aria-hidden="true"></span><span>GALERI</span><span class="ss-kicker-rule" aria-hidden="true"></span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p class="ss-section-sub">${escapeHtml(section.description)}</p>` : ""}
</div>
<div class="ss-gallery-grid">${tiles}</div>
</div></section>`;
}

function renderTestimonialsSection(section: SiteSpecSection): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";

  const cards = items
    .slice(0, 4)
    .map((item) => {
      const parsed = parseRatingMeta(item);
      const starsCount = parsed.rating ?? 0;
      const stars = starsCount > 0 ? `<div class="ss-stars" aria-label="${starsCount} daripada 5 bintang">${ICON_STAR.repeat(starsCount)}</div>` : "";
      return `<article class="ss-quote-card">
<div class="ss-quote-mark">${ICON_QUOTE}</div>
<div class="ss-quote-content">
${parsed.quote ? `<p class="ss-quote-text">${escapeHtml(parsed.quote)}</p>` : ""}
<div class="ss-quote-meta">
${stars}
<span class="ss-quote-author">${escapeHtml(parsed.author)}</span>
</div>
</div>
</article>`;
    })
    .join("");

  return `<section class="ss-section ss-testimonials-wrap" id="${escapeHtml(section.id)}" data-section="testimonials"><div class="ss-container"><div class="ss-testimonials-panel">
<div class="ss-testimonials-intro">
<p class="ss-kicker ss-kicker-left"><span>TESTIMONI</span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
</div>
<div class="ss-testimonials-grid">${cards}</div>
<div class="ss-testimonials-arrows" aria-hidden="true">
<span class="ss-arrow-circle ss-arrow-light">${ICON_ARROW_LEFT}</span>
<span class="ss-arrow-circle ss-arrow-dark">${ICON_ARROW_RIGHT}</span>
</div>
</div></div></section>`;
}

function renderContactSection(section: SiteSpecSection, ctx: RenderContext): string {
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const email = resolveContactRef("primary_email", ctx.project);
  const brand = businessDisplayName(ctx.project);

  const cards: string[] = [];

  if (address) {
    cards.push(`<div class="ss-contact-card"><div class="ss-contact-icon">${ICON_PIN}</div><div><h3>Alamat</h3><p>${escapeHtml(address)}</p></div></div>`);
  }

  if (hours) {
    cards.push(`<div class="ss-contact-card"><div class="ss-contact-icon">${ICON_CLOCK}</div><div><h3>Waktu Operasi</h3><p>${escapeHtml(hours)}</p></div></div>`);
  }

  const channels: string[] = [];
  if (wa.status === "ok" && ctx.project.primary_whatsapp?.trim()) {
    channels.push(`<a class="ss-contact-line" href="${escapeExternalHref(wa.href)}" target="_blank" rel="noopener noreferrer">${ICON_WHATSAPP}<span>${escapeHtml(ctx.project.primary_whatsapp.trim())} (WhatsApp)</span></a>`);
  }
  if (phone.status === "ok" && ctx.project.primary_phone?.trim()) {
    channels.push(`<a class="ss-contact-line" href="${escapeExternalHref(phone.href)}">${ICON_PHONE}<span>${escapeHtml(ctx.project.primary_phone.trim())}</span></a>`);
  }
  if (email.status === "ok" && ctx.project.primary_email?.trim()) {
    channels.push(`<a class="ss-contact-line" href="${escapeExternalHref(email.href)}">${ICON_MAIL}<span>${escapeHtml(ctx.project.primary_email.trim())}</span></a>`);
  }

  if (channels.length > 0) {
    cards.push(`<div class="ss-contact-card ss-contact-card-channels"><h3>Hubungi Kami</h3><div class="ss-contact-lines">${channels.join("")}</div></div>`);
  }

  if (address) {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    cards.push(`<a class="ss-map-card" href="${escapeExternalHref(mapsUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka lokasi ${escapeHtml(brand)} di Google Maps">
<svg class="ss-map-svg" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="140" fill="#EFF3EC"/>
<path d="M-10 42 C 90 36, 150 96, 330 62" stroke="#FFFFFF" stroke-width="14" fill="none"/>
<path d="M88 -10 C 110 45, 92 92, 134 150" stroke="#F8E7A2" stroke-width="10" fill="none"/>
<path d="M210 -10 C 198 52, 232 98, 250 150" stroke="#FFFFFF" stroke-width="8" fill="none"/>
<rect x="18" y="88" width="60" height="36" rx="6" fill="#DCE6D7"/>
<rect x="234" y="16" width="68" height="42" rx="6" fill="#DCE6D7"/>
</svg>
<span class="ss-map-pin"><span class="ss-map-dot" aria-hidden="true"></span><span class="ss-map-label">${escapeHtml(brand)}</span></span>
</a>`);
  }

  if (cards.length === 0) return "";

  return `<section class="ss-section ss-contact" id="${escapeHtml(section.id)}" data-section="contact"><div class="ss-container">
<div class="ss-section-heading">
<p class="ss-kicker ss-kicker-left"><span>KUNJUNGI KAMI</span><span class="ss-kicker-rule" aria-hidden="true"></span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p class="ss-section-sub">${escapeHtml(section.description)}</p>` : ""}
</div>
<div class="ss-contact-grid">${cards.join("")}</div>
</div></section>`;
}

function renderFooter(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const tagline = ctx.project.tagline?.trim() ?? "";
  const socials = renderSocialIcons(ctx, "footer");

  return `<footer class="ss-footer" data-section="footer">
<div class="ss-container ss-footer-grid">
<div class="ss-footer-brand">
<a class="ss-brand ss-brand-light" href="index.html">${renderBrandLockup(ctx, true)}</a>
${tagline ? `<span class="ss-footer-divider" aria-hidden="true"></span><p class="ss-footer-tagline">${escapeHtml(tagline)}</p>` : ""}
</div>
<div class="ss-footer-col">
<h3>Pautan Pantas</h3>
<ul>${navItems.map((i) => `<li><a href="${escapeLinkHref(i.href)}">${escapeHtml(i.label)}</a></li>`).join("")}</ul>
</div>
${socials ? `<div class="ss-footer-col"><h3>Ikuti Kami</h3>${socials}</div>` : ""}
<div class="ss-footer-col ss-footer-promo">
<h3>Dapatkan Promosi Terkini</h3>
<form class="ss-newsletter" action="#" method="get" onsubmit="return false;">
<label class="ss-sr-only" for="ss-email">Alamat e-mel anda</label>
<input id="ss-email" type="email" placeholder="Masukkan emel anda" />
<button type="submit" aria-label="Langgan promosi">${ICON_ARROW_RIGHT}</button>
</form>
</div>
</div>
<div class="ss-footer-bottom"><div class="ss-container ss-footer-bottom-inner">
<p>© 2026 ${escapeHtml(spec.site.name)}. Semua Hak Cipta Terpelihara.</p>
<div class="ss-footer-legal"><a href="#privacy">Dasar Privasi</a><span aria-hidden="true">|</span><a href="#terms">Terma &amp; Syarat</a></div>
</div></div>
</footer>`;
}

export function renderSajianSignaturePageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssRel: string,
): string {
  const lang = spec.site.language;
  const title = escapeHtml(page.title);
  const siteName = escapeHtml(spec.site.name);
  const heroSection = page.sections.find((s) => s.type === "hero");
  const description = (heroSection?.description?.trim() || heroSection?.heading?.trim() || page.title).slice(0, 160);

  const sectionHtml = page.sections
    .map((section) => {
      switch (section.type) {
        case "hero":
          return renderHeroSection(section, spec, page, ctx);
        case "services":
          return renderHighlightsSection(section);
        case "products":
          return renderMenuSection(section, ctx);
        case "about":
          return renderAboutSection(section, ctx);
        case "gallery":
          return renderGallerySection(section, ctx);
        case "testimonials":
          return renderTestimonialsSection(section);
        case "contact":
          return renderContactSection(section, ctx);
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n");

  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} — ${siteName}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${escapeHtml(fontUrl)}" />
<link rel="stylesheet" href="${escapeHtml(cssRel)}" />
</head>
<body class="${escapeHtml(template.layoutClass)}" data-archetype="${escapeHtml(template.archetype)}">
${renderTopbar(ctx)}
${renderHeader(spec, page, ctx)}
<main class="ss-main">
${sectionHtml}
</main>
${renderFooter(spec, page, ctx)}
</body>
</html>
`;
}

export function buildSajianSignatureCss(template: TemplateConfig, primaryColor: string): string {
  const forest = primaryColor && primaryColor.toLowerCase() !== "#0f3828" ? primaryColor : "#0F3828";
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, 'Times New Roman', serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, sans-serif";

  return `@import url('${fontUrl}');
:root,body.tpl-sajian-signature{
--ss-forest:${forest};
--ss-forest-deep:#0E3325;
--ss-cream:#FAF6EE;
--ss-header:#FBF8F1;
--ss-surface:#FFFFFF;
--ss-sage:#ECEFE9;
--ss-ink:#162A22;
--ss-muted:#54615B;
--ss-gold:#A67C2E;
--ss-gold-btn:#9A7A2E;
--ss-gold-line:#C9AD6B;
--ss-border:#E5DFD2;
--ss-display:${displayFont};
--ss-body:${bodyFont};
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--ss-cream);color:var(--ss-ink);font-family:var(--ss-body);line-height:1.58;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}
a{color:inherit}
.ss-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ss-container{width:100%;max-width:1200px;margin:0 auto;padding:0 24px}

/* 1. Top Information Bar */
.ss-topbar{background:var(--ss-forest);color:#F7F3EA;font-size:12px;line-height:1.3}
.ss-topbar-inner{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px;padding:6px 0;flex-wrap:wrap}
.ss-topbar-left{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.ss-topbar-item{display:inline-flex;align-items:center;gap:6px}
.ss-topbar-item svg{color:#E0BD6F;flex-shrink:0}
.ss-topbar-sep{opacity:.4}
.ss-topbar-socials{display:flex;align-items:center;gap:10px}
.ss-topbar-socials a{color:#F7F3EA;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:999px;transition:color .15s ease,background .15s ease}
.ss-topbar-socials a:hover{color:#E0BD6F;background:rgba(255,255,255,.08)}

/* 2. Header & Navigation */
.ss-header{position:sticky;top:0;z-index:40;background:var(--ss-header);border-bottom:1px solid var(--ss-border)}
.ss-header-inner{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:76px;padding:10px 0}
.ss-brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none;flex-shrink:0}
.ss-logo-mark{flex-shrink:0}
.ss-logo-img{height:40px;width:auto;max-width:120px;object-fit:contain}
.ss-brand-text{display:flex;flex-direction:column;font-family:var(--ss-display);font-weight:700;font-size:18px;line-height:1.02;letter-spacing:.04em;color:var(--ss-forest);text-transform:uppercase}
.ss-brand-light .ss-brand-text{color:#FAF6EE}
.ss-nav-list{display:flex;align-items:center;gap:28px;list-style:none;margin:0;padding:0}
.ss-nav-list a{text-decoration:none;font-size:14px;font-weight:500;color:#273B33;padding:6px 2px;border-bottom:2px solid transparent;white-space:nowrap;transition:color .15s ease,border-color .15s ease}
.ss-nav-list a:hover,.ss-nav-list a[aria-current="page"]{color:var(--ss-forest);border-bottom-color:var(--ss-gold)}
.ss-header-actions{display:flex;align-items:center;gap:12px}
.ss-cta-gold{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 20px;border-radius:999px;background:var(--ss-gold-btn);color:#FFFFFF;font-size:13.5px;font-weight:600;text-decoration:none;white-space:nowrap;box-shadow:0 4px 14px rgba(154,122,46,.24);transition:filter .15s ease,transform .15s ease}
.ss-cta-gold:hover{filter:brightness(.93);transform:translateY(-1px)}
.ss-mobile-nav{display:none;position:relative}
.ss-mobile-toggle{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;border:1px solid var(--ss-border);background:#FFFFFF;color:var(--ss-forest);cursor:pointer}
.ss-mobile-toggle::-webkit-details-marker{display:none}
.ss-mobile-drawer{position:absolute;right:0;top:52px;width:240px;background:#FFFFFF;border:1px solid var(--ss-border);border-radius:14px;padding:14px;box-shadow:0 16px 36px rgba(15,56,40,.14);z-index:60}
.ss-mobile-list{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:4px}
.ss-mobile-list a{display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:8px;text-decoration:none;font-weight:500;color:var(--ss-forest)}
.ss-mobile-list a:hover{background:var(--ss-sage)}
.ss-mobile-wa{width:100%;justify-content:center;font-size:13px}

/* Kicker helper */
.ss-kicker{display:inline-flex;align-items:center;gap:12px;margin:0 0 10px;font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ss-gold)}
.ss-kicker-center{justify-content:center}
.ss-kicker-left{justify-content:flex-start}
.ss-kicker-rule{display:inline-block;width:42px;height:1px;background:var(--ss-gold-line)}

/* 3. Hero Section */
.ss-hero{position:relative;overflow:hidden;background:var(--ss-cream);min-height:485px;display:flex;align-items:center}
.ss-hero-media{position:absolute;inset:0 0 0 28%;z-index:1}
.ss-hero-img{width:100%;height:100%;object-fit:cover;object-position:center right}
.ss-hero-media-empty{background:var(--ss-sage);display:flex;align-items:center;justify-content:center}
.ss-hero-scrim{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(90deg,var(--ss-cream) 0%,var(--ss-cream) 28%,rgba(250,246,238,.88) 42%,rgba(250,246,238,.28) 58%,rgba(250,246,238,0) 74%)}
.ss-hero-inner{position:relative;z-index:3;padding-top:52px;padding-bottom:84px}
.ss-hero-copy{max-width:520px}
.ss-hero-title{margin:0 0 16px;font-family:var(--ss-display);font-size:clamp(2.35rem,4.6vw,3.55rem);font-weight:700;line-height:1.08;letter-spacing:-.015em;color:var(--ss-forest)}
.ss-hero-desc{margin:0 0 28px;font-size:15.5px;line-height:1.65;color:#2E4139;max-width:44ch}
.ss-hero-ctas{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.ss-btn-forest{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 24px;border-radius:999px;background:var(--ss-forest);color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;box-shadow:0 8px 20px rgba(15,56,40,.18);transition:filter .15s ease,transform .15s ease}
.ss-btn-forest:hover{filter:brightness(1.12);transform:translateY(-1px)}
.ss-btn-outline{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 22px;border-radius:999px;background:rgba(255,255,255,.88);border:1.5px solid #BFC7BF;color:var(--ss-forest);font-size:14px;font-weight:600;text-decoration:none;transition:border-color .15s ease,background .15s ease}
.ss-btn-outline svg{color:#1F6F4E}
.ss-btn-outline:hover{border-color:var(--ss-forest);background:#FFFFFF}

/* 4. Highlights Floating Strip */
.ss-highlights-wrap{position:relative;z-index:5;margin-top:-42px;margin-bottom:18px}
.ss-highlights-card{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#FFFFFF;border:1px solid #EAE4D7;border-radius:16px;box-shadow:0 12px 30px rgba(15,56,40,.08);padding:20px 12px}
.ss-highlight-item{display:flex;align-items:center;gap:14px;padding:4px 24px}
.ss-highlight-item+.ss-highlight-item{border-left:1px solid var(--ss-border)}
.ss-highlight-icon{width:44px;height:44px;border-radius:12px;background:#F3F7F4;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.ss-highlight-copy h3{margin:0 0 3px;font-size:15px;font-weight:700;color:var(--ss-forest)}
.ss-highlight-copy p{margin:0;font-size:12.5px;line-height:1.45;color:var(--ss-muted)}

/* Shared section spacing */
.ss-section{padding:54px 0}
.ss-section-heading{margin-bottom:28px}
.ss-center{text-align:center}
.ss-section-heading h2{margin:0 0 8px;font-family:var(--ss-display);font-size:clamp(1.75rem,3vw,2.3rem);font-weight:700;line-height:1.15;color:var(--ss-forest)}
.ss-section-sub{margin:0 auto;font-size:14.5px;color:var(--ss-muted);max-width:56ch}
.ss-section-heading:not(.ss-center) .ss-section-sub{margin-left:0}

/* 5. Featured Menu */
.ss-menu-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
.ss-menu-card{background:#FFFFFF;border:1px solid #EAE4D7;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(15,56,40,.05);display:flex;flex-direction:column;transition:transform .18s ease,box-shadow .18s ease}
.ss-menu-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(15,56,40,.1)}
.ss-menu-media{aspect-ratio:16/10;overflow:hidden;background:#EFECE4}
.ss-menu-img{width:100%;height:100%;object-fit:cover;transition:transform .28s ease}
.ss-menu-card:hover .ss-menu-img{transform:scale(1.03)}
.ss-menu-body{padding:16px 18px 20px;display:flex;flex-direction:column;gap:8px;flex:1}
.ss-menu-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.ss-menu-row h3{margin:0;font-size:16px;font-weight:700;line-height:1.3;color:var(--ss-forest)}
.ss-price-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:8px;background:var(--ss-forest);color:#FFFFFF;font-size:12.5px;font-weight:700;white-space:nowrap;flex-shrink:0}
.ss-menu-body p{margin:0;font-size:13px;line-height:1.55;color:var(--ss-muted)}

/* 6. About the Business */
.ss-about{position:relative;overflow:hidden;background:#F4F0E6}
.ss-hibiscus-bg{position:absolute;right:-36px;top:50%;transform:translateY(-50%);width:250px;height:250px;pointer-events:none;z-index:0}
.ss-about-grid{position:relative;z-index:1;display:grid;grid-template-columns:1.02fr 1fr;gap:48px;align-items:center}
.ss-about-media{border-radius:16px;overflow:hidden;box-shadow:0 14px 32px rgba(15,56,40,.12);aspect-ratio:4/3;background:#EAE4D7}
.ss-about-img{width:100%;height:100%;object-fit:cover}
.ss-about-copy h2{margin:0 0 14px;font-family:var(--ss-display);font-size:clamp(1.85rem,3vw,2.35rem);font-weight:700;line-height:1.15;color:var(--ss-forest)}
.ss-about-copy p{margin:0 0 22px;font-size:14.5px;line-height:1.72;color:#33453E;max-width:50ch}

/* 7. Gallery */
.ss-gallery-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.ss-gallery-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3;background:#EAE4D7;box-shadow:0 4px 14px rgba(15,56,40,.06)}
.ss-gallery-img{width:100%;height:100%;object-fit:cover;transition:transform .25s ease}
.ss-gallery-tile:hover .ss-gallery-img{transform:scale(1.04)}

/* 8. Customer Testimonials */
.ss-testimonials-wrap{padding-top:24px;padding-bottom:36px}
.ss-testimonials-panel{background:var(--ss-sage);border:1px solid #DFE5DC;border-radius:18px;padding:32px;display:grid;grid-template-columns:230px 1fr auto;gap:28px;align-items:center}
.ss-testimonials-intro h2{margin:0 0 8px;font-family:var(--ss-display);font-size:1.75rem;line-height:1.15;color:var(--ss-forest)}
.ss-testimonials-intro p{margin:0;font-size:13.5px;color:var(--ss-muted)}
.ss-testimonials-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.ss-quote-card{background:#FFFFFF;border:1px solid #E5E7E1;border-radius:14px;padding:18px 20px;display:flex;gap:12px;align-items:flex-start;box-shadow:0 4px 14px rgba(15,56,40,.04)}
.ss-quote-mark{flex-shrink:0;margin-top:2px}
.ss-quote-text{margin:0 0 10px;font-size:13px;font-style:italic;line-height:1.55;color:#2E3F38}
.ss-quote-meta{display:flex;flex-direction:column;gap:4px}
.ss-stars{display:inline-flex;gap:2px}
.ss-quote-author{font-size:12.5px;font-weight:700;color:var(--ss-forest)}
.ss-testimonials-arrows{display:flex;align-items:center;gap:8px}
.ss-arrow-circle{width:38px;height:38px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center}
.ss-arrow-light{background:#FFFFFF;color:var(--ss-forest);border:1px solid #D7DDD4}
.ss-arrow-dark{background:var(--ss-forest);color:#FFFFFF}

/* 9. Contact & Location */
.ss-contact-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.ss-contact-card{background:#FFFFFF;border:1px solid #EAE4D7;border-radius:14px;padding:18px;display:flex;gap:12px;align-items:flex-start}
.ss-contact-card-channels{flex-direction:column;gap:10px}
.ss-contact-icon{width:34px;height:34px;border-radius:10px;background:#F2F6F3;color:var(--ss-forest);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.ss-contact-card h3{margin:0 0 5px;font-size:14px;font-weight:700;color:var(--ss-forest)}
.ss-contact-card p{margin:0;font-size:12.5px;line-height:1.55;color:var(--ss-muted)}
.ss-contact-lines{display:flex;flex-direction:column;gap:7px}
.ss-contact-line{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;color:#273B33;text-decoration:none}
.ss-contact-line svg{color:var(--ss-forest);flex-shrink:0}
.ss-contact-line:hover{color:var(--ss-gold)}
.ss-map-card{position:relative;border-radius:14px;overflow:hidden;border:1px solid #DFE4DB;min-height:118px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.ss-map-svg{position:absolute;inset:0;width:100%;height:100%}
.ss-map-pin{position:relative;z-index:2;display:inline-flex;align-items:center;gap:7px;background:#FFFFFF;border:1px solid #E5DFD2;border-radius:999px;padding:6px 12px;box-shadow:0 6px 16px rgba(15,56,40,.14)}
.ss-map-dot{width:11px;height:11px;border-radius:999px;background:#DC2626;box-shadow:0 0 0 3px rgba(220,38,38,.2)}
.ss-map-label{font-size:12px;font-weight:700;color:var(--ss-forest)}

/* 10. Footer */
.ss-footer{background:var(--ss-forest-deep);color:#F4EFE4;margin-top:16px}
.ss-footer-grid{padding:44px 24px 32px;display:grid;grid-template-columns:1.5fr .9fr .9fr 1.25fr;gap:32px;align-items:start}
.ss-footer-brand{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.ss-footer-divider{width:1px;height:36px;background:rgba(255,255,255,.22)}
.ss-footer-tagline{margin:0;font-size:13px;color:rgba(244,239,228,.82);max-width:16ch;line-height:1.45}
.ss-footer-col h3{margin:0 0 12px;font-size:14px;font-weight:700;color:#FAF6EE}
.ss-footer-col ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.ss-footer-col a{font-size:13px;color:rgba(244,239,228,.82);text-decoration:none}
.ss-footer-col a:hover{color:#E0BD6F}
.ss-footer-socials{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ss-footer-socials a{width:32px;height:32px;border-radius:999px;background:#FAF6EE;color:var(--ss-forest);display:inline-flex;align-items:center;justify-content:center;transition:transform .15s ease,background .15s ease}
.ss-footer-socials a:hover{background:#E0BD6F;transform:translateY(-2px)}
.ss-newsletter{display:flex;background:#FFFFFF;border-radius:999px;padding:4px;max-width:290px}
.ss-newsletter input{flex:1;min-width:0;border:none;background:transparent;padding:8px 14px;font-size:12.5px;color:var(--ss-ink);font-family:inherit;outline:none}
.ss-newsletter button{width:36px;height:36px;border-radius:999px;border:none;background:#C79E46;color:var(--ss-forest-deep);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.ss-footer-bottom{border-top:1px solid rgba(255,255,255,.14);padding:14px 0;font-size:12px;color:rgba(244,239,228,.72)}
.ss-footer-bottom-inner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ss-footer-bottom p{margin:0}
.ss-footer-legal{display:flex;align-items:center;gap:10px}
.ss-footer-legal a{color:rgba(244,239,228,.72);text-decoration:none}
.ss-footer-legal a:hover{color:#E0BD6F}

/* Fallback box for missing optional images */
.ss-img-fallback{width:100%;height:100%;min-height:120px;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font-size:12.5px;color:var(--ss-muted);background:#F2EDE2;border:1px dashed #D1C8B4}

/* Tablet */
@media(max-width:1023px){
.ss-nav-list{gap:14px}
.ss-nav-list a{font-size:13px}
.ss-cta-gold{padding:0 14px;font-size:12.5px}
.ss-brand-text{font-size:16px}
.ss-hero{min-height:420px}
.ss-hero-media{inset:0 0 0 18%}
.ss-hero-scrim{background:linear-gradient(90deg,var(--ss-cream) 0%,var(--ss-cream) 22%,rgba(250,246,238,.86) 44%,rgba(250,246,238,.18) 68%,transparent 100%)}
.ss-highlights-card{grid-template-columns:1fr;gap:0;padding:10px 18px}
.ss-highlight-item{padding:14px 4px}
.ss-highlight-item+.ss-highlight-item{border-left:none;border-top:1px solid var(--ss-border)}
.ss-menu-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.ss-about-grid{grid-template-columns:1fr;gap:28px}
.ss-gallery-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.ss-testimonials-panel{grid-template-columns:1fr;gap:20px}
.ss-testimonials-arrows{justify-content:flex-end}
.ss-contact-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.ss-footer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}

/* Mobile */
@media(max-width:767px){
.ss-container{padding:0 16px}
.ss-topbar-inner{justify-content:center;text-align:center;font-size:11px;gap:6px}
.ss-topbar-sep{display:none}
.ss-topbar-socials{display:none}
.ss-nav-desktop{display:none}
.ss-header-actions>.ss-cta-gold{display:none}
.ss-mobile-nav{display:block}
.ss-hero{display:flex;flex-direction:column;min-height:auto}
.ss-hero-media{position:relative;inset:auto;width:100%;aspect-ratio:16/10;order:2}
.ss-hero-img{object-position:78% center}
.ss-hero-scrim{display:none}
.ss-hero-inner{order:1;padding-top:34px;padding-bottom:26px}
.ss-hero-title{font-size:2.15rem}
.ss-hero-ctas{flex-direction:column;align-items:stretch}
.ss-btn-forest,.ss-btn-outline{justify-content:center;width:100%}
.ss-highlights-wrap{margin-top:16px}
.ss-section{padding:38px 0}
.ss-menu-grid{grid-template-columns:1fr}
.ss-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.ss-testimonials-panel{padding:22px 18px}
.ss-testimonials-grid{grid-template-columns:1fr}
.ss-testimonials-arrows{display:none}
.ss-contact-grid{grid-template-columns:1fr}
.ss-footer-grid{grid-template-columns:1fr;gap:24px;padding:34px 16px 26px}
.ss-footer-divider{display:none}
.ss-footer-bottom-inner{flex-direction:column;text-align:center}
.ss-newsletter{max-width:none}
}
`;
}
