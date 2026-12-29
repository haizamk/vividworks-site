/**
 * Dedicated renderer for GOSME Wave 1 Template #06 — Daily Essentials (`daily-essentials`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Calm Household Essentials Catalogue):
 *   - Warm Beige:   #F4EFE6
 *   - Muted Teal:   #2D6A6A
 *   - Graphite:     #262B2E
 *   - Surface:      #FFFFFF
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
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

const ICON_LEAF = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`;
const ICON_BOX = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`;
const ICON_CHAT = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
const ICON_ARROW = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;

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
  return `<div class="de-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const products = sections.find((s) => s.type === "products");
  const services = sections.find((s) => s.type === "services");
  const about = sections.find((s) => s.type === "about");
  const contact = sections.find((s) => s.type === "contact");

  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  if (spec.pages.length > 1) {
    items.push({ label: "Utama", href: page.slug === "home" ? "#hero" : "index.html", current: page.slug === "home" });
    if (hasAboutPage) items.push({ label: "Tentang", href: page.slug === "about" ? "#about" : "about.html", current: page.slug === "about" });
    if (hasContactPage) items.push({ label: "Hubungi", href: page.slug === "contact" ? "#contact" : "contact.html", current: page.slug === "contact" });
    return items;
  }

  if (hero) items.push({ label: "Utama", href: "#hero", current: true });
  if (products) items.push({ label: "Katalog", href: "#katalog" });
  if (about) items.push({ label: "Tentang", href: "#about" });
  if (services) items.push({ label: "Kepercayaan", href: "#kepercayaan" });
  if (contact) items.push({ label: "Hubungi", href: "#contact" });
  return items;
}

function renderHeader(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext): string {
  const brand = businessDisplayName(ctx.project);
  const nav = buildNavItems(page, spec);
  const navHtml = nav
    .map(
      (item) =>
        `<a href="${escapeLinkHref(item.href)}"${item.current ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a>`,
    )
    .join("");
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const ctaHref = wa.status === "ok" ? wa.href : phone.status === "ok" ? phone.href : "#contact";
  const ctaTarget = wa.status === "ok" ? ' target="_blank" rel="noopener noreferrer"' : "";
  const ctaLabel = wa.status === "ok" ? "Pesan via WhatsApp" : phone.status === "ok" ? "Hubungi Kami" : "Hubungi";

  return `<header class="de-header" data-section="header">
  <div class="de-container de-header-inner">
    <a class="de-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">
      <span class="de-brand-icon">${ICON_LEAF}</span>
      <span class="de-brand-name">${escapeHtml(brand)}</span>
    </a>
    <nav class="de-nav-desktop" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="de-header-actions">
      <a class="de-btn de-btn-outline de-btn-sm" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a>
      <details class="de-mobile-menu">
        <summary aria-label="Buka menu">${ICON_MENU}</summary>
        <div class="de-mobile-drawer">${navHtml}<a class="de-btn de-btn-teal" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a></div>
      </details>
    </div>
  </div>
</header>`;
}

function renderHero(sec: SiteSpecSection, ctx: RenderContext): string {
  const imgSrc = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const ctaLabel = sec.cta?.label ?? "Terokai Katalog";
  const ctaHref = sec.cta?.href ?? "#katalog";

  return `<section id="hero" class="de-hero" data-section="hero">
  <div class="de-container de-hero-grid">
    <div class="de-hero-copy">
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <div class="de-hero-ctas">
        <a class="de-btn de-btn-teal" href="${escapeLinkHref(ctaHref)}">${escapeHtml(ctaLabel)}</a>
        <a class="de-hero-link" href="#katalog">Lihat Katalog</a>
      </div>
    </div>
    <div class="de-hero-media">
      ${renderImgOrFallback(imgSrc, sec.heading, "de-hero-img")}
    </div>
  </div>
</section>`;
}

function renderProducts(sec: SiteSpecSection, ctx: RenderContext): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const actionHref = wa.status === "ok" ? wa.href : "#contact";
  const actionTarget = wa.status === "ok" ? ' target="_blank" rel="noopener noreferrer"' : "";
  const cards = items
    .map((item) => {
      const { title, price } = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="de-item-card">
  <div class="de-item-media">${renderImgOrFallback(src, title, "de-item-img")}</div>
  <div class="de-item-body">
    <h3>${escapeHtml(title)}</h3>
    <div class="de-item-foot">
      ${price ? `<span class="de-price">${escapeHtml(price)}</span>` : `<span></span>`}
      <a class="de-item-link" href="${escapeLinkHref(actionHref)}"${actionTarget}><span>Pesan</span>${ICON_ARROW}</a>
    </div>
  </div>
</article>`;
    })
    .join("\n");

  return `<section id="katalog" class="de-section de-catalog-section" data-section="products">
  <div class="de-container">
    <div class="de-section-head">
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="de-catalog-grid">${cards}</div>
  </div>
</section>`;
}

function renderServices(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const icons = [ICON_LEAF, ICON_BOX, ICON_CHAT];
  const cards = items
    .map(
      (item, idx) => `<div class="de-pillar">
  <span class="de-pillar-icon">${icons[idx % icons.length]}</span>
  <h3>${escapeHtml(item.heading)}</h3>
  ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
</div>`,
    )
    .join("");

  return `<section id="kepercayaan" class="de-pillars-section" data-section="services">
  <div class="de-container">
    <div class="de-pillars-grid">${cards}</div>
  </div>
</section>`;
}

function renderAbout(sec: SiteSpecSection, ctx: RenderContext): string {
  const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  return `<section id="about" class="de-section" data-section="about">
  <div class="de-container de-about-grid">
    <div>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    ${src ? `<div class="de-about-media">${renderImgOrFallback(src, sec.heading, "de-about-img")}</div>` : ""}
  </div>
</section>`;
}

function renderGallery(sec: SiteSpecSection, ctx: RenderContext): string {
  const items = sec.items ?? [];
  const tiles = items
    .map((item) => {
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return src ? `<figure class="de-gal-tile">${renderImgOrFallback(src, item.heading, "de-item-img")}</figure>` : "";
    })
    .filter(Boolean)
    .join("");
  if (!tiles) return "";
  return `<section id="gallery" class="de-section" data-section="gallery"><div class="de-container"><h2>${escapeHtml(sec.heading)}</h2><div class="de-catalog-grid">${tiles}</div></div></section>`;
}

function renderTestimonials(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<article class="de-quote-card">${item.description ? `<p>"${escapeHtml(item.description)}"</p>` : ""}<strong>${escapeHtml(item.heading)}</strong></article>`,
    )
    .join("");
  return `<section id="testimonials" class="de-section" data-section="testimonials"><div class="de-container"><h2>${escapeHtml(sec.heading)}</h2><div class="de-pillars-grid">${cards}</div></div></section>`;
}

function renderContactAndFooter(sec: SiteSpecSection | undefined, ctx: RenderContext): string {
  const brand = businessDisplayName(ctx.project);
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const ctaHref = wa.status === "ok" ? wa.href : phone.status === "ok" ? phone.href : "";
  const ctaLabel = wa.status === "ok" ? "Pesan via WhatsApp" : phone.status === "ok" ? "Hubungi Kami" : "";

  const contactAttr = sec ? ` id="contact" data-section="contact"` : ` data-section="footer"`;

  return `<footer class="de-footer"${contactAttr}>
  <div class="de-container">
    <div class="de-footer-row">
      <div>
        <div class="de-footer-brand">${escapeHtml(brand)}</div>
        ${ctx.project.tagline ? `<p class="de-footer-text">${escapeHtml(ctx.project.tagline)}</p>` : ""}
        ${address ? `<p class="de-footer-text">${escapeHtml(address)}</p>` : ""}
        ${hours ? `<p class="de-footer-text">${escapeHtml(hours)}</p>` : ""}
        ${phone.status === "ok" ? `<p class="de-footer-text"><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}
      </div>
      <div class="de-footer-right">
        ${ctaHref ? `<a class="de-btn de-btn-teal" href="${escapeLinkHref(ctaHref)}"${/^https?:\/\//i.test(ctaHref) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(ctaLabel)}</a>` : ""}
      </div>
    </div>
    <div class="de-footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</p>
    </div>
  </div>
</footer>`;
}

export function renderDailyEssentialsPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssHref: string,
): string {
  const brand = businessDisplayName(ctx.project);
  const fontUrl = template.fontPairing?.googleFontsUrl ?? DEFAULT_FONT_IMPORT;
  const contactSec = page.sections.find((s) => s.type === "contact");

  const bodyParts = page.sections
    .filter((s) => s.type !== "contact")
    .map((sec) => {
      switch (sec.type) {
        case "hero":
          return renderHero(sec, ctx);
        case "products":
          return renderProducts(sec, ctx);
        case "services":
          return renderServices(sec);
        case "about":
          return renderAbout(sec, ctx);
        case "gallery":
          return renderGallery(sec, ctx);
        case "testimonials":
          return renderTestimonials(sec);
        default:
          return "";
      }
    })
    .join("\n");

  return `<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${escapeHtml(fontUrl)}" />
  <link rel="stylesheet" href="${escapeHtml(cssHref)}" />
</head>
<body class="tpl-daily-essentials">
${renderHeader(spec, page, ctx)}
<main>
${bodyParts}
</main>
${renderContactAndFooter(contactSec, ctx)}
</body>
</html>
`;
}

export function buildDailyEssentialsCss(template: TemplateConfig, primaryColor: string): string {
  const teal = primaryColor && /^#[0-9a-f]{6}$/i.test(primaryColor) ? primaryColor : "#2D6A6A";
  const beige = "#F4EFE6";
  const graphite = "#262B2E";
  const muted = "#5F6366";
  const border = "#E3DCD0";
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `:root{--de-teal:${teal};--de-beige:${beige};--de-graphite:${graphite};--de-muted:${muted};--de-border:${border};--de-display:${displayFont};--de-body:${bodyFont}}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body.tpl-daily-essentials{margin:0;background:#FFFFFF;color:var(--de-graphite);font-family:var(--de-body);line-height:1.6;-webkit-font-smoothing:antialiased}
.de-container{width:min(1120px,100% - 2rem);margin:0 auto}
.de-header{background:var(--de-beige);border-bottom:1px solid var(--de-border);position:sticky;top:0;z-index:30}
.de-header-inner{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:66px}
.de-brand{display:inline-flex;align-items:center;gap:.45rem;text-decoration:none;color:var(--de-graphite);font-family:var(--de-display);font-size:1.15rem;font-weight:600}
.de-brand-icon{color:var(--de-teal);display:inline-flex}
.de-nav-desktop{display:flex;align-items:center;gap:1.65rem}
.de-nav-desktop a{color:var(--de-graphite);text-decoration:none;font-size:.88rem;font-weight:500}
.de-nav-desktop a:hover,.de-nav-desktop a[aria-current="page"]{color:var(--de-teal)}
.de-header-actions{display:flex;align-items:center;gap:.65rem}
.de-btn{display:inline-flex;align-items:center;justify-content:center;border-radius:8px;font-weight:600;text-decoration:none;padding:.72rem 1.35rem;font-size:.88rem;transition:filter .15s,background .15s}
.de-btn-sm{padding:.48rem 1rem;font-size:.8rem}
.de-btn-teal{background:var(--de-teal);color:#fff}
.de-btn-outline{background:transparent;color:var(--de-teal);border:1px solid var(--de-teal)}
.de-btn:hover{filter:brightness(1.06)}
.de-mobile-menu{display:none;position:relative}
.de-mobile-menu summary{list-style:none;cursor:pointer;color:var(--de-graphite);padding:.3rem;display:inline-flex}
.de-mobile-menu summary::-webkit-details-marker{display:none}
.de-mobile-drawer{position:absolute;right:0;top:120%;background:#fff;border:1px solid var(--de-border);border-radius:10px;padding:1rem;min-width:205px;display:flex;flex-direction:column;gap:.75rem;box-shadow:0 10px 26px rgba(38,43,46,.12)}
.de-mobile-drawer a{color:var(--de-graphite);text-decoration:none;font-size:.9rem}
.de-hero{background:var(--de-beige);padding:3.5rem 0}
.de-hero-grid{display:grid;grid-template-columns:1fr 1.05fr;gap:3rem;align-items:center}
.de-hero-copy h1{margin:0 0 .9rem;font-family:var(--de-display);font-size:clamp(2.1rem,4.3vw,3.1rem);line-height:1.12;font-weight:600;color:var(--de-graphite)}
.de-hero-copy p{margin:0 0 1.65rem;color:var(--de-muted);font-size:.98rem;max-width:44ch}
.de-hero-ctas{display:flex;flex-wrap:wrap;align-items:center;gap:1.15rem}
.de-hero-link{color:var(--de-graphite);font-size:.88rem;font-weight:600;text-decoration:underline;text-underline-offset:5px;text-decoration-color:var(--de-teal)}
.de-hero-media{border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(38,43,46,.08);aspect-ratio:4/3}
.de-hero-img{width:100%;height:100%;object-fit:cover;display:block}
.de-section{padding:4.25rem 0}
.de-section-head{text-align:center;max-width:560px;margin:0 auto 2.5rem}
.de-section-head h2{margin:0 0 .35rem;font-family:var(--de-display);font-size:clamp(1.65rem,2.9vw,2.15rem);font-weight:600}
.de-section-head p{margin:0;color:var(--de-muted);font-size:.94rem}
.de-catalog-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.5rem}
.de-item-card{background:#fff;border:1px solid var(--de-border);border-radius:14px;padding:.75rem;transition:box-shadow .18s}
.de-item-card:hover{box-shadow:0 8px 24px rgba(38,43,46,.06)}
.de-item-media{aspect-ratio:4/3;border-radius:10px;overflow:hidden;background:var(--de-beige);margin-bottom:.85rem}
.de-item-img{width:100%;height:100%;object-fit:cover;display:block}
.de-item-body{padding:0 .25rem .25rem}
.de-item-body h3{margin:0 0 .5rem;font-size:.96rem;font-weight:600;color:var(--de-graphite)}
.de-item-foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.de-price{font-size:.88rem;color:var(--de-muted);font-weight:600}
.de-item-link{display:inline-flex;align-items:center;gap:.3rem;font-size:.84rem;font-weight:600;color:var(--de-teal);text-decoration:none}
.de-pillars-section{background:var(--de-beige);border-top:1px solid var(--de-border);padding:2.75rem 0}
.de-pillars-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.75rem;text-align:center}
.de-pillar-icon{color:var(--de-teal);display:inline-flex;margin-bottom:.45rem}
.de-pillar h3{margin:0 0 .25rem;font-size:.95rem;font-weight:700}
.de-pillar p{margin:0;font-size:.84rem;color:var(--de-muted)}
.de-about-grid{display:grid;grid-template-columns:1fr 1fr;gap:2rem;align-items:center}
.de-about-media{border-radius:14px;overflow:hidden;aspect-ratio:4/3}
.de-about-img{width:100%;height:100%;object-fit:cover;display:block}
.de-gal-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}
.de-quote-card{background:#fff;border:1px solid var(--de-border);border-radius:12px;padding:1.25rem}
.de-footer{background:var(--de-graphite);color:rgba(255,255,255,.88);padding:3rem 0 1.65rem}
.de-footer-row{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:2rem;padding-bottom:1.85rem;border-bottom:1px solid rgba(255,255,255,.12)}
.de-footer-brand{font-family:var(--de-display);font-size:1.35rem;font-weight:600;color:#fff;margin-bottom:.5rem}
.de-footer-text{margin:0 0 .35rem;font-size:.85rem;color:rgba(255,255,255,.78)}
.de-footer-text a{color:#fff;text-decoration:none}
.de-footer-bottom{padding-top:1.15rem;text-align:center;font-size:.76rem;color:rgba(255,255,255,.58)}
.de-footer-bottom p{margin:0}
.de-img-fallback{display:flex;align-items:center;justify-content:center;background:var(--de-beige);color:var(--de-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:900px){.de-catalog-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.de-hero-grid,.de-about-grid{grid-template-columns:1fr}}
@media(max-width:720px){.de-nav-desktop,.de-header-actions > .de-btn{display:none}.de-mobile-menu{display:inline-block}.de-catalog-grid,.de-pillars-grid{grid-template-columns:1fr}.de-hero{padding:2.25rem 0}.de-section{padding:2.75rem 0}.de-footer-row{flex-direction:column}}
`;
}
