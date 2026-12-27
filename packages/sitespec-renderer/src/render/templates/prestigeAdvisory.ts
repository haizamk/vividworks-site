/**
 * Dedicated renderer for GOSME Flagship Template #4 — Prestige Advisory (`prestige-advisory`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Pilihan 3 — Boutique Professional):
 *   - Deep Petrol Teal: #103C42
 *   - Teal Dark:        #0B2C30
 *   - Warm Cream:       #FAF7F2
 *   - Copper Accent:    #B87443 / #C47B47
 *   - Display Font:     Playfair Display (serif)
 *   - Body Font:        Plus Jakarta Sans (sans-serif)
 */
import { businessDisplayName, resolveContactRef } from "../../contact/resolver.js";
import { escapeHref, escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type {
  RenderContext,
  SiteSpecPage,
  SiteSpecSection,
  SiteSpecV11,
} from "../../types.js";

const DEFAULT_FONT_IMPORT =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

const ICON_CHART = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V9"/><path d="M17 16v-7"/></svg>`;
const ICON_CALC = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="11" y2="11"/><line x1="12" x2="12" y1="11" y2="11"/><line x1="16" x2="16" y1="11" y2="11"/><line x1="8" x2="8" y1="15" y2="15"/><line x1="12" x2="12" y1="15" y2="15"/><line x1="16" x2="16" y1="15" y2="15"/></svg>`;
const ICON_PILLAR = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><polygon points="12 2 20 7 4 7"/></svg>`;
const ICON_USERS = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
const ICON_LEAF = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`;
const ICON_LAYERS = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`;
const ICON_CALENDAR = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`;
const ICON_WHATSAPP = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_MAIL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const ICON_FB = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`;
const ICON_IG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_IN = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>`;

function escapeExternalHref(raw: string): string {
  const trimmed = raw.trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(trimmed) ? escapeHtml(trimmed) : "#";
}

function escapeLinkHref(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/") || /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return escapeExternalHref(trimmed);
}

function renderImgOrFallback(src: string | undefined, alt: string, className: string): string {
  if (src) {
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />`;
  }
  return `<div class="pa-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function renderTopbar(ctx: RenderContext): string {
  const tagline = ctx.project.tagline?.trim() ?? "";
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const text = tagline || [address, hours].filter(Boolean).join("  |  ");
  if (!text) return "";
  return `<div class="pa-topbar" data-section="topbar"><div class="pa-container pa-topbar-inner"><span>${ICON_USERS}<span>${escapeHtml(text)}</span></span></div></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const service = sections.find((s) => s.type === "services");
  const about = sections.find((s) => s.type === "about");
  const contact = sections.find((s) => s.type === "contact");
  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  items.push({ label: "Utama", href: page.slug === "home" && hero ? `#${hero.id}` : "index.html", current: page.slug === "home" });
  if (service) items.push({ label: "Perkhidmatan", href: `#${service.id}` });
  if (page.slug === "about") items.push({ label: "Tentang Kami", href: about ? `#${about.id}` : "about.html", current: true });
  else if (about) items.push({ label: "Tentang Kami", href: `#${about.id}` });
  else if (hasAboutPage) items.push({ label: "Tentang Kami", href: "about.html" });
  if (page.slug === "contact") items.push({ label: "Hubungi Kami", href: contact ? `#${contact.id}` : "contact.html", current: true });
  else if (contact) items.push({ label: "Hubungi Kami", href: `#${contact.id}` });
  else if (hasContactPage) items.push({ label: "Hubungi Kami", href: "contact.html" });
  return items;
}

function renderBrand(ctx: RenderContext, light = false): string {
  const brand = businessDisplayName(ctx.project);
  const sub = ctx.project.business_category?.trim() ?? "";
  const logoUrl = ctx.project.logo_url?.trim();
  const mark = logoUrl
    ? `<img class="pa-logo-img" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand)}" />`
    : `<span class="pa-logo-mark${light ? " pa-logo-mark-light" : ""}">${ICON_LEAF}</span>`;
  return `<span class="pa-brand-wrap">${mark}<span class="pa-brand-text"><span class="pa-brand-name">${escapeHtml(brand)}</span>${sub ? `<span class="pa-brand-sub">${escapeHtml(sub)}</span>` : ""}</span></span>`;
}

function renderHeader(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const contactSection = page.sections.find((s) => s.type === "contact");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");
  const ctaHref = wa.status === "ok" ? wa.href : contactSection ? `#${contactSection.id}` : hasContactPage ? "contact.html" : "#";
  const ctaTarget = wa.status === "ok" ? ' target="_blank" rel="noopener noreferrer"' : "";
  const linksHtml = navItems
    .map((i) => `<li><a href="${escapeLinkHref(i.href)}"${i.current ? ' aria-current="page"' : ""}>${escapeHtml(i.label)}</a></li>`)
    .join("");

  return `<header class="pa-header" data-section="header"><div class="pa-container pa-header-inner">
<a class="pa-brand" href="index.html">${renderBrand(ctx, false)}</a>
<nav class="pa-nav-desktop" aria-label="Navigasi utama"><ul class="pa-nav-list">${linksHtml}</ul></nav>
<div class="pa-header-actions">
<a class="pa-btn-copper" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a>
<details class="pa-mobile-nav"><summary class="pa-mobile-toggle" aria-label="Buka menu">${ICON_MENU}</summary><div class="pa-mobile-drawer"><ul class="pa-mobile-list">${linksHtml}</ul><a class="pa-btn-copper pa-mobile-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a></div></details>
</div>
</div></header>`;
}

function renderHero(section: SiteSpecSection, spec: SiteSpecV11, ctx: RenderContext): string {
  const heroSrc = section.image_ref ? ctx.media[section.image_ref] : undefined;
  const ctaHref = section.cta ? escapeHref(section.cta.href) : "#";
  const ctaLabel = section.cta ? escapeHtml(section.cta.label) : "Jadualkan Konsultasi";
  const eyebrow = escapeHtml(spec.site.category.toUpperCase());

  return `<section class="pa-hero" id="${escapeHtml(section.id)}" data-section="hero">
<div class="pa-hero-media">${heroSrc ? `<img class="pa-hero-img" src="${escapeHtml(heroSrc)}" alt="${escapeHtml(section.heading)}" />` : `<div class="pa-img-fallback pa-img-fallback-dark"><span>Ruang potret perunding</span></div>`}</div>
<div class="pa-hero-scrim" aria-hidden="true"></div>
<div class="pa-container pa-hero-inner"><div class="pa-hero-copy">
<p class="pa-eyebrow">${eyebrow}</p>
<h1>${escapeHtml(section.heading)}</h1>
${section.description ? `<p class="pa-hero-desc">${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="pa-btn-copper" href="${ctaHref}">${ICON_CALENDAR}<span>${ctaLabel}</span></a>` : ""}
</div></div>
</section>`;
}

function renderServices(section: SiteSpecSection, isValues = false): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const icons = isValues ? [ICON_USERS, ICON_LEAF, ICON_LAYERS] : [ICON_CHART, ICON_CALC, ICON_PILLAR];
  const cards = items
    .slice(0, 6)
    .map(
      (item, idx) =>
        `<article class="${isValues ? "pa-value-item" : "pa-service-card"}"><span class="${isValues ? "pa-value-icon" : "pa-service-icon"}">${icons[idx % icons.length]!}</span><h3>${escapeHtml(item.heading)}</h3>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}</article>`,
    )
    .join("");
  return `<section class="pa-section ${isValues ? "pa-values" : "pa-services"}" id="${escapeHtml(section.id)}" data-section="services"><div class="pa-container">
<div class="pa-heading-center"><h2>${escapeHtml(section.heading)}</h2></div>
<div class="${isValues ? "pa-value-grid" : "pa-service-grid"}">${cards}</div>
</div></section>`;
}

function renderAbout(section: SiteSpecSection, ctx: RenderContext): string {
  const src = section.image_ref ? ctx.media[section.image_ref] : undefined;
  return `<section class="pa-section pa-about" id="${escapeHtml(section.id)}" data-section="about"><div class="pa-container pa-about-grid">
<div class="pa-about-media">${renderImgOrFallback(src, section.heading, "pa-about-img")}</div>
<div class="pa-about-copy">
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="pa-btn-copper" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span>${ICON_ARROW_RIGHT}</a>` : ""}
</div>
</div></section>`;
}

function renderTestimonials(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .slice(0, 3)
    .map((item) => {
      const avatarSrc = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="pa-quote-card">
${avatarSrc ? `<img class="pa-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(item.heading)}" loading="lazy" />` : ""}
<div class="pa-quote-body">
${item.description ? `<p class="pa-quote-text">&ldquo;${escapeHtml(item.description)}&rdquo;</p>` : ""}
<p class="pa-quote-author">&mdash; ${escapeHtml(item.heading)}</p>
</div>
</article>`;
    })
    .join("");
  return `<section class="pa-section pa-testimonials" id="${escapeHtml(section.id)}" data-section="testimonials"><div class="pa-container">
<div class="pa-heading-center"><h2>${escapeHtml(section.heading)}</h2></div>
<div class="pa-quote-grid">${cards}</div>
</div></section>`;
}

function renderConsultationBanner(section: SiteSpecSection, ctx: RenderContext): string {
  const imgRef = section.image_ref ?? section.items?.[0]?.image_ref;
  const src = imgRef ? ctx.media[imgRef] : undefined;
  return `<section class="pa-section pa-cta-wrap" id="${escapeHtml(section.id)}" data-section="gallery"><div class="pa-container"><div class="pa-cta-card">
<div class="pa-cta-copy">
<p class="pa-cta-kicker">${ICON_CALENDAR}<span>SESI PERUNDINGAN</span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="pa-btn-copper" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span></a>` : ""}
</div>
<div class="pa-cta-media">${renderImgOrFallback(src, section.heading, "pa-cta-img")}</div>
</div></div></section>`;
}

function renderContact(section: SiteSpecSection, ctx: RenderContext): string {
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const email = resolveContactRef("primary_email", ctx.project);
  const brand = businessDisplayName(ctx.project);

  const cols: string[] = [];
  if (address || hours) {
    cols.push(`<div class="pa-contact-col"><h3>Lawati Kami</h3>${address ? `<p class="pa-contact-item">${ICON_PIN}<span>${escapeHtml(address)}</span></p>` : ""}${hours ? `<p class="pa-contact-meta">${escapeHtml(hours)}</p>` : ""}</div>`);
  }
  const channels: string[] = [];
  if (wa.status === "ok" && ctx.project.primary_whatsapp?.trim()) {
    channels.push(`<a class="pa-contact-item" href="${escapeExternalHref(wa.href)}" target="_blank" rel="noopener noreferrer">${ICON_WHATSAPP}<span>${escapeHtml(ctx.project.primary_whatsapp.trim())}</span></a>`);
  }
  if (phone.status === "ok" && ctx.project.primary_phone?.trim()) {
    channels.push(`<a class="pa-contact-item" href="${escapeExternalHref(phone.href)}">${ICON_PHONE}<span>${escapeHtml(ctx.project.primary_phone.trim())}</span></a>`);
  }
  if (email.status === "ok" && ctx.project.primary_email?.trim()) {
    channels.push(`<a class="pa-contact-item" href="${escapeExternalHref(email.href)}">${ICON_MAIL}<span>${escapeHtml(ctx.project.primary_email.trim())}</span></a>`);
  }
  if (channels.length > 0) {
    cols.push(`<div class="pa-contact-col"><h3>Hubungi Kami</h3><div class="pa-contact-links">${channels.join("")}</div></div>`);
  }
  if (address) {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    cols.push(`<a class="pa-map-card" href="${escapeExternalHref(mapsUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka lokasi ${escapeHtml(brand)} di Google Maps">
<svg class="pa-map-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="150" fill="#ECEAE3"/>
<path d="M-10 44 C 95 34, 160 112, 330 62" stroke="#FFFFFF" stroke-width="14" fill="none"/>
<path d="M100 -10 C 120 50, 92 100, 148 160" stroke="#F0D9B5" stroke-width="10" fill="none"/>
<rect x="22" y="96" width="60" height="36" rx="6" fill="#D4DFDF"/>
</svg>
<span class="pa-map-pin"><span class="pa-map-dot" aria-hidden="true"></span><span>${escapeHtml(brand)}</span></span>
</a>`);
  }
  if (cols.length === 0) return "";
  return `<section class="pa-section pa-contact" id="${escapeHtml(section.id)}" data-section="contact"><div class="pa-container"><div class="pa-contact-panel">${cols.join("")}</div></div></section>`;
}

function renderFooter(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const links = ctx.project.social_links;
  const socials: string[] = [];
  if (links?.facebook?.trim()) socials.push(`<a href="${escapeExternalHref(links.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">${ICON_FB}</a>`);
  if (links?.instagram?.trim()) socials.push(`<a href="${escapeExternalHref(links.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${ICON_IG}</a>`);
  if (links?.youtube?.trim()) socials.push(`<a href="${escapeExternalHref(links.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">${ICON_IN}</a>`);

  return `<footer class="pa-footer" data-section="footer"><div class="pa-container pa-footer-inner">
<a class="pa-brand pa-brand-light" href="index.html">${renderBrand(ctx, true)}</a>
<ul class="pa-footer-nav">${navItems.map((i) => `<li><a href="${escapeLinkHref(i.href)}">${escapeHtml(i.label)}</a></li>`).join("")}</ul>
${socials.length > 0 ? `<div class="pa-footer-socials">${socials.join("")}</div>` : ""}
</div><div class="pa-footer-bottom"><div class="pa-container"><p>&copy; 2026 ${escapeHtml(spec.site.name)}. Hak Cipta Terpelihara.</p></div></div></footer>`;
}

export function renderPrestigeAdvisoryPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssRel: string,
): string {
  const heroSection = page.sections.find((s) => s.type === "hero");
  const description = (heroSection?.description?.trim() || heroSection?.heading?.trim() || page.title).slice(0, 160);
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;

  let serviceCount = 0;
  const sectionHtml = page.sections
    .map((section) => {
      switch (section.type) {
        case "hero":
          return renderHero(section, spec, ctx);
        case "services": {
          serviceCount += 1;
          const isValues = serviceCount >= 2 || /nilai|value/i.test(section.id);
          return renderServices(section, isValues);
        }
        case "about":
          return renderAbout(section, ctx);
        case "testimonials":
          return renderTestimonials(section, ctx);
        case "gallery":
          return renderConsultationBanner(section, ctx);
        case "products":
          return renderServices(section, false);
        case "contact":
          return renderContact(section, ctx);
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="${spec.site.language}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(page.title)} &mdash; ${escapeHtml(spec.site.name)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="${escapeHtml(fontUrl)}" />
<link rel="stylesheet" href="${escapeHtml(cssRel)}" />
</head>
<body class="${escapeHtml(template.layoutClass)}" data-archetype="${escapeHtml(template.archetype)}">
${renderTopbar(ctx)}
${renderHeader(spec, page, ctx)}
<main class="pa-main">
${sectionHtml}
</main>
${renderFooter(spec, page, ctx)}
</body>
</html>
`;
}

export function buildPrestigeAdvisoryCss(template: TemplateConfig, primaryColor: string): string {
  const teal = primaryColor && primaryColor.toLowerCase() !== "#103c42" ? primaryColor : "#103C42";
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `@import url('${fontUrl}');
:root,body.tpl-prestige-advisory{
--pa-teal:${teal};
--pa-teal-deep:#0B2C30;
--pa-cream:#FAF7F2;
--pa-card:#FFFFFF;
--pa-copper:#B87443;
--pa-copper-light:#D49B6E;
--pa-ink:#16292B;
--pa-muted:#546566;
--pa-border:#E3DFD6;
--pa-display:${displayFont};
--pa-body:${bodyFont};
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--pa-cream);color:var(--pa-ink);font-family:var(--pa-body);line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}
a{color:inherit}
.pa-container{width:100%;max-width:1180px;margin:0 auto;padding:0 24px}

.pa-topbar{background:var(--pa-teal-deep);color:#F4EFE6;font-size:12px}
.pa-topbar-inner{display:flex;align-items:center;justify-content:center;min-height:36px;padding:6px 0;text-align:center}
.pa-topbar-inner>span{display:inline-flex;align-items:center;gap:8px}
.pa-topbar-inner svg{color:var(--pa-copper-light);width:15px;height:15px;flex-shrink:0}

.pa-header{position:sticky;top:0;z-index:40;background:rgba(250,247,242,.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--pa-border)}
.pa-header-inner{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:76px;padding:10px 0}
.pa-brand{text-decoration:none;flex-shrink:0}
.pa-brand-wrap{display:inline-flex;align-items:center;gap:10px}
.pa-logo-img{height:38px;width:auto;object-fit:contain}
.pa-logo-mark{width:38px;height:38px;border-radius:10px;background:var(--pa-teal);color:var(--pa-copper-light);display:inline-flex;align-items:center;justify-content:center}
.pa-logo-mark-light{background:rgba(255,255,255,.12);color:var(--pa-copper-light)}
.pa-brand-text{display:flex;flex-direction:column}
.pa-brand-name{font-family:var(--pa-display);font-weight:700;font-size:18px;line-height:1.05;color:var(--pa-teal)}
.pa-brand-sub{font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--pa-muted);margin-top:2px}
.pa-brand-light .pa-brand-name{color:#FAF7F2}
.pa-brand-light .pa-brand-sub{color:rgba(250,247,242,.7)}

.pa-nav-list{display:flex;align-items:center;gap:26px;list-style:none;margin:0;padding:0}
.pa-nav-list a{text-decoration:none;font-size:13.5px;font-weight:500;color:var(--pa-ink);padding:6px 2px;border-bottom:2px solid transparent;white-space:nowrap}
.pa-nav-list a:hover,.pa-nav-list a[aria-current="page"]{color:var(--pa-teal);border-bottom-color:var(--pa-copper)}
.pa-header-actions{display:flex;align-items:center;gap:10px}
.pa-btn-copper{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 20px;border-radius:6px;background:var(--pa-copper);color:#FFFFFF;font-size:13.5px;font-weight:600;text-decoration:none;white-space:nowrap}
.pa-btn-copper:hover{filter:brightness(.94)}
.pa-mobile-nav{display:none;position:relative}
.pa-mobile-toggle{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:8px;border:1px solid var(--pa-border);background:#FFFFFF;color:var(--pa-teal);cursor:pointer}
.pa-mobile-toggle::-webkit-details-marker{display:none}
.pa-mobile-drawer{position:absolute;right:0;top:52px;width:236px;background:#FFFFFF;border:1px solid var(--pa-border);border-radius:10px;padding:14px;box-shadow:0 16px 36px rgba(16,60,66,.16);z-index:60}
.pa-mobile-list{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:4px}
.pa-mobile-list a{display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:6px;text-decoration:none;font-weight:500;color:var(--pa-teal)}
.pa-mobile-list a:hover{background:var(--pa-cream)}
.pa-mobile-wa{width:100%;justify-content:center}

.pa-hero{position:relative;overflow:hidden;background:var(--pa-teal);color:#FAF7F2;min-height:480px;display:flex;align-items:center}
.pa-hero-media{position:absolute;inset:0 0 0 34%;z-index:1}
.pa-hero-img{width:100%;height:100%;object-fit:cover;object-position:center top}
.pa-hero-scrim{position:absolute;inset:0;z-index:2;background:linear-gradient(90deg,var(--pa-teal) 0%,var(--pa-teal) 35%,rgba(16,60,66,.86) 52%,rgba(16,60,66,.18) 76%,transparent 100%)}
.pa-hero-inner{position:relative;z-index:3;padding:64px 0}
.pa-hero-copy{max-width:480px}
.pa-eyebrow{margin:0 0 12px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--pa-copper-light)}
.pa-hero-copy h1{margin:0 0 14px;font-family:var(--pa-display);font-size:clamp(2.25rem,4vw,3.3rem);line-height:1.08;font-weight:600;color:#FAF7F2}
.pa-hero-desc{margin:0 0 26px;color:rgba(250,247,242,.86);font-size:15.5px;line-height:1.65}

.pa-section{padding:50px 0}
.pa-heading-center{text-align:center;margin-bottom:28px}
.pa-heading-center h2{margin:0;font-family:var(--pa-display);font-size:clamp(1.65rem,2.6vw,2.15rem);color:var(--pa-teal)}

.pa-service-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.pa-service-card{background:var(--pa-card);border:1px solid var(--pa-border);border-top:3px solid var(--pa-copper);border-radius:10px;padding:28px 24px;text-align:center;box-shadow:0 8px 22px rgba(16,60,66,.05)}
.pa-service-icon{width:54px;height:54px;margin:0 auto 14px;border-radius:12px;background:#F7EFE7;color:var(--pa-copper);display:inline-flex;align-items:center;justify-content:center}
.pa-service-card h3{margin:0 0 8px;font-family:var(--pa-display);font-size:18px;color:var(--pa-teal)}
.pa-service-card p{margin:0;color:var(--pa-muted);font-size:14px;line-height:1.6}

.pa-about-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:40px;align-items:center}
.pa-about-media{border-radius:12px;overflow:hidden;box-shadow:0 14px 30px rgba(16,60,66,.08)}
.pa-about-img{width:100%;aspect-ratio:4/3;object-fit:cover}
.pa-about-copy h2{margin:0 0 12px;font-family:var(--pa-display);font-size:clamp(1.65rem,2.6vw,2.1rem);color:var(--pa-teal)}
.pa-about-copy p{margin:0 0 24px;color:var(--pa-muted);font-size:15px;line-height:1.7}

.pa-values{background:#F3EFE8;border-top:1px solid var(--pa-border);border-bottom:1px solid var(--pa-border)}
.pa-value-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;text-align:center}
.pa-value-icon{width:46px;height:46px;margin:0 auto 10px;border-radius:999px;background:var(--pa-card);color:var(--pa-copper);display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--pa-border)}
.pa-value-item h3{margin:0 0 4px;font-size:15px;font-weight:700;color:var(--pa-teal)}
.pa-value-item p{margin:0;font-size:13px;color:var(--pa-muted)}

.pa-quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;max-width:780px;margin:0 auto}
.pa-quote-card{background:var(--pa-card);border:1px solid var(--pa-border);border-radius:12px;padding:24px;display:flex;align-items:center;gap:18px;box-shadow:0 8px 20px rgba(16,60,66,.04)}
.pa-avatar{width:68px;height:68px;border-radius:999px;object-fit:cover;flex-shrink:0;border:2px solid var(--pa-copper-light)}
.pa-quote-text{margin:0 0 8px;font-style:italic;color:var(--pa-ink);font-size:14.5px}
.pa-quote-author{margin:0;font-weight:700;font-size:13px;color:var(--pa-teal)}

.pa-cta-card{background:var(--pa-teal);color:#FAF7F2;border-radius:14px;overflow:hidden;display:grid;grid-template-columns:1.1fr .9fr;align-items:center}
.pa-cta-copy{padding:38px 42px}
.pa-cta-kicker{display:inline-flex;align-items:center;gap:7px;margin:0 0 10px;font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--pa-copper-light)}
.pa-cta-copy h2{margin:0 0 10px;font-family:var(--pa-display);font-size:clamp(1.6rem,2.5vw,2.1rem);color:#FAF7F2}
.pa-cta-copy p{margin:0 0 22px;color:rgba(250,247,242,.85);font-size:14.5px}
.pa-cta-media{height:100%}
.pa-cta-img{width:100%;height:100%;min-height:220px;object-fit:cover}

.pa-contact-panel{display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:26px;background:var(--pa-card);border:1px solid var(--pa-border);border-radius:12px;padding:28px;align-items:center}
.pa-contact-col h3{margin:0 0 10px;font-family:var(--pa-display);font-size:18px;color:var(--pa-teal)}
.pa-contact-links{display:flex;flex-direction:column;gap:8px}
.pa-contact-item{display:inline-flex;align-items:flex-start;gap:8px;margin:0;text-decoration:none;color:var(--pa-ink);font-size:13.5px}
.pa-contact-item svg{color:var(--pa-copper);margin-top:2px;flex-shrink:0}
.pa-contact-meta{margin:8px 0 0;color:var(--pa-muted);font-size:13px}
.pa-map-card{position:relative;display:block;border-radius:8px;overflow:hidden;border:1px solid var(--pa-border);text-decoration:none;min-height:140px}
.pa-map-svg{width:100%;height:140px;display:block}
.pa-map-pin{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;background:#FFFFFF;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;color:var(--pa-teal);box-shadow:0 6px 16px rgba(0,0,0,.12)}
.pa-map-dot{width:8px;height:8px;border-radius:999px;background:#DC2626}

.pa-footer{background:var(--pa-teal-deep);color:#FAF7F2;margin-top:16px}
.pa-footer-inner{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:30px 0;flex-wrap:wrap}
.pa-footer-nav{display:flex;align-items:center;gap:22px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
.pa-footer-nav a{color:rgba(250,247,242,.85);text-decoration:none;font-size:13.5px}
.pa-footer-nav a:hover{color:var(--pa-copper-light)}
.pa-footer-socials{display:flex;align-items:center;gap:10px}
.pa-footer-socials a{width:32px;height:32px;border-radius:999px;background:rgba(255,255,255,.12);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center}
.pa-footer-bottom{border-top:1px solid rgba(255,255,255,.12);padding:14px 0;text-align:center;font-size:12px;color:rgba(250,247,242,.68)}
.pa-footer-bottom p{margin:0}

.pa-img-fallback{width:100%;height:100%;min-height:120px;display:flex;align-items:center;justify-content:center;padding:12px;background:#ECEAE3;color:var(--pa-muted);font-size:12px;border:1px dashed var(--pa-border);text-align:center}
.pa-img-fallback-dark{background:var(--pa-teal-deep);color:rgba(250,247,242,.7);border-color:rgba(255,255,255,.2)}

@media(max-width:1023px){
.pa-nav-list{gap:16px}
.pa-service-grid,.pa-value-grid{grid-template-columns:1fr}
.pa-about-grid,.pa-cta-card,.pa-contact-panel{grid-template-columns:1fr}
.pa-hero-media{inset:0 0 0 22%}
}
@media(max-width:767px){
.pa-container{padding:0 16px}
.pa-nav-desktop,.pa-header-actions>.pa-btn-copper{display:none}
.pa-mobile-nav{display:block}
.pa-hero{display:flex;flex-direction:column;min-height:auto}
.pa-hero-media{position:relative;inset:auto;width:100%;aspect-ratio:16/10;order:2}
.pa-hero-scrim{display:none}
.pa-hero-inner{order:1;padding:34px 0 24px}
.pa-section{padding:38px 0}
.pa-cta-copy{padding:26px 20px}
.pa-quote-card{flex-direction:column;text-align:center}
.pa-footer-inner{flex-direction:column;text-align:center}
}
`;
}
