/**
 * Dedicated renderer for GOSME Flagship Template #3 — Maison Elegance (`maison-elegance`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Pilihan 2 — Modern Chic Fashion & Beauty):
 *   - Jet Black:    #141414
 *   - Pure White:   #FFFFFF
 *   - Warm Beige:   #F3EEE6 / #D6C7B2
 *   - Charcoal:     #23211E
 *   - Display Font: Playfair Display (serif)
 *   - Body Font:    Plus Jakarta Sans (sans-serif)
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

const ICON_HANGER = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6a2 2 0 1 0-2-2"/><path d="M12 6v2L3 16a2 2 0 0 0 1.2 3.6h15.6A2 2 0 0 0 21 16l-9-8"/></svg>`;
const ICON_SCARF = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M7 10c0 5-2 9-2 11h14c0-2-2-6-2-11"/></svg>`;
const ICON_SHOE = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17h16v-2c-3 0-6-3-8-7L9 6 4 17Z"/><path d="M4 17v2"/></svg>`;
const ICON_BAG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`;
const ICON_BEAUTY = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="10" width="5" height="10" rx="1"/><path d="M7 10V6h3v4"/><rect x="14" y="8" width="4" height="12" rx="1"/><path d="M15 8V5h2v3"/></svg>`;
const ICON_WHATSAPP = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1Zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1Z"/></svg>`;
const ICON_PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_MAIL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const ICON_TAG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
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
  return `<div class="me-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function renderTopbar(ctx: RenderContext): string {
  const tagline = ctx.project.tagline?.trim() ?? "";
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const text = tagline || [address, hours].filter(Boolean).join("  |  ");
  if (!text) return "";
  return `<div class="me-topbar" data-section="topbar"><div class="me-container me-topbar-inner"><span>${ICON_BAG}<span>${escapeHtml(text)}</span></span></div></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const products = sections.find((s) => s.type === "products");
  const about = sections.find((s) => s.type === "about");
  const contact = sections.find((s) => s.type === "contact");
  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  items.push({ label: "Utama", href: page.slug === "home" && hero ? `#${hero.id}` : "index.html", current: page.slug === "home" });
  if (products) items.push({ label: "Koleksi", href: `#${products.id}` });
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
  const initial = escapeHtml((brand.trim().charAt(0) || "M").toUpperCase());
  const mark = logoUrl
    ? `<img class="me-logo-img" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand)}" />`
    : `<span class="me-monogram${light ? " me-monogram-light" : ""}" aria-hidden="true">${initial}</span>`;
  return `<span class="me-brand-wrap">${mark}<span class="me-brand-text"><span class="me-brand-name">${escapeHtml(brand)}</span>${sub ? `<span class="me-brand-sub">${escapeHtml(sub)}</span>` : ""}</span></span>`;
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

  return `<header class="me-header" data-section="header"><div class="me-container me-header-inner">
<a class="me-brand" href="index.html">${renderBrand(ctx, false)}</a>
<nav class="me-nav-desktop" aria-label="Navigasi utama"><ul class="me-nav-list">${linksHtml}</ul></nav>
<div class="me-header-actions">
<a class="me-btn-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a>
<details class="me-mobile-nav"><summary class="me-mobile-toggle" aria-label="Buka menu">${ICON_MENU}</summary><div class="me-mobile-drawer"><ul class="me-mobile-list">${linksHtml}</ul><a class="me-btn-wa me-mobile-wa" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_WHATSAPP}<span>WhatsApp</span></a></div></details>
</div>
</div></header>`;
}

function renderHero(section: SiteSpecSection, spec: SiteSpecV11, ctx: RenderContext): string {
  const heroSrc = section.image_ref ? ctx.media[section.image_ref] : undefined;
  const ctaHref = section.cta ? escapeHref(section.cta.href) : "#";
  const ctaLabel = section.cta ? escapeHtml(section.cta.label) : "Lihat Koleksi";
  const eyebrow = escapeHtml(spec.site.category.toUpperCase());

  return `<section class="me-hero" id="${escapeHtml(section.id)}" data-section="hero">
<div class="me-hero-media">${heroSrc ? `<img class="me-hero-img" src="${escapeHtml(heroSrc)}" alt="${escapeHtml(section.heading)}" />` : `<div class="me-img-fallback"><span>Ruang imej editorial</span></div>`}</div>
<div class="me-hero-scrim" aria-hidden="true"></div>
<div class="me-container me-hero-inner"><div class="me-hero-copy">
<p class="me-eyebrow">${eyebrow}</p>
<h1>${escapeHtml(section.heading)}</h1>
${section.description ? `<p class="me-hero-desc">${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="me-btn-black" href="${ctaHref}">${ICON_BAG}<span>${ctaLabel}</span></a>` : ""}
</div></div>
</section>`;
}

function renderCategories(section: SiteSpecSection): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const icons = [ICON_HANGER, ICON_SCARF, ICON_SHOE, ICON_BAG, ICON_BEAUTY];
  const cards = items
    .slice(0, 5)
    .map(
      (item, idx) =>
        `<div class="me-cat-card"><span class="me-cat-icon">${icons[idx % icons.length]!}</span><h3>${escapeHtml(item.heading)}</h3></div>`,
    )
    .join("");
  return `<section class="me-section me-categories" id="${escapeHtml(section.id)}" data-section="services"><div class="me-container">
<div class="me-heading-center"><span class="me-rule" aria-hidden="true"></span><h2>${escapeHtml(section.heading)}</h2><span class="me-rule" aria-hidden="true"></span></div>
<div class="me-cat-grid">${cards}</div>
</div></section>`;
}

function renderCollection(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map((item) => {
      const parsed = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="me-product-card">
<div class="me-product-media">${renderImgOrFallback(src, parsed.title, "me-product-img")}</div>
<div class="me-product-body">
<h3>${escapeHtml(parsed.title)}</h3>
${parsed.subtitle ? `<p class="me-product-sub">${escapeHtml(parsed.subtitle)}</p>` : ""}
${parsed.price ? `<p class="me-product-price">${escapeHtml(parsed.price)}</p>` : ""}
</div>
</article>`;
    })
    .join("");
  return `<section class="me-section me-collection" id="${escapeHtml(section.id)}" data-section="products"><div class="me-container">
<div class="me-heading-center"><span class="me-rule" aria-hidden="true"></span><h2>${escapeHtml(section.heading)}</h2><span class="me-rule" aria-hidden="true"></span></div>
<div class="me-product-grid">${cards}</div>
</div></section>`;
}

function renderAbout(section: SiteSpecSection, ctx: RenderContext): string {
  const src = section.image_ref ? ctx.media[section.image_ref] : undefined;
  return `<section class="me-section me-about" id="${escapeHtml(section.id)}" data-section="about"><div class="me-container me-about-grid">
<div class="me-about-media">${renderImgOrFallback(src, section.heading, "me-about-img")}</div>
<div class="me-about-copy">
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="me-btn-black" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span>${ICON_ARROW_RIGHT}</a>` : ""}
</div>
</div></section>`;
}

function renderPromoBanner(section: SiteSpecSection, ctx: RenderContext): string {
  const imgRef = section.image_ref ?? section.items?.[0]?.image_ref;
  const src = imgRef ? ctx.media[imgRef] : undefined;
  return `<section class="me-section me-promo-wrap" id="${escapeHtml(section.id)}" data-section="gallery"><div class="me-container"><div class="me-promo-card">
<div class="me-promo-copy">
<p class="me-promo-kicker">${ICON_TAG}<span>TAWARAN ISTIMEWA</span></p>
<h2>${escapeHtml(section.heading)}</h2>
${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
${section.cta ? `<a class="me-btn-beige" href="${escapeHref(section.cta.href)}"><span>${escapeHtml(section.cta.label)}</span></a>` : ""}
</div>
<div class="me-promo-media">${renderImgOrFallback(src, section.heading, "me-promo-img")}</div>
</div></div></section>`;
}

function renderTestimonials(section: SiteSpecSection, ctx: RenderContext): string {
  const items = section.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .slice(0, 3)
    .map((item) => {
      const avatarSrc = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="me-quote-card">
${avatarSrc ? `<img class="me-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(item.heading)}" loading="lazy" />` : ""}
<div class="me-quote-body">
${item.description ? `<p class="me-quote-text">&ldquo;${escapeHtml(item.description)}&rdquo;</p>` : ""}
<p class="me-quote-author">&mdash; ${escapeHtml(item.heading)}</p>
</div>
</article>`;
    })
    .join("");
  return `<section class="me-section me-testimonials" id="${escapeHtml(section.id)}" data-section="testimonials"><div class="me-container">
<div class="me-heading-center"><h2>${escapeHtml(section.heading)}</h2></div>
<div class="me-quote-grid">${cards}</div>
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
    cols.push(`<div class="me-contact-col"><h3>Lawati Butik Kami</h3>${address ? `<p class="me-contact-item">${ICON_PIN}<span>${escapeHtml(address)}</span></p>` : ""}${hours ? `<p class="me-contact-meta">${escapeHtml(hours)}</p>` : ""}</div>`);
  }
  const channels: string[] = [];
  if (wa.status === "ok" && ctx.project.primary_whatsapp?.trim()) {
    channels.push(`<a class="me-contact-item" href="${escapeExternalHref(wa.href)}" target="_blank" rel="noopener noreferrer">${ICON_WHATSAPP}<span>${escapeHtml(ctx.project.primary_whatsapp.trim())}</span></a>`);
  }
  if (phone.status === "ok" && ctx.project.primary_phone?.trim()) {
    channels.push(`<a class="me-contact-item" href="${escapeExternalHref(phone.href)}">${ICON_PHONE}<span>${escapeHtml(ctx.project.primary_phone.trim())}</span></a>`);
  }
  if (email.status === "ok" && ctx.project.primary_email?.trim()) {
    channels.push(`<a class="me-contact-item" href="${escapeExternalHref(email.href)}">${ICON_MAIL}<span>${escapeHtml(ctx.project.primary_email.trim())}</span></a>`);
  }
  if (channels.length > 0) {
    cols.push(`<div class="me-contact-col"><h3>Hubungi Kami</h3><div class="me-contact-links">${channels.join("")}</div></div>`);
  }
  if (address) {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    cols.push(`<a class="me-map-card" href="${escapeExternalHref(mapsUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka lokasi ${escapeHtml(brand)} di Google Maps">
<svg class="me-map-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="150" fill="#F1ECE4"/>
<path d="M-10 46 C 95 34, 160 112, 330 62" stroke="#FFFFFF" stroke-width="14" fill="none"/>
<path d="M100 -10 C 120 50, 92 100, 148 160" stroke="#E0D3BF" stroke-width="10" fill="none"/>
<rect x="22" y="96" width="60" height="36" rx="4" fill="#E6DED1"/>
</svg>
<span class="me-map-pin"><span class="me-map-dot" aria-hidden="true"></span><span>${escapeHtml(brand)}</span></span>
</a>`);
  }
  if (cols.length === 0) return "";
  return `<section class="me-section me-contact" id="${escapeHtml(section.id)}" data-section="contact"><div class="me-container"><div class="me-contact-panel">${cols.join("")}</div></div></section>`;
}

function renderFooter(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const navItems = buildNavItems(page, spec);
  const links = ctx.project.social_links;
  const socials: string[] = [];
  if (links?.facebook?.trim()) socials.push(`<a href="${escapeExternalHref(links.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook">${ICON_FB}</a>`);
  if (links?.instagram?.trim()) socials.push(`<a href="${escapeExternalHref(links.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${ICON_IG}</a>`);
  if (links?.tiktok?.trim()) socials.push(`<a href="${escapeExternalHref(links.tiktok)}" target="_blank" rel="noopener noreferrer" aria-label="TikTok">${ICON_TT}</a>`);

  return `<footer class="me-footer" data-section="footer"><div class="me-container me-footer-inner">
<a class="me-brand me-brand-light" href="index.html">${renderBrand(ctx, true)}</a>
<ul class="me-footer-nav">${navItems.map((i) => `<li><a href="${escapeLinkHref(i.href)}">${escapeHtml(i.label)}</a></li>`).join("")}</ul>
${socials.length > 0 ? `<div class="me-footer-socials">${socials.join("")}</div>` : ""}
</div><div class="me-footer-bottom"><div class="me-container"><p>&copy; 2026 ${escapeHtml(spec.site.name)}. Hak Cipta Terpelihara.</p></div></div></footer>`;
}

export function renderMaisonElegancePageHtml(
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
          return renderCollection(section, ctx);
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
<main class="me-main">
${sectionHtml}
</main>
${renderFooter(spec, page, ctx)}
</body>
</html>
`;
}

export function buildMaisonEleganceCss(template: TemplateConfig, primaryColor: string): string {
  const black = primaryColor && primaryColor.toLowerCase() !== "#141414" ? primaryColor : "#141414";
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `@import url('${fontUrl}');
:root,body.tpl-maison-elegance{
--me-black:${black};
--me-charcoal:#23211E;
--me-white:#FFFFFF;
--me-beige:#F3EEE6;
--me-beige-deep:#D6C7B2;
--me-ink:#1C1B19;
--me-muted:#625C54;
--me-border:#E8E2D9;
--me-display:${displayFont};
--me-body:${bodyFont};
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--me-white);color:var(--me-ink);font-family:var(--me-body);line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}
a{color:inherit}
.me-container{width:100%;max-width:1180px;margin:0 auto;padding:0 24px}

.me-topbar{background:var(--me-black);color:#F3EEE6;font-size:11.5px;letter-spacing:.03em}
.me-topbar-inner{display:flex;align-items:center;justify-content:center;min-height:36px;padding:6px 0;text-align:center}
.me-topbar-inner>span{display:inline-flex;align-items:center;gap:8px}
.me-topbar-inner svg{color:var(--me-beige-deep);flex-shrink:0}

.me-header{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--me-border)}
.me-header-inner{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:76px;padding:10px 0}
.me-brand{text-decoration:none;flex-shrink:0}
.me-brand-wrap{display:inline-flex;align-items:center;gap:10px}
.me-logo-img{height:38px;width:auto;object-fit:contain}
.me-monogram{font-family:var(--me-display);font-style:italic;font-size:30px;line-height:1;color:var(--me-black)}
.me-monogram-light{color:var(--me-beige-deep)}
.me-brand-text{display:flex;flex-direction:column}
.me-brand-name{font-family:var(--me-display);font-weight:700;font-size:18px;line-height:1.05;color:var(--me-black);letter-spacing:.01em}
.me-brand-sub{font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--me-muted);margin-top:3px}
.me-brand-light .me-brand-name{color:#FFFFFF}
.me-brand-light .me-brand-sub{color:rgba(243,238,230,.7)}

.me-nav-list{display:flex;align-items:center;gap:28px;list-style:none;margin:0;padding:0}
.me-nav-list a{text-decoration:none;font-size:13.5px;font-weight:500;color:var(--me-ink);padding:6px 2px;border-bottom:1.5px solid transparent;white-space:nowrap}
.me-nav-list a:hover,.me-nav-list a[aria-current="page"]{color:var(--me-black);border-bottom-color:var(--me-black)}
.me-header-actions{display:flex;align-items:center;gap:10px}
.me-btn-wa{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 18px;border-radius:999px;background:var(--me-black);color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap}
.me-btn-wa:hover{background:var(--me-charcoal)}
.me-mobile-nav{display:none;position:relative}
.me-mobile-toggle{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;border:1px solid var(--me-border);background:#FFFFFF;color:var(--me-black);cursor:pointer}
.me-mobile-toggle::-webkit-details-marker{display:none}
.me-mobile-drawer{position:absolute;right:0;top:52px;width:236px;background:#FFFFFF;border:1px solid var(--me-border);border-radius:10px;padding:14px;box-shadow:0 16px 36px rgba(20,20,20,.14);z-index:60}
.me-mobile-list{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:4px}
.me-mobile-list a{display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:6px;text-decoration:none;font-weight:500;color:var(--me-black)}
.me-mobile-list a:hover{background:var(--me-beige)}
.me-mobile-wa{width:100%;justify-content:center}

.me-hero{position:relative;overflow:hidden;background:var(--me-beige);min-height:490px;display:flex;align-items:center}
.me-hero-media{position:absolute;inset:0 0 0 30%;z-index:1}
.me-hero-img{width:100%;height:100%;object-fit:cover;object-position:center top}
.me-hero-scrim{position:absolute;inset:0;z-index:2;background:linear-gradient(90deg,var(--me-beige) 0%,var(--me-beige) 30%,rgba(243,238,230,.8) 46%,rgba(243,238,230,.08) 70%,transparent 100%)}
.me-hero-inner{position:relative;z-index:3;padding:64px 0}
.me-hero-copy{max-width:460px}
.me-eyebrow{margin:0 0 12px;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--me-muted)}
.me-hero-copy h1{margin:0 0 14px;font-family:var(--me-display);font-size:clamp(2.35rem,4.2vw,3.4rem);line-height:1.06;font-weight:600;color:var(--me-black)}
.me-hero-desc{margin:0 0 26px;color:var(--me-muted);font-size:15px;line-height:1.65}
.me-btn-black{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 26px;border-radius:4px;background:var(--me-black);color:#FFFFFF;font-size:13.5px;font-weight:600;text-decoration:none;white-space:nowrap;letter-spacing:.02em}
.me-btn-black:hover{background:var(--me-charcoal)}

.me-section{padding:52px 0}
.me-heading-center{display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:28px;text-align:center}
.me-heading-center h2{margin:0;font-family:var(--me-display);font-size:clamp(1.65rem,2.6vw,2.1rem);font-weight:600;color:var(--me-black)}
.me-rule{display:inline-block;width:38px;height:1px;background:var(--me-beige-deep)}

.me-cat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}
.me-cat-card{background:var(--me-beige);border:1px solid var(--me-border);border-radius:8px;padding:24px 14px;text-align:center}
.me-cat-icon{width:46px;height:46px;margin:0 auto 10px;display:inline-flex;align-items:center;justify-content:center;color:var(--me-black)}
.me-cat-card h3{margin:0;font-size:13.5px;font-weight:600;color:var(--me-ink)}

.me-product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.me-product-card{background:var(--me-white);border:1px solid var(--me-border);border-radius:8px;overflow:hidden;display:flex;flex-direction:column}
.me-product-media{aspect-ratio:1/1;background:#FAF8F5;overflow:hidden}
.me-product-img{width:100%;height:100%;object-fit:cover}
.me-product-body{padding:16px;text-align:center;display:flex;flex-direction:column;gap:4px;flex:1}
.me-product-body h3{margin:0;font-family:var(--me-display);font-size:15.5px;font-weight:600;color:var(--me-black)}
.me-product-sub{margin:0;font-size:12.5px;color:var(--me-muted)}
.me-product-price{margin:auto 0 0;padding-top:8px;font-size:14.5px;font-weight:700;color:var(--me-black);letter-spacing:.02em}

.me-about{background:#FAF8F5}
.me-about-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:40px;align-items:center}
.me-about-media{border-radius:8px;overflow:hidden}
.me-about-img{width:100%;aspect-ratio:4/3;object-fit:cover}
.me-about-copy h2{margin:0 0 12px;font-family:var(--me-display);font-size:clamp(1.65rem,2.6vw,2.1rem);color:var(--me-black)}
.me-about-copy p{margin:0 0 24px;color:var(--me-muted);font-size:15px;line-height:1.7}

.me-promo-card{background:var(--me-charcoal);color:#FFFFFF;border-radius:10px;overflow:hidden;display:grid;grid-template-columns:1.1fr .9fr;gap:0;align-items:center}
.me-promo-copy{padding:40px 44px}
.me-promo-kicker{display:inline-flex;align-items:center;gap:7px;margin:0 0 10px;font-size:11.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--me-beige-deep)}
.me-promo-copy h2{margin:0 0 10px;font-family:var(--me-display);font-size:clamp(1.6rem,2.5vw,2.15rem);color:#FFFFFF}
.me-promo-copy p{margin:0 0 22px;color:rgba(243,238,230,.8);font-size:14.5px}
.me-btn-beige{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 24px;border-radius:4px;background:var(--me-beige-deep);color:var(--me-black);font-size:13.5px;font-weight:600;text-decoration:none}
.me-btn-beige:hover{background:#E2D5C2}
.me-promo-media{height:100%}
.me-promo-img{width:100%;height:100%;min-height:240px;object-fit:cover}

.me-quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;max-width:760px;margin:0 auto}
.me-quote-card{background:var(--me-beige);border:1px solid var(--me-border);border-radius:8px;padding:24px;display:flex;align-items:center;gap:18px}
.me-avatar{width:68px;height:68px;border-radius:999px;object-fit:cover;flex-shrink:0;border:2px solid var(--me-white)}
.me-quote-text{margin:0 0 8px;font-style:italic;color:var(--me-ink);font-size:14.5px}
.me-quote-author{margin:0;font-weight:700;font-size:13px;color:var(--me-black)}

.me-contact-panel{display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:26px;background:var(--me-white);border:1px solid var(--me-border);border-radius:8px;padding:28px;align-items:center}
.me-contact-col h3{margin:0 0 10px;font-family:var(--me-display);font-size:18px;color:var(--me-black)}
.me-contact-links{display:flex;flex-direction:column;gap:8px}
.me-contact-item{display:inline-flex;align-items:flex-start;gap:8px;margin:0;text-decoration:none;color:var(--me-ink);font-size:13.5px}
.me-contact-item svg{color:var(--me-muted);margin-top:2px;flex-shrink:0}
.me-contact-meta{margin:8px 0 0;color:var(--me-muted);font-size:13px}
.me-map-card{position:relative;display:block;border-radius:6px;overflow:hidden;border:1px solid var(--me-border);text-decoration:none;min-height:140px}
.me-map-svg{width:100%;height:140px;display:block}
.me-map-pin{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;background:#FFFFFF;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;color:var(--me-black);box-shadow:0 6px 16px rgba(0,0,0,.12)}
.me-map-dot{width:8px;height:8px;border-radius:999px;background:#DC2626}

.me-footer{background:var(--me-black);color:#F3EEE6;margin-top:16px}
.me-footer-inner{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:32px 0;flex-wrap:wrap}
.me-footer-nav{display:flex;align-items:center;gap:24px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
.me-footer-nav a{color:rgba(243,238,230,.85);text-decoration:none;font-size:13.5px}
.me-footer-nav a:hover{color:var(--me-beige-deep)}
.me-footer-socials{display:flex;align-items:center;gap:10px}
.me-footer-socials a{width:32px;height:32px;border-radius:999px;border:1px solid rgba(255,255,255,.24);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center}
.me-footer-bottom{border-top:1px solid rgba(255,255,255,.12);padding:14px 0;text-align:center;font-size:12px;color:rgba(243,238,230,.65)}
.me-footer-bottom p{margin:0}

.me-img-fallback{width:100%;height:100%;min-height:120px;display:flex;align-items:center;justify-content:center;padding:12px;background:var(--me-beige);color:var(--me-muted);font-size:12px;border:1px dashed var(--me-beige-deep);text-align:center}

@media(max-width:1023px){
.me-nav-list{gap:16px}
.me-cat-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.me-product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.me-about-grid,.me-promo-card,.me-contact-panel{grid-template-columns:1fr}
.me-hero-media{inset:0 0 0 20%}
}
@media(max-width:767px){
.me-container{padding:0 16px}
.me-nav-desktop,.me-header-actions>.me-btn-wa{display:none}
.me-mobile-nav{display:block}
.me-hero{display:flex;flex-direction:column;min-height:auto}
.me-hero-media{position:relative;inset:auto;width:100%;aspect-ratio:4/3;order:2}
.me-hero-scrim{display:none}
.me-hero-inner{order:1;padding:34px 0 24px}
.me-section{padding:38px 0}
.me-cat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.me-product-grid{grid-template-columns:1fr}
.me-promo-copy{padding:28px 22px}
.me-quote-card{flex-direction:column;text-align:center}
.me-footer-inner{flex-direction:column;text-align:center}
}
`;
}
