/**
 * Dedicated renderer for GOSME Flagship Template #2 — Retail Avenue (`retail-avenue`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Pilihan 1 — Modern Neighborhood Market):
 *   - Forest Green:   #1F3D2B
 *   - Warm Cream:     #FAF8F2
 *   - Soft Sage/Card: #F2F4EC / #FFFFFF
 *   - Lime Accent:    #7EA83B
 *   - Display Font:   Playfair Display (serif)
 *   - Body Font:      Plus Jakarta Sans (sans-serif)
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

const ICON_BASKET = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 11 4-7"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8c.9 0 1.8-.7 2-1.6l1.7-7.4"/><path d="m9 11 1 9"/><path d="m15 11-1 9"/></svg>`;
const ICON_CARROT = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.27 21.7s9.87-3.5 12.73-6.36a4.5 4.5 0 0 0-6.36-6.37C5.77 11.84 2.27 21.7 2.27 21.7z"/><path d="M22 9s-1.33-2-3.5-2C16.86 7 15 9 15 9"/><path d="M15 2s-2 1.33-2 3.5C13 7.14 15 9 15 9"/></svg>`;
const ICON_BOTTLE = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v4l-3 5v9a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9l-3-5V2"/><path d="M8 2h8"/><path d="M7 14h10"/></svg>`;
const ICON_HOME_CARE = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
const ICON_BAG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
const ICON_CART = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
const ICON_WHATSAPP = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_TAG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>`;
const ICON_PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_MAIL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const ICON_FB = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`;
const ICON_IG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_TT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`;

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

function parsePriceMeta(item: SiteSpecItem): { title: string; subtitle: string; price: string | null } {
  const rawHeading = item.heading.trim();
  const rawDesc = (item.description ?? "").trim();
  const pipeMatch = rawHeading.match(/^(.+?)\s*\|\s*(RM\s*[\d,]+(?:\.\d{2})?)$/i);
  if (pipeMatch) {
    return { title: pipeMatch[1]!.trim(), subtitle: rawDesc, price: pipeMatch[2]!.replace(/\s+/g, "").toUpperCase() };
  }
  const descPipe = rawDesc.match(/^(RM\s*[\d,]+(?:\.\d{2})?)\s*\|\s*(.+)$/i);
  if (descPipe) {
    return { title: rawHeading, subtitle: descPipe[2]!.trim(), price: descPipe[1]!.replace(/\s+/g, "").toUpperCase() };
  }
  return { title: rawHeading, subtitle: rawDesc, price: null };
}

function renderImgOrFallback(src: string | undefined, alt: string, className: string): string {
  if (src) {
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />`;
  }
  return `<div class="ra-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function renderTopbar(ctx: RenderContext): string {
  const tagline = ctx.project.tagline?.trim() ?? "";
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const text = tagline || [address, hours].filter(Boolean).join("  |  ");
  if (!text) return "";
  return `<div class="ra-topbar" data-section="topbar"><div class="ra-container ra-topbar-inner"><span>${ICON_CART}<span>${escapeHtml(text)}</span></span></div></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const about = sections.find((s) => s.type === "about");
  const products = sections.find((s) => s.type === "products");
  const contact = sections.find((s) => s.type === "contact");
  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  items.push({ label: "Utama", href: page.slug === "home" && hero ? `#${hero.id}` : "index.html", current: page.slug === "home" });
  if (page.slug === "about") items.push({ label: "Tentang Kami", href: about ? `#${about.id}` : "about.html", current: true });
  else if (about) items.push({ label: "Tentang Kami", href: `#${about.id}` });
  else if (hasAboutPage) items.push({ label: "Tentang Kami", href: "about.html" });
  if (products) items.push({ label: "Produk", href: `#${products.id}` });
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
    ? `<img class="ra-logo-img" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand)}" />`
    : `<span class="ra-logo-mark${light ? " ra-logo-mark-light" : ""}">${ICON_BASKET}</span>`;
  return `<span class="ra-brand-wrap">${mark}<span class="ra-brand-text"><span class="ra-brand-name">${escapeHtml(brand)}</span>${sub ? `<span class="ra-brand-sub">${escapeHtml(sub)}</span>` : ""}</span></span>`;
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

  return `<header class="ra-header" data-section="header"><div class="ra-container ra-header-inner">
<a class="ra-brand" href="index.html">${renderBrand(ctx, false)}</a>
<nav class="ra-nav-desktop" aria-label="Navigasi utama"><ul class="ra-nav-list">${linksHtml}</ul></nav>
<div class="ra-header-actions">
<a class="ra-btn-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a>
<details class="ra-mobile-nav"><summary class="ra-mobile-toggle" aria-label="Buka menu">${ICON_MENU}</summary><div class="ra-mobile-drawer"><ul class="ra-mobile-list">${linksHtml}</ul><a class="ra-btn-wa ra-mobile-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a></div></details>
</div>
</div></header>`;
}

function renderHero(section: SiteSpecSection, spec: SiteSpecV11, ctx: RenderContext): string {
  const heroSrc = section.image_ref ? ctx.media[section.image_ref] : undefined;
  const ctaHref = section.cta ? escapeHref(section.cta.href) : "#";
  const ctaLabel = section.cta ? escapeHtml(section.cta.label) : "Beli Sekarang";
  const eyebrow = escapeHtml(spec.site.category.toUpperCase());

  return `<section class="ra-hero" id="${escapeHtml(section.id)}" data-section="hero">
<div class="ra-hero-media">${heroSrc ? `<img class="ra-hero-img" src="${escapeHtml(heroSrc)}" alt="${escapeHtml(section.heading)}" />` : `<div class="ra-img-fallback"><span>Ruang imej utama</span></div>`}</div>
<div class="ra-hero-scrim" aria-hidden="true"></div>
<div class="ra-container ra-hero-inner"><div class="ra-hero-copy">
<p class="ra-eyebrow">${eyebrow}</p>
<h1>${escapeHtml(section.heading)}</h1>
${section.description ? `<p class="ra-hero-desc">${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<div class="ra-hero-ctas"><a class="ra-btn-forest" href="${ctaHref}">${ICON_CART}<span>${ctaLabel}</span></a></div>` : ""}
</div></div>
<div class="ra-hero-wave" aria-hidden="true"></div>
</section>`;
}

function renderCategories(section: SiteSpecSection): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const icons = [ICON_BASKET, ICON_CARROT, ICON_BOTTLE, ICON_HOME_CARE, ICON_BAG];
  const cards = items
    .slice(0, 5)
    .map(
      (item, idx) =>
        `<div class="ra-cat-card"><span class="ra-cat-icon">${icons[idx % icons.length]!}</span><h3>${escapeHtml(item.heading)}</h3></div>`,
    )
    .join("");
  return `<section class="ra-section ra-categories" id="${escapeHtml(section.id)}" data-section="services"><div class="ra-container">
<div class="ra-heading-center"><span class="ra-rule" aria-hidden="true"></span><h2>${escapeHtml(section.heading)}</h2><span class="ra-rule" aria-hidden="true"></span></div>
<div class="ra-cat-grid">${cards}</div>
</div></section>`;
}

function renderProducts(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map((item) => {
      const parsed = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="ra-product-card">
<div class="ra-product-media">${renderImgOrFallback(src, parsed.title, "ra-product-img")}</div>
<div class="ra-product-body">
<h3>${escapeHtml(parsed.title)}</h3>
${parsed.subtitle ? `<p class="ra-product-sub">${escapeHtml(parsed.subtitle)}</p>` : ""}
${parsed.price ? `<p class="ra-product-price">${escapeHtml(parsed.price)}</p>` : ""}
</div>
</article>`;
    })
    .join("");
  return `<section class="ra-section ra-products" id="${escapeHtml(section.id)}" data-section="products"><div class="ra-container">
<div class="ra-heading-center"><span class="ra-rule" aria-hidden="true"></span><h2>${escapeHtml(section.heading)}</h2><span class="ra-rule" aria-hidden="true"></span></div>
${section.description ? `<p class="ra-section-sub">${escapeHtml(section.description)}</p>` : ""}
<div class="ra-product-grid">${cards}</div>
</div></section>`;
}

function renderAbout(section: SiteSpecSection, ctx: RenderContext): string {
  const src = section.image_ref ? ctx.media[section.image_ref] : undefined;
  return `<section class="ra-section ra-about" id="${escapeHtml(section.id)}" data-section="about"><div class="ra-container ra-about-grid">
<div class="ra-about-media">${renderImgOrFallback(src, section.heading, "ra-about-img")}</div>
<div class="ra-about-copy">
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="ra-btn-forest" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span>${ICON_ARROW_RIGHT}</a>` : ""}
</div>
</div></section>`;
}

function renderPromoBanner(section: SiteSpecSection, ctx: RenderContext): string {
  const imgRef = section.image_ref ?? section.items?.[0]?.image_ref;
  const src = imgRef ? ctx.media[imgRef] : undefined;
  return `<section class="ra-section ra-promo-wrap" id="${escapeHtml(section.id)}" data-section="gallery"><div class="ra-container"><div class="ra-promo-card">
<div class="ra-promo-copy">
<p class="ra-promo-kicker">${ICON_TAG}<span>PROMOSI MINGGUAN</span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="ra-btn-forest" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span></a>` : ""}
</div>
<div class="ra-promo-media">${renderImgOrFallback(src, section.heading, "ra-promo-img")}</div>
</div></div></section>`;
}

function renderTestimonials(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .slice(0, 3)
    .map((item) => {
      const avatarSrc = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="ra-quote-card">
${avatarSrc ? `<img class="ra-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(item.heading)}" loading="lazy" />` : ""}
<div class="ra-quote-body">
${item.description ? `<p class="ra-quote-text">&ldquo;${escapeHtml(item.description)}&rdquo;</p>` : ""}
<p class="ra-quote-author">&mdash; ${escapeHtml(item.heading)}</p>
</div>
</article>`;
    })
    .join("");
  return `<section class="ra-section ra-testimonials" id="${escapeHtml(section.id)}" data-section="testimonials"><div class="ra-container">
<div class="ra-heading-center"><h2>${escapeHtml(section.heading)}</h2></div>
<div class="ra-quote-grid">${cards}</div>
</div></section>`;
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
    cols.push(`<div class="ra-contact-col"><h3>Lawati Kedai Kami</h3>${address ? `<p class="ra-contact-item">${ICON_PIN}<span>${escapeHtml(address)}</span></p>` : ""}${hours ? `<p class="ra-contact-meta">${escapeHtml(hours)}</p>` : ""}</div>`);
  }
  const channels: string[] = [];
  if (wa.status === "ok" && ctx.project.primary_whatsapp?.trim()) {
    channels.push(`<a class="ra-contact-item" href="${escapeExternalHref(wa.href)}" target="_blank" rel="noopener noreferrer">${ICON_WHATSAPP}<span>${escapeHtml(ctx.project.primary_whatsapp.trim())}</span></a>`);
  }
  if (phone.status === "ok" && ctx.project.primary_phone?.trim()) {
    channels.push(`<a class="ra-contact-item" href="${escapeExternalHref(phone.href)}">${ICON_PHONE}<span>${escapeHtml(ctx.project.primary_phone.trim())}</span></a>`);
  }
  if (email.status === "ok" && ctx.project.primary_email?.trim()) {
    channels.push(`<a class="ra-contact-item" href="${escapeExternalHref(email.href)}">${ICON_MAIL}<span>${escapeHtml(ctx.project.primary_email.trim())}</span></a>`);
  }
  if (channels.length > 0) {
    cols.push(`<div class="ra-contact-col"><h3>Hubungi Kami</h3><div class="ra-contact-links">${channels.join("")}</div></div>`);
  }
  if (address) {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    cols.push(`<a class="ra-map-card" href="${escapeExternalHref(mapsUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka lokasi ${escapeHtml(brand)} di Google Maps">
<svg class="ra-map-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="150" fill="#EFF2EA"/>
<path d="M-10 40 C 100 32, 160 110, 330 68" stroke="#FFFFFF" stroke-width="14" fill="none"/>
<path d="M96 -10 C 115 55, 88 100, 145 160" stroke="#F4E29A" stroke-width="10" fill="none"/>
<rect x="20" y="96" width="60" height="36" rx="6" fill="#DCE5D0"/>
</svg>
<span class="ra-map-pin"><span class="ra-map-dot" aria-hidden="true"></span><span>${escapeHtml(brand)}</span></span>
</a>`);
  }
  if (cols.length === 0) return "";
  return `<section class="ra-section ra-contact" id="${escapeHtml(section.id)}" data-section="contact"><div class="ra-container"><div class="ra-contact-panel">${cols.join("")}</div></div></section>`;
}

function renderFooter(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const links = ctx.project.social_links;
  const socials: string[] = [];
  if (links?.facebook?.trim()) socials.push(`<a href="${escapeExternalHref(links.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">${ICON_FB}</a>`);
  if (links?.instagram?.trim()) socials.push(`<a href="${escapeExternalHref(links.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${ICON_IG}</a>`);
  if (links?.tiktok?.trim()) socials.push(`<a href="${escapeExternalHref(links.tiktok)}" target="_blank" rel="noopener noreferrer" aria-label="TikTok">${ICON_TT}</a>`);

  return `<footer class="ra-footer" data-section="footer"><div class="ra-container ra-footer-inner">
<a class="ra-brand ra-brand-light" href="index.html">${renderBrand(ctx, true)}</a>
<ul class="ra-footer-nav">${navItems.map((i) => `<li><a href="${escapeLinkHref(i.href)}">${escapeHtml(i.label)}</a></li>`).join("")}</ul>
${socials.length > 0 ? `<div class="ra-footer-socials">${socials.join("")}</div>` : ""}
</div><div class="ra-footer-bottom"><div class="ra-container"><p>&copy; 2026 ${escapeHtml(spec.site.name)}. Hak Cipta Terpelihara.</p></div></div></footer>`;
}

export function renderRetailAvenuePageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssRel: string,
): string {
  const heroSection = page.sections.find((s) => s.type === "hero");
  const description = (heroSection?.description?.trim() || heroSection?.heading?.trim() || page.title).slice(0, 160);
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;

  const sectionHtml = page.sections
    .map((section) => {
      switch (section.type) {
        case "hero":
          return renderHero(section, spec, ctx);
        case "services":
          return renderCategories(section);
        case "products":
          return renderProducts(section, ctx);
        case "about":
          return renderAbout(section, ctx);
        case "gallery":
          return renderPromoBanner(section, ctx);
        case "testimonials":
          return renderTestimonials(section, ctx);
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
<main class="ra-main">
${sectionHtml}
</main>
${renderFooter(spec, page, ctx)}
</body>
</html>
`;
}

export function buildRetailAvenueCss(template: TemplateConfig, primaryColor: string): string {
  const forest = primaryColor && primaryColor.toLowerCase() !== "#1f3d2b" ? primaryColor : "#1F3D2B";
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `@import url('${fontUrl}');
:root,body.tpl-retail-avenue{
--ra-forest:${forest};
--ra-forest-deep:#183021;
--ra-cream:#FAF8F2;
--ra-card:#FFFFFF;
--ra-sage:#EDF1E6;
--ra-lime:#7EA83B;
--ra-lime-soft:#DCE8C7;
--ra-ink:#1C2B22;
--ra-muted:#546358;
--ra-border:#E3E0D4;
--ra-display:${displayFont};
--ra-body:${bodyFont};
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--ra-cream);color:var(--ra-ink);font-family:var(--ra-body);line-height:1.58;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}
a{color:inherit}
.ra-container{width:100%;max-width:1180px;margin:0 auto;padding:0 24px}

.ra-topbar{background:var(--ra-forest-deep);color:#F3F5EE;font-size:12px}
.ra-topbar-inner{display:flex;align-items:center;justify-content:center;min-height:36px;padding:6px 0;text-align:center}
.ra-topbar-inner>span{display:inline-flex;align-items:center;gap:8px}
.ra-topbar-inner svg{color:var(--ra-lime);flex-shrink:0}

.ra-header{position:sticky;top:0;z-index:40;background:rgba(250,248,242,.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--ra-border)}
.ra-header-inner{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:74px;padding:10px 0}
.ra-brand{text-decoration:none;flex-shrink:0}
.ra-brand-wrap{display:inline-flex;align-items:center;gap:10px}
.ra-logo-img{height:38px;width:auto;object-fit:contain}
.ra-logo-mark{width:40px;height:40px;border-radius:10px;background:var(--ra-sage);color:var(--ra-forest);display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--ra-lime-soft)}
.ra-logo-mark-light{background:rgba(255,255,255,.12);color:#E2F0C8;border-color:rgba(255,255,255,.2)}
.ra-brand-text{display:flex;flex-direction:column}
.ra-brand-name{font-family:var(--ra-display);font-weight:700;font-size:18px;line-height:1.05;color:var(--ra-forest)}
.ra-brand-sub{font-size:11px;color:var(--ra-muted);margin-top:2px}
.ra-brand-light .ra-brand-name{color:#FAF8F2}
.ra-brand-light .ra-brand-sub{color:rgba(250,248,242,.72)}

.ra-nav-list{display:flex;align-items:center;gap:26px;list-style:none;margin:0;padding:0}
.ra-nav-list a{text-decoration:none;font-size:14px;font-weight:500;color:var(--ra-ink);padding:6px 2px;border-bottom:2px solid transparent;white-space:nowrap}
.ra-nav-list a:hover,.ra-nav-list a[aria-current="page"]{color:var(--ra-forest);border-bottom-color:var(--ra-lime)}
.ra-header-actions{display:flex;align-items:center;gap:10px}
.ra-btn-wa{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 18px;border-radius:999px;background:var(--ra-forest);color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap}
.ra-btn-wa:hover{filter:brightness(1.1)}
.ra-mobile-nav{display:none;position:relative}
.ra-mobile-toggle{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;border:1px solid var(--ra-border);background:#FFFFFF;color:var(--ra-forest);cursor:pointer}
.ra-mobile-toggle::-webkit-details-marker{display:none}
.ra-mobile-drawer{position:absolute;right:0;top:52px;width:236px;background:#FFFFFF;border:1px solid var(--ra-border);border-radius:14px;padding:14px;box-shadow:0 16px 36px rgba(31,61,43,.14);z-index:60}
.ra-mobile-list{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:4px}
.ra-mobile-list a{display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:8px;text-decoration:none;font-weight:500;color:var(--ra-forest)}
.ra-mobile-list a:hover{background:var(--ra-sage)}
.ra-mobile-wa{width:100%;justify-content:center}

.ra-hero{position:relative;overflow:hidden;background:var(--ra-cream);min-height:470px;display:flex;align-items:center}
.ra-hero-media{position:absolute;inset:0 0 0 32%;z-index:1}
.ra-hero-img{width:100%;height:100%;object-fit:cover;object-position:center right}
.ra-hero-scrim{position:absolute;inset:0;z-index:2;background:linear-gradient(90deg,var(--ra-cream) 0%,var(--ra-cream) 34%,rgba(250,248,242,.86) 49%,rgba(250,248,242,.12) 72%,transparent 100%)}
.ra-hero-inner{position:relative;z-index:3;padding:58px 0 82px}
.ra-hero-copy{max-width:490px}
.ra-eyebrow{margin:0 0 10px;font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ra-lime)}
.ra-hero-copy h1{margin:0 0 14px;font-family:var(--ra-display);font-size:clamp(2.2rem,4vw,3.3rem);line-height:1.08;font-weight:700;color:var(--ra-forest)}
.ra-hero-desc{margin:0 0 24px;color:var(--ra-muted);font-size:15.5px;line-height:1.6}
.ra-btn-forest{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 24px;border-radius:999px;background:var(--ra-forest);color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap}
.ra-btn-forest:hover{filter:brightness(1.1)}
.ra-hero-wave{position:absolute;left:0;right:0;bottom:0;height:28px;z-index:4;background:var(--ra-cream);border-top:4px solid var(--ra-lime-soft);border-radius:100% 100% 0 0 / 28px 28px 0 0}

.ra-section{padding:48px 0}
.ra-heading-center{display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:26px;text-align:center}
.ra-heading-center h2{margin:0;font-family:var(--ra-display);font-size:clamp(1.6rem,2.6vw,2.1rem);color:var(--ra-forest)}
.ra-rule{display:inline-block;width:36px;height:2px;background:var(--ra-lime-soft)}
.ra-section-sub{text-align:center;max-width:580px;margin:-14px auto 26px;color:var(--ra-muted);font-size:14.5px}

.ra-cat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}
.ra-cat-card{background:var(--ra-card);border:1px solid var(--ra-border);border-radius:16px;padding:22px 14px;text-align:center;box-shadow:0 6px 18px rgba(31,61,43,.04)}
.ra-cat-icon{width:50px;height:50px;margin:0 auto 12px;border-radius:999px;background:var(--ra-sage);color:var(--ra-forest);display:inline-flex;align-items:center;justify-content:center}
.ra-cat-card h3{margin:0;font-size:13.5px;font-weight:600;color:var(--ra-forest)}

.ra-product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.ra-product-card{background:var(--ra-card);border:1px solid var(--ra-border);border-radius:16px;overflow:hidden;box-shadow:0 8px 22px rgba(31,61,43,.05);display:flex;flex-direction:column}
.ra-product-media{aspect-ratio:1/1;background:#F7F4EC;overflow:hidden}
.ra-product-img{width:100%;height:100%;object-fit:cover}
.ra-product-body{padding:16px;text-align:center;display:flex;flex-direction:column;gap:4px;flex:1}
.ra-product-body h3{margin:0;font-size:15px;font-weight:700;color:var(--ra-ink)}
.ra-product-sub{margin:0;font-size:12.5px;color:var(--ra-muted)}
.ra-product-price{margin:auto 0 0;padding-top:8px;font-size:16px;font-weight:700;color:var(--ra-forest)}

.ra-about-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:36px;align-items:center}
.ra-about-media{border-radius:18px;overflow:hidden;box-shadow:0 14px 32px rgba(31,61,43,.08)}
.ra-about-img{width:100%;aspect-ratio:4/3;object-fit:cover}
.ra-about-copy h2{margin:0 0 12px;font-family:var(--ra-display);font-size:clamp(1.65rem,2.6vw,2.1rem);color:var(--ra-forest)}
.ra-about-copy p{margin:0 0 22px;color:var(--ra-muted);font-size:15px;line-height:1.68}

.ra-promo-card{background:var(--ra-sage);border:1px solid var(--ra-lime-soft);border-radius:20px;padding:30px 36px;display:grid;grid-template-columns:1.1fr .9fr;gap:28px;align-items:center}
.ra-promo-kicker{display:inline-flex;align-items:center;gap:7px;margin:0 0 8px;font-size:12px;font-weight:700;color:var(--ra-forest)}
.ra-promo-kicker svg{color:var(--ra-lime)}
.ra-promo-copy h2{margin:0 0 10px;font-family:var(--ra-display);font-size:clamp(1.55rem,2.4vw,2rem);color:var(--ra-forest)}
.ra-promo-copy p{margin:0 0 20px;color:var(--ra-muted);font-size:14.5px}
.ra-promo-media{border-radius:16px;overflow:hidden}
.ra-promo-img{width:100%;aspect-ratio:16/10;object-fit:cover}

.ra-quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;max-width:780px;margin:0 auto}
.ra-quote-card{background:var(--ra-card);border:1px solid var(--ra-border);border-radius:18px;padding:24px;display:flex;align-items:center;gap:18px;box-shadow:0 8px 20px rgba(31,61,43,.04)}
.ra-avatar{width:68px;height:68px;border-radius:999px;object-fit:cover;flex-shrink:0;border:2px solid var(--ra-lime-soft)}
.ra-quote-text{margin:0 0 8px;font-style:italic;color:var(--ra-ink);font-size:14.5px}
.ra-quote-author{margin:0;font-weight:700;font-size:13px;color:var(--ra-forest)}

.ra-contact-panel{display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:24px;background:var(--ra-card);border:1px solid var(--ra-border);border-radius:18px;padding:26px;align-items:center}
.ra-contact-col h3{margin:0 0 10px;font-family:var(--ra-display);font-size:18px;color:var(--ra-forest)}
.ra-contact-links{display:flex;flex-direction:column;gap:8px}
.ra-contact-item{display:inline-flex;align-items:flex-start;gap:8px;margin:0;text-decoration:none;color:var(--ra-ink);font-size:13.5px}
.ra-contact-item svg{color:var(--ra-lime);margin-top:2px;flex-shrink:0}
.ra-contact-meta{margin:8px 0 0;color:var(--ra-muted);font-size:13px}
.ra-map-card{position:relative;display:block;border-radius:14px;overflow:hidden;border:1px solid var(--ra-border);text-decoration:none;min-height:140px}
.ra-map-svg{width:100%;height:140px;display:block}
.ra-map-pin{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;background:#FFFFFF;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;color:var(--ra-forest);box-shadow:0 6px 16px rgba(0,0,0,.12)}
.ra-map-dot{width:8px;height:8px;border-radius:999px;background:#DC2626}

.ra-footer{background:var(--ra-forest);color:#FAF8F2;margin-top:20px}
.ra-footer-inner{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:30px 0;flex-wrap:wrap}
.ra-footer-nav{display:flex;align-items:center;gap:22px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
.ra-footer-nav a{color:rgba(250,248,242,.86);text-decoration:none;font-size:13.5px}
.ra-footer-nav a:hover{color:var(--ra-lime)}
.ra-footer-socials{display:flex;align-items:center;gap:10px}
.ra-footer-socials a{width:32px;height:32px;border-radius:999px;background:rgba(255,255,255,.12);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center}
.ra-footer-bottom{border-top:1px solid rgba(255,255,255,.12);padding:14px 0;text-align:center;font-size:12px;color:rgba(250,248,242,.72)}
.ra-footer-bottom p{margin:0}

.ra-img-fallback{width:100%;height:100%;min-height:120px;display:flex;align-items:center;justify-content:center;padding:12px;background:var(--ra-sage);color:var(--ra-muted);font-size:12px;border:1px dashed var(--ra-border);text-align:center}

@media(max-width:1023px){
.ra-nav-list{gap:16px}
.ra-cat-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.ra-product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.ra-about-grid,.ra-promo-card,.ra-contact-panel{grid-template-columns:1fr}
.ra-hero-media{inset:0 0 0 22%}
}
@media(max-width:767px){
.ra-container{padding:0 16px}
.ra-nav-desktop,.ra-header-actions>.ra-btn-wa{display:none}
.ra-mobile-nav{display:block}
.ra-hero{display:flex;flex-direction:column;min-height:auto}
.ra-hero-media{position:relative;inset:auto;width:100%;aspect-ratio:16/10;order:2}
.ra-hero-scrim,.ra-hero-wave{display:none}
.ra-hero-inner{order:1;padding:34px 0 24px}
.ra-section{padding:36px 0}
.ra-cat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.ra-product-grid{grid-template-columns:1fr}
.ra-promo-card{padding:22px 18px}
.ra-quote-card{flex-direction:column;text-align:center}
.ra-footer-inner{flex-direction:column;text-align:center}
}
`;
}
