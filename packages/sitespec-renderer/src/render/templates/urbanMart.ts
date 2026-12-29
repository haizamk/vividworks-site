/**
 * Dedicated renderer for GOSME Wave 1 Template #05 — Urban Mart (`urban-mart`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Modern Convenience Retail):
 *   - Cobalt Blue:  #1D4ED8
 *   - Crisp White:  #FFFFFF
 *   - Fresh Lime:   #84CC16
 *   - Display Font: Plus Jakarta Sans
 *   - Body Font:    Plus Jakarta Sans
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
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const ICON_BOLT = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
const ICON_BASKET = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 11 4-7"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8c.9 0 1.8-.7 2-1.6l1.7-7.4"/></svg>`;
const ICON_TAG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>`;
const ICON_CART = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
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

function parseDealMeta(item: SiteSpecItem): { title: string; tag: string | null; price: string | null } {
  const rawHeading = item.heading.trim();
  const rawDesc = (item.description ?? "").trim();
  const pipeMatch = rawHeading.match(/^(.+?)\s*\|\s*(RM\s*[\d,]+(?:\.\d{2})?)$/i);
  if (pipeMatch) {
    return { title: pipeMatch[1]!.trim(), price: pipeMatch[2]!.replace(/\s+/g, "").toUpperCase(), tag: rawDesc || null };
  }
  const descPipe = rawDesc.match(/^(RM\s*[\d,]+(?:\.\d{2})?)\s*\|\s*(.+)$/i);
  if (descPipe) {
    return { title: rawHeading, price: descPipe[1]!.replace(/\s+/g, "").toUpperCase(), tag: descPipe[2]!.trim() };
  }
  return { title: rawHeading, price: null, tag: rawDesc || null };
}

function renderImgOrFallback(src: string | undefined, alt: string, className: string): string {
  if (src) {
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />`;
  }
  return `<div class="um-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function renderTopbar(ctx: RenderContext): string {
  const text = ctx.project.tagline?.trim() ?? "";
  if (!text) return "";
  return `<div class="um-topbar" data-section="topbar"><div class="um-container um-topbar-inner">${escapeHtml(text)}</div></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const products = sections.find((s) => s.type === "products");
  const gallery = sections.find((s) => s.type === "gallery");
  const services = sections.find((s) => s.type === "services");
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
  if (products) items.push({ label: "Promosi", href: "#promosi" });
  if (gallery) items.push({ label: "Tawaran", href: "#tawaran" });
  if (services) items.push({ label: "Servis", href: "#servis" });
  if (contact) items.push({ label: "Cawangan", href: "#contact" });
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
  const ctaLabel = wa.status === "ok" ? "Pesan Sekarang" : phone.status === "ok" ? "Hubungi" : "Lokasi";

  return `<header class="um-header" data-section="header">
  <div class="um-container um-header-inner">
    <a class="um-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">
      <span class="um-brand-name">${escapeHtml(brand.toUpperCase())}</span>
      <span class="um-brand-dot" aria-hidden="true"></span>
    </a>
    <nav class="um-nav-desktop" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="um-header-actions">
      <a class="um-btn um-btn-cobalt um-btn-sm" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${ICON_CART}<span>${escapeHtml(ctaLabel)}</span></a>
      <details class="um-mobile-menu">
        <summary aria-label="Buka menu">${ICON_MENU}</summary>
        <div class="um-mobile-drawer">${navHtml}<a class="um-btn um-btn-cobalt" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a></div>
      </details>
    </div>
  </div>
</header>`;
}

function renderHero(sec: SiteSpecSection, ctx: RenderContext): string {
  const imgSrc = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const ctaLabel = sec.cta?.label ?? "Lihat Promosi";
  const ctaHref = sec.cta?.href ?? "#promosi";

  return `<section id="hero" class="um-hero" data-section="hero">
  <div class="um-container um-hero-grid">
    <div class="um-hero-copy">
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="um-btn um-btn-lime" href="${escapeLinkHref(ctaHref)}">${escapeHtml(ctaLabel)}</a>
    </div>
    <div class="um-hero-media">
      ${renderImgOrFallback(imgSrc, sec.heading, "um-hero-img")}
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
      const { title, tag, price } = parseDealMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="um-deal-card">
  <div class="um-deal-media">
    ${tag ? `<span class="um-lime-badge">${escapeHtml(tag)}</span>` : ""}
    ${renderImgOrFallback(src, title, "um-deal-img")}
  </div>
  <div class="um-deal-body">
    <h3>${escapeHtml(title)}</h3>
    <div class="um-deal-foot">
      ${price ? `<span class="um-price">${escapeHtml(price)}</span>` : `<span></span>`}
      <a class="um-btn um-btn-cobalt um-btn-xs" href="${escapeLinkHref(actionHref)}"${actionTarget}>Beli</a>
    </div>
  </div>
</article>`;
    })
    .join("\n");

  return `<section id="promosi" class="um-section um-deals-section" data-section="products">
  <div class="um-container">
    <div class="um-section-head">
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="um-deals-grid">${cards}</div>
  </div>
</section>`;
}

function renderGalleryBanner(sec: SiteSpecSection, ctx: RenderContext): string {
  const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  return `<section id="tawaran" class="um-banner-section" data-section="gallery">
  <div class="um-container um-banner-inner">
    <div class="um-banner-copy">
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="um-banner-action">
      ${sec.cta ? `<a class="um-btn um-btn-lime" href="${escapeLinkHref(sec.cta.href)}">${escapeHtml(sec.cta.label)}</a>` : ""}
    </div>
    ${src ? `<div class="um-banner-thumb">${renderImgOrFallback(src, sec.heading, "um-banner-img")}</div>` : ""}
  </div>
</section>`;
}

function renderServices(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const icons = [ICON_BOLT, ICON_BASKET, ICON_TAG];
  const cards = items
    .map(
      (item, idx) => `<div class="um-service-col">
  <span class="um-service-icon">${icons[idx % icons.length]}</span>
  <h3>${escapeHtml(item.heading)}</h3>
  ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
</div>`,
    )
    .join("");

  return `<section id="servis" class="um-section um-services-section" data-section="services">
  <div class="um-container">
    <div class="um-services-grid">${cards}</div>
  </div>
</section>`;
}

function renderAbout(sec: SiteSpecSection, ctx: RenderContext): string {
  const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  return `<section id="about" class="um-section um-about-section" data-section="about">
  <div class="um-container um-about-grid">
    <div>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    ${src ? `<div class="um-about-media">${renderImgOrFallback(src, sec.heading, "um-about-img")}</div>` : ""}
  </div>
</section>`;
}

function renderTestimonials(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<article class="um-quote-card">${item.description ? `<p>"${escapeHtml(item.description)}"</p>` : ""}<strong>${escapeHtml(item.heading)}</strong></article>`,
    )
    .join("");
  return `<section id="testimonials" class="um-section" data-section="testimonials"><div class="um-container"><h2>${escapeHtml(sec.heading)}</h2><div class="um-quote-grid">${cards}</div></div></section>`;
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

  return `<footer class="um-footer"${contactAttr}>
  <div class="um-container">
    <div class="um-footer-grid">
      <div>
        <div class="um-brand-name um-footer-logo">${escapeHtml(brand.toUpperCase())}</div>
        ${address ? `<p class="um-footer-text">${escapeHtml(address)}</p>` : ""}
      </div>
      <div>
        ${hours ? `<div class="um-footer-label">Waktu Operasi</div><p class="um-footer-text">${escapeHtml(hours)}</p>` : ""}
        ${phone.status === "ok" ? `<div class="um-footer-label">Hubungi Kami</div><p class="um-footer-text"><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}
      </div>
      <div class="um-footer-cta">
        ${ctaHref ? `<a class="um-btn um-btn-lime" href="${escapeLinkHref(ctaHref)}"${/^https?:\/\//i.test(ctaHref) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(ctaLabel)}</a>` : ""}
      </div>
    </div>
    <div class="um-footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</p>
    </div>
  </div>
</footer>`;
}

export function renderUrbanMartPageHtml(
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
        case "gallery":
          return renderGalleryBanner(sec, ctx);
        case "services":
          return renderServices(sec);
        case "about":
          return renderAbout(sec, ctx);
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
<body class="tpl-urban-mart">
${renderTopbar(ctx)}
${renderHeader(spec, page, ctx)}
<main>
${bodyParts}
</main>
${renderContactAndFooter(contactSec, ctx)}
</body>
</html>
`;
}

export function buildUrbanMartCss(template: TemplateConfig, primaryColor: string): string {
  const cobalt = primaryColor && /^#[0-9a-f]{6}$/i.test(primaryColor) ? primaryColor : "#1D4ED8";
  const lime = "#84CC16";
  const ink = "#0F172A";
  const muted = "#475569";
  const border = "#E2E8F0";
  const tint = "#EFF6FF";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `:root{--um-cobalt:${cobalt};--um-lime:${lime};--um-ink:${ink};--um-muted:${muted};--um-border:${border};--um-tint:${tint};--um-body:${bodyFont}}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body.tpl-urban-mart{margin:0;background:#fff;color:var(--um-ink);font-family:var(--um-body);line-height:1.55;-webkit-font-smoothing:antialiased}
.um-container{width:min(1140px,100% - 2rem);margin:0 auto}
.um-topbar{background:var(--um-cobalt);color:#fff;font-size:.78rem;font-weight:600;text-align:center;padding:.45rem 0}
.um-header{background:#fff;border-bottom:1px solid var(--um-border);position:sticky;top:0;z-index:30}
.um-header-inner{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:66px}
.um-brand{display:inline-flex;align-items:center;gap:.3rem;text-decoration:none;color:var(--um-cobalt);font-weight:800;font-size:1.15rem;letter-spacing:-.02em}
.um-brand-dot{width:8px;height:8px;border-radius:999px;background:var(--um-lime);display:inline-block}
.um-nav-desktop{display:flex;align-items:center;gap:1.5rem}
.um-nav-desktop a{color:var(--um-ink);text-decoration:none;font-size:.9rem;font-weight:600}
.um-nav-desktop a:hover,.um-nav-desktop a[aria-current="page"]{color:var(--um-cobalt)}
.um-header-actions{display:flex;align-items:center;gap:.65rem}
.um-btn{display:inline-flex;align-items:center;justify-content:center;gap:.45rem;border-radius:10px;font-weight:700;text-decoration:none;padding:.72rem 1.35rem;font-size:.9rem;transition:filter .15s,transform .15s}
.um-btn-sm{padding:.5rem 1.05rem;font-size:.82rem}
.um-btn-xs{padding:.34rem .82rem;font-size:.78rem}
.um-btn-cobalt{background:var(--um-cobalt);color:#fff}
.um-btn-lime{background:var(--um-lime);color:#111827}
.um-btn:hover{filter:brightness(1.04);transform:translateY(-1px)}
.um-mobile-menu{display:none;position:relative}
.um-mobile-menu summary{list-style:none;cursor:pointer;color:var(--um-ink);padding:.3rem;display:inline-flex}
.um-mobile-menu summary::-webkit-details-marker{display:none}
.um-mobile-drawer{position:absolute;right:0;top:120%;background:#fff;border:1px solid var(--um-border);border-radius:12px;padding:1rem;min-width:205px;display:flex;flex-direction:column;gap:.75rem;box-shadow:0 12px 30px rgba(15,23,42,.15)}
.um-mobile-drawer a{color:var(--um-ink);text-decoration:none;font-size:.9rem;font-weight:600}
.um-hero{background:linear-gradient(135deg,#FFFFFF 0%,var(--um-tint) 100%);padding:3.25rem 0}
.um-hero-grid{display:grid;grid-template-columns:.95fr 1.05fr;gap:2.5rem;align-items:center}
.um-hero-copy h1{margin:0 0 .85rem;font-size:clamp(2.1rem,4.5vw,3.15rem);font-weight:800;line-height:1.08;letter-spacing:-.025em;color:var(--um-ink)}
.um-hero-copy p{margin:0 0 1.5rem;color:var(--um-muted);font-size:1rem;max-width:44ch}
.um-hero-media{border-radius:18px;overflow:hidden;box-shadow:0 14px 36px rgba(29,78,216,.12);aspect-ratio:16/10;background:#fff}
.um-hero-img{width:100%;height:100%;object-fit:cover;display:block}
.um-section{padding:3.75rem 0}
.um-section-head{margin-bottom:2rem}
.um-section-head h2{margin:0 0 .3rem;font-size:clamp(1.6rem,2.8vw,2rem);font-weight:800;letter-spacing:-.02em}
.um-section-head p{margin:0;color:var(--um-muted);font-size:.94rem}
.um-deals-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1.15rem}
.um-deal-card{background:#fff;border:1px solid var(--um-border);border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.04)}
.um-deal-media{position:relative;aspect-ratio:4/3;background:#F8FAFC;overflow:hidden}
.um-lime-badge{position:absolute;top:.6rem;left:.6rem;background:var(--um-lime);color:#111827;font-size:.7rem;font-weight:800;padding:.2rem .55rem;border-radius:6px;z-index:2}
.um-deal-img{width:100%;height:100%;object-fit:cover;display:block}
.um-deal-body{padding:.95rem 1rem 1.05rem}
.um-deal-body h3{margin:0 0 .65rem;font-size:.96rem;font-weight:700;color:var(--um-ink)}
.um-deal-foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.um-price{font-weight:800;font-size:.95rem;color:var(--um-cobalt)}
.um-banner-section{background:var(--um-cobalt);color:#fff;padding:2.25rem 0}
.um-banner-inner{display:grid;grid-template-columns:1.35fr auto 180px;gap:1.5rem;align-items:center}
.um-banner-copy h2{margin:0 0 .35rem;font-size:clamp(1.35rem,2.4vw,1.75rem);font-weight:800;color:#fff}
.um-banner-copy p{margin:0;color:rgba(255,255,255,.88);font-size:.92rem}
.um-banner-thumb{border-radius:12px;overflow:hidden;aspect-ratio:16/10;border:2px solid rgba(255,255,255,.25)}
.um-banner-img{width:100%;height:100%;object-fit:cover;display:block}
.um-services-section{background:#F8FAFC;border-bottom:1px solid var(--um-border)}
.um-services-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.75rem;text-align:center}
.um-service-icon{width:46px;height:46px;border-radius:12px;background:var(--um-tint);color:var(--um-cobalt);display:inline-flex;align-items:center;justify-content:center;margin-bottom:.65rem}
.um-service-col h3{margin:0 0 .3rem;font-size:1rem;font-weight:700}
.um-service-col p{margin:0;font-size:.86rem;color:var(--um-muted)}
.um-about-grid{display:grid;grid-template-columns:1fr 1fr;gap:2rem;align-items:center}
.um-about-media{border-radius:14px;overflow:hidden;aspect-ratio:4/3}
.um-about-img{width:100%;height:100%;object-fit:cover;display:block}
.um-quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1rem}
.um-quote-card{border:1px solid var(--um-border);border-radius:12px;padding:1.25rem}
.um-footer{background:var(--um-cobalt);color:rgba(255,255,255,.92);padding:2.75rem 0 1.6rem}
.um-footer-grid{display:grid;grid-template-columns:1.2fr 1fr auto;gap:2rem;align-items:start;padding-bottom:1.75rem;border-bottom:1px solid rgba(255,255,255,.18)}
.um-footer-logo{color:#fff;margin-bottom:.45rem}
.um-footer-label{font-size:.7rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--um-lime);margin:.25rem 0 .15rem}
.um-footer-text{margin:0 0 .6rem;font-size:.86rem;color:rgba(255,255,255,.86)}
.um-footer-text a{color:#fff;text-decoration:none}
.um-footer-bottom{padding-top:1.1rem;text-align:center;font-size:.78rem;color:rgba(255,255,255,.72)}
.um-footer-bottom p{margin:0}
.um-img-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:var(--um-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:960px){.um-deals-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.um-banner-inner{grid-template-columns:1fr}.um-banner-thumb{display:none}.um-footer-grid{grid-template-columns:1fr}}
@media(max-width:720px){.um-nav-desktop,.um-header-actions > .um-btn{display:none}.um-mobile-menu{display:inline-block}.um-hero-grid,.um-services-grid,.um-about-grid{grid-template-columns:1fr}.um-deals-grid{grid-template-columns:1fr}.um-hero{padding:2rem 0}.um-section{padding:2.5rem 0}}
`;
}
