/**
 * Dedicated renderer for GOSME Wave 1 Template #03 — Rasa Artisan (`rasa-artisan`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Handcrafted Bakery & Kuih Editorial):
 *   - Terracotta:   #B85032
 *   - Warm Oat:     #F5EFE6
 *   - Olive Green:  #4E5D44
 *   - Surface:      #FFFDF9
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

const ICON_SPRIG = `<svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M2 6c5 0 10-4 20-4"/><path d="M2 6c5 0 10 4 20 4"/><circle cx="12" cy="6" r="1.5" fill="currentColor" stroke="none"/></svg>`;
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
  return `<div class="rt-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const about = sections.find((s) => s.type === "about");
  const products = sections.find((s) => s.type === "products");
  const gallery = sections.find((s) => s.type === "gallery");
  const contact = sections.find((s) => s.type === "contact");

  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  if (spec.pages.length > 1) {
    items.push({ label: "Utama", href: page.slug === "home" ? "#hero" : "index.html", current: page.slug === "home" });
    if (hasAboutPage) items.push({ label: "Kisah Kami", href: page.slug === "about" ? "#about" : "about.html", current: page.slug === "about" });
    if (hasContactPage) items.push({ label: "Hubungi", href: page.slug === "contact" ? "#contact" : "contact.html", current: page.slug === "contact" });
    return items;
  }

  if (hero) items.push({ label: "Utama", href: "#hero", current: true });
  if (products) items.push({ label: "Produk", href: "#produk" });
  if (about) items.push({ label: "Kisah Kami", href: "#about" });
  if (gallery) items.push({ label: "Galeri", href: "#gallery" });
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
  const ctaLabel = wa.status === "ok" ? "Pesan Sekarang" : phone.status === "ok" ? "Hubungi" : "Lokasi";

  return `<header class="rt-header" data-section="header">
  <div class="rt-container rt-masthead">
    <a class="rt-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">
      <span class="rt-brand-name">${escapeHtml(brand)}</span>
      <span class="rt-brand-sprig">${ICON_SPRIG}</span>
    </a>
    <details class="rt-mobile-menu">
      <summary aria-label="Buka menu">${ICON_MENU}</summary>
      <div class="rt-mobile-drawer">${navHtml}<a class="rt-btn rt-btn-terra" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a></div>
    </details>
  </div>
  <div class="rt-nav-bar">
    <div class="rt-container rt-nav-bar-inner">
      <nav class="rt-nav-desktop" aria-label="Navigasi utama">${navHtml}</nav>
      <a class="rt-btn rt-btn-terra rt-btn-sm" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a>
    </div>
  </div>
</header>`;
}

function renderHero(sec: SiteSpecSection, ctx: RenderContext): string {
  const imgSrc = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const ctaLabel = sec.cta?.label ?? "Lihat Koleksi";
  const ctaHref = sec.cta?.href ?? "#produk";

  return `<section id="hero" class="rt-hero" data-section="hero">
  <div class="rt-container rt-hero-grid">
    <div class="rt-hero-copy">
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="rt-btn rt-btn-terra" href="${escapeLinkHref(ctaHref)}">${escapeHtml(ctaLabel)}</a>
    </div>
    <div class="rt-hero-arch-wrap">
      <div class="rt-hero-arch">
        ${renderImgOrFallback(imgSrc, sec.heading, "rt-hero-img")}
      </div>
    </div>
  </div>
</section>`;
}

function renderAbout(sec: SiteSpecSection, ctx: RenderContext): string {
  const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const paragraphs = (sec.description ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return `<section id="about" class="rt-section rt-about-section" data-section="about">
  <div class="rt-container rt-about-grid">
    <div class="rt-about-copy">
      <h2>${escapeHtml(sec.heading)}</h2>
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
    </div>
    <div class="rt-about-media">
      ${renderImgOrFallback(src, sec.heading, "rt-about-img")}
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
      const { title, subtitle, price } = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="rt-product-card">
  <div class="rt-product-media">${renderImgOrFallback(src, title, "rt-product-img")}</div>
  <div class="rt-product-body">
    ${subtitle ? `<span class="rt-olive-tag">${escapeHtml(subtitle)}</span>` : ""}
    <h3>${escapeHtml(title)}</h3>
    <div class="rt-product-foot">
      ${price ? `<span class="rt-price">${escapeHtml(price)}</span>` : `<span></span>`}
      <a class="rt-btn rt-btn-terra rt-btn-xs" href="${escapeLinkHref(actionHref)}"${actionTarget}>Tempah</a>
    </div>
  </div>
</article>`;
    })
    .join("\n");

  return `<section id="produk" class="rt-section rt-products-section" data-section="products">
  <div class="rt-container">
    <div class="rt-section-head">
      <h2>${escapeHtml(sec.heading)}</h2>
      <span class="rt-head-sprig">${ICON_SPRIG}</span>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="rt-products-grid">${cards}</div>
  </div>
</section>`;
}

function renderGallery(sec: SiteSpecSection, ctx: RenderContext): string {
  const items = sec.items ?? [];
  const mainSrc = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const tiles =
    items.length > 0
      ? items
          .map((item) => {
            const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
            if (!src) return "";
            return `<figure class="rt-gallery-tile">${renderImgOrFallback(src, item.heading, "rt-gallery-img")}</figure>`;
          })
          .filter(Boolean)
          .join("")
      : mainSrc
        ? `<figure class="rt-gallery-tile rt-gallery-wide">${renderImgOrFallback(mainSrc, sec.heading, "rt-gallery-img")}</figure>`
        : "";
  if (!tiles) return "";

  return `<section id="gallery" class="rt-section rt-gallery-section" data-section="gallery">
  <div class="rt-container">
    <div class="rt-section-head">
      <h2>${escapeHtml(sec.heading)}</h2>
    </div>
    <div class="rt-gallery-grid">${tiles}</div>
  </div>
</section>`;
}

function renderServices(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<div class="rt-service-item"><h3>${escapeHtml(item.heading)}</h3>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}</div>`,
    )
    .join("");
  return `<section id="services" class="rt-section" data-section="services"><div class="rt-container"><div class="rt-section-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="rt-service-grid">${cards}</div></div></section>`;
}

function renderTestimonials(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<article class="rt-quote-card">${item.description ? `<blockquote>"${escapeHtml(item.description)}"</blockquote>` : ""}<footer>${escapeHtml(item.heading)}</footer></article>`,
    )
    .join("");
  return `<section id="testimonials" class="rt-section" data-section="testimonials"><div class="rt-container"><div class="rt-section-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="rt-quote-grid">${cards}</div></div></section>`;
}

function renderContactAndFooter(sec: SiteSpecSection | undefined, ctx: RenderContext): string {
  const brand = businessDisplayName(ctx.project);
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const ctaHref = wa.status === "ok" ? wa.href : phone.status === "ok" ? phone.href : "";
  const ctaLabel = wa.status === "ok" ? "Pesan Sekarang" : phone.status === "ok" ? "Hubungi Kami" : "";
  const metaLine = [address, hours].filter(Boolean).join("  |  ");

  const contactAttr = sec ? ` id="contact" data-section="contact"` : ` data-section="footer"`;

  return `<footer class="rt-footer"${contactAttr}>
  <div class="rt-container">
    <div class="rt-footer-top">
      <div>
        <h2>${escapeHtml(sec?.heading ?? brand)}</h2>
        ${metaLine ? `<p class="rt-footer-meta">${escapeHtml(metaLine)}</p>` : ""}
        ${phone.status === "ok" ? `<p class="rt-footer-meta"><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}
      </div>
      ${ctaHref ? `<a class="rt-btn rt-btn-terra" href="${escapeLinkHref(ctaHref)}"${/^https?:\/\//i.test(ctaHref) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(ctaLabel)}</a>` : ""}
    </div>
    <div class="rt-footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</p>
    </div>
  </div>
</footer>`;
}

export function renderRasaArtisanPageHtml(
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
        case "about":
          return renderAbout(sec, ctx);
        case "products":
          return renderProducts(sec, ctx);
        case "gallery":
          return renderGallery(sec, ctx);
        case "services":
          return renderServices(sec);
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
<body class="tpl-rasa-artisan">
${renderHeader(spec, page, ctx)}
<main>
${bodyParts}
</main>
${renderContactAndFooter(contactSec, ctx)}
</body>
</html>
`;
}

export function buildRasaArtisanCss(template: TemplateConfig, primaryColor: string): string {
  const terra = primaryColor && /^#[0-9a-f]{6}$/i.test(primaryColor) ? primaryColor : "#B85032";
  const oat = "#F5EFE6";
  const olive = "#4E5D44";
  const surface = "#FFFDF9";
  const ink = "#2A241E";
  const muted = "#62584D";
  const border = "#E1D7C8";
  const displayFont = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `:root{--rt-terra:${terra};--rt-oat:${oat};--rt-olive:${olive};--rt-surface:${surface};--rt-ink:${ink};--rt-muted:${muted};--rt-border:${border};--rt-display:${displayFont};--rt-body:${bodyFont}}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body.tpl-rasa-artisan{margin:0;background:var(--rt-oat);color:var(--rt-ink);font-family:var(--rt-body);line-height:1.6;-webkit-font-smoothing:antialiased}
.rt-container{width:min(1100px,100% - 2rem);margin:0 auto}
.rt-header{background:var(--rt-oat);position:sticky;top:0;z-index:30}
.rt-masthead{display:flex;align-items:center;justify-content:center;position:relative;padding:1.15rem 0 .8rem}
.rt-brand{display:inline-flex;flex-direction:column;align-items:center;gap:.2rem;text-decoration:none;color:var(--rt-ink)}
.rt-brand-name{font-family:var(--rt-display);font-size:1.75rem;font-weight:600;letter-spacing:-.01em}
.rt-brand-sprig{color:var(--rt-olive);display:inline-flex}
.rt-nav-bar{border-top:1px solid var(--rt-border);border-bottom:1px solid var(--rt-border);background:var(--rt-oat)}
.rt-nav-bar-inner{display:flex;align-items:center;justify-content:center;gap:2.5rem;padding:.55rem 0;position:relative}
.rt-nav-desktop{display:flex;align-items:center;gap:2rem}
.rt-nav-desktop a{color:var(--rt-ink);text-decoration:none;font-size:.86rem;font-weight:600}
.rt-nav-desktop a:hover,.rt-nav-desktop a[aria-current="page"]{color:var(--rt-terra);text-decoration:underline;text-underline-offset:5px}
.rt-nav-bar-inner > .rt-btn{position:absolute;right:0}
.rt-btn{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;font-weight:700;text-decoration:none;padding:.72rem 1.45rem;font-size:.88rem;transition:filter .15s,transform .15s}
.rt-btn-sm{padding:.45rem 1rem;font-size:.8rem}
.rt-btn-xs{padding:.34rem .9rem;font-size:.78rem}
.rt-btn-terra{background:var(--rt-terra);color:#fff}
.rt-btn-terra:hover{filter:brightness(1.06);transform:translateY(-1px)}
.rt-mobile-menu{display:none;position:absolute;right:0;top:50%;transform:translateY(-50%)}
.rt-mobile-menu summary{list-style:none;cursor:pointer;color:var(--rt-ink);padding:.3rem;display:inline-flex}
.rt-mobile-menu summary::-webkit-details-marker{display:none}
.rt-mobile-drawer{position:absolute;right:0;top:120%;background:var(--rt-surface);border:1px solid var(--rt-border);border-radius:12px;padding:1rem;min-width:200px;display:flex;flex-direction:column;gap:.75rem;box-shadow:0 12px 30px rgba(42,36,30,.14)}
.rt-mobile-drawer a{color:var(--rt-ink);text-decoration:none;font-size:.9rem}
.rt-hero{padding:3rem 0 3.5rem}
.rt-hero-grid{display:grid;grid-template-columns:1fr 1fr;gap:3rem;align-items:center}
.rt-hero-copy h1{margin:0 0 .85rem;font-family:var(--rt-display);font-size:clamp(2.2rem,4.6vw,3.4rem);line-height:1.08;font-weight:600;color:var(--rt-ink)}
.rt-hero-copy p{margin:0 0 1.65rem;color:var(--rt-muted);font-size:1rem;max-width:42ch}
.rt-hero-arch-wrap{display:flex;justify-content:center}
.rt-hero-arch{width:100%;max-width:440px;aspect-ratio:4/3.6;border-radius:240px 240px 14px 14px;overflow:hidden;border:6px solid var(--rt-surface);box-shadow:0 14px 36px rgba(42,36,30,.12)}
.rt-hero-img{width:100%;height:100%;object-fit:cover;display:block}
.rt-section{padding:3.75rem 0}
.rt-about-section{background:rgba(255,253,249,.65);border-top:1px solid var(--rt-border);border-bottom:1px solid var(--rt-border)}
.rt-about-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.75rem;align-items:center}
.rt-about-copy{border-left:3px solid var(--rt-olive);padding-left:1.5rem}
.rt-about-copy h2{margin:0 0 .8rem;font-family:var(--rt-display);font-size:clamp(1.6rem,2.8vw,2.1rem);line-height:1.15}
.rt-about-copy p{margin:0 0 .85rem;color:var(--rt-muted);font-size:.94rem}
.rt-about-media{border-radius:14px;overflow:hidden;aspect-ratio:4/3;box-shadow:0 10px 28px rgba(42,36,30,.1)}
.rt-about-img{width:100%;height:100%;object-fit:cover;display:block}
.rt-section-head{text-align:center;max-width:560px;margin:0 auto 2.25rem}
.rt-section-head h2{margin:0 0 .25rem;font-family:var(--rt-display);font-size:clamp(1.7rem,3vw,2.2rem)}
.rt-head-sprig{color:var(--rt-olive);display:inline-flex;margin-bottom:.4rem}
.rt-section-head p{margin:0;color:var(--rt-muted);font-size:.94rem}
.rt-products-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.5rem}
.rt-product-card{background:var(--rt-surface);border:1px solid var(--rt-border);border-radius:18px;overflow:hidden;box-shadow:0 6px 20px rgba(42,36,30,.05)}
.rt-product-media{aspect-ratio:4/3;overflow:hidden}
.rt-product-img{width:100%;height:100%;object-fit:cover;display:block}
.rt-product-body{padding:1.1rem 1.2rem 1.25rem}
.rt-olive-tag{display:inline-block;background:var(--rt-olive);color:#fff;font-size:.68rem;font-weight:600;padding:.18rem .58rem;border-radius:999px;margin-bottom:.45rem}
.rt-product-body h3{margin:0 0 .75rem;font-family:var(--rt-display);font-size:1.15rem;color:var(--rt-ink)}
.rt-product-foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.rt-price{font-weight:700;font-size:.92rem;color:var(--rt-ink)}
.rt-gallery-section{background:var(--rt-surface);border-top:1px solid var(--rt-border)}
.rt-gallery-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1rem}
.rt-gallery-tile{margin:0;border-radius:14px;overflow:hidden;aspect-ratio:4/3}
.rt-gallery-wide{grid-column:1 / -1;aspect-ratio:16/6}
.rt-gallery-img{width:100%;height:100%;object-fit:cover;display:block}
.rt-service-grid,.rt-quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1.25rem}
.rt-service-item,.rt-quote-card{background:var(--rt-surface);border:1px solid var(--rt-border);border-radius:14px;padding:1.25rem}
.rt-footer{background:var(--rt-olive);color:rgba(255,253,249,.92);padding:2.75rem 0 1.65rem}
.rt-footer-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.5rem;padding-bottom:1.75rem;border-bottom:1px solid rgba(255,255,255,.16)}
.rt-footer-top h2{margin:0 0 .35rem;font-family:var(--rt-display);font-size:1.55rem;color:#fff}
.rt-footer-meta{margin:0;font-size:.86rem;color:rgba(255,253,249,.82)}
.rt-footer-meta a{color:#fff;text-decoration:none}
.rt-footer-bottom{padding-top:1.1rem;text-align:center;font-size:.78rem;color:rgba(255,253,249,.7)}
.rt-footer-bottom p{margin:0}
.rt-img-fallback{display:flex;align-items:center;justify-content:center;background:#EAE2D5;color:var(--rt-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:900px){.rt-products-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rt-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rt-hero-grid,.rt-about-grid{grid-template-columns:1fr;text-align:center}.rt-hero-copy p{margin-left:auto;margin-right:auto}.rt-about-copy{border-left:none;border-top:3px solid var(--rt-olive);padding:1rem 0 0}}
@media(max-width:720px){.rt-nav-bar{display:none}.rt-mobile-menu{display:inline-block}.rt-masthead{justify-content:space-between;padding:1rem 0}.rt-brand{align-items:flex-start}.rt-brand-name{font-size:1.4rem}.rt-products-grid,.rt-gallery-grid{grid-template-columns:1fr}.rt-hero{padding:1.75rem 0 2.5rem}.rt-section{padding:2.75rem 0}.rt-footer-top{flex-direction:column;align-items:flex-start}}
`;
}
