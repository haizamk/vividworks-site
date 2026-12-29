/**
 * Dedicated renderer for GOSME Wave 1 Template #02 — Urban Bistro (`urban-bistro`).
 *
 * Authoritative visual reference: Owner-approved Master Mockup (Bold Urban Cafe):
 *   - Charcoal:     #1C1917
 *   - Burnt Orange: #D95D24
 *   - Warm Ivory:   #FAF7F2
 *   - Surface:      #FFFFFF
 *   - Display Font: Space Grotesk / Plus Jakarta Sans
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
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap";

const ICON_CUP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>`;
const ICON_ARROW_RIGHT = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const ICON_MENU = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const ICON_PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
const ICON_CLOCK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const ICON_PHONE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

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
  return `<div class="ub-img-fallback ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

function buildNavItems(page: SiteSpecPage, spec: SiteSpecV11): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const sections = page.sections;
  const hero = sections.find((s) => s.type === "hero");
  const products = sections.find((s) => s.type === "products");
  const about = sections.find((s) => s.type === "about");
  const gallery = sections.find((s) => s.type === "gallery");
  const contact = sections.find((s) => s.type === "contact");

  const hasAboutPage = spec.pages.some((p) => p.slug === "about");
  const hasContactPage = spec.pages.some((p) => p.slug === "contact");

  if (spec.pages.length > 1) {
    items.push({
      label: "Utama",
      href: page.slug === "home" ? "#hero" : "index.html",
      current: page.slug === "home",
    });
    if (hasAboutPage) {
      items.push({
        label: "Tentang",
        href: page.slug === "about" ? "#about" : "about.html",
        current: page.slug === "about",
      });
    }
    if (hasContactPage) {
      items.push({
        label: "Hubungi",
        href: page.slug === "contact" ? "#contact" : "contact.html",
        current: page.slug === "contact",
      });
    }
    return items;
  }

  if (hero) items.push({ label: "Utama", href: "#hero", current: true });
  if (products) items.push({ label: "Menu", href: "#menu" });
  if (about) items.push({ label: "Tentang", href: "#about" });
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
  const ctaLabel = wa.status === "ok" ? "Tempah Meja" : phone.status === "ok" ? "Hubungi Kami" : "Lihat Lokasi";

  return `<header class="ub-header" data-section="header">
  <div class="ub-container ub-header-inner">
    <a class="ub-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">
      <span class="ub-brand-icon">${ICON_CUP}</span>
      <span class="ub-brand-text">${escapeHtml(brand.toUpperCase())}</span>
    </a>
    <nav class="ub-nav-desktop" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="ub-header-actions">
      <a class="ub-btn ub-btn-orange ub-btn-sm" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a>
      <details class="ub-mobile-menu">
        <summary aria-label="Buka menu navigasi">${ICON_MENU}</summary>
        <div class="ub-mobile-drawer">${navHtml}<a class="ub-btn ub-btn-orange" href="${escapeLinkHref(ctaHref)}"${ctaTarget}>${escapeHtml(ctaLabel)}</a></div>
      </details>
    </div>
  </div>
</header>`;
}

function renderHero(sec: SiteSpecSection, ctx: RenderContext): string {
  const imgSrc = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const ctaLabel = sec.cta?.label ?? "Lihat Menu";
  const ctaHref = sec.cta?.href ?? "#menu";

  return `<section id="hero" class="ub-hero" data-section="hero">
  <div class="ub-hero-media">
    ${renderImgOrFallback(imgSrc, sec.heading, "ub-hero-img")}
    <div class="ub-hero-scrim" aria-hidden="true"></div>
  </div>
  <div class="ub-container ub-hero-inner">
    <div class="ub-hero-copy">
      <span class="ub-eyebrow">KOPI &amp; SAJIAN BANDAR</span>
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <div class="ub-hero-ctas">
        <a class="ub-btn ub-btn-orange" href="${escapeLinkHref(ctaHref)}"><span>${escapeHtml(ctaLabel)}</span>${ICON_ARROW_RIGHT}</a>
      </div>
    </div>
  </div>
</section>`;
}

function renderProducts(sec: SiteSpecSection, ctx: RenderContext): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map((item) => {
      const { title, subtitle, price } = parsePriceMeta(item);
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      return `<article class="ub-menu-card">
  <div class="ub-menu-media">${renderImgOrFallback(src, title, "ub-menu-img")}</div>
  <div class="ub-menu-body">
    <div class="ub-menu-top">
      <h3>${escapeHtml(title)}</h3>
      ${price ? `<span class="ub-price-pill">${escapeHtml(price)}</span>` : ""}
    </div>
    ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}
  </div>
</article>`;
    })
    .join("\n");

  return `<section id="menu" class="ub-section ub-menu-section" data-section="products">
  <div class="ub-container">
    <div class="ub-section-head">
      <span class="ub-kicker">HIDANGAN TERBAIK</span>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="ub-menu-grid">${cards}</div>
  </div>
</section>`;
}

function renderAbout(sec: SiteSpecSection, ctx: RenderContext): string {
  const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
  const paragraphs = (sec.description ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return `<section id="about" class="ub-section ub-about-section" data-section="about">
  <div class="ub-container ub-about-grid">
    <div class="ub-about-media">
      ${renderImgOrFallback(src, sec.heading, "ub-about-img")}
    </div>
    <div class="ub-about-copy">
      <span class="ub-kicker">MENGENAI KAMI</span>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      ${sec.cta ? `<a class="ub-text-link" href="${escapeLinkHref(sec.cta.href)}"><span>${escapeHtml(sec.cta.label)}</span>${ICON_ARROW_RIGHT}</a>` : ""}
    </div>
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
            return `<figure class="ub-gallery-tile">${renderImgOrFallback(src, item.heading, "ub-gallery-img")}</figure>`;
          })
          .filter(Boolean)
          .join("")
      : mainSrc
        ? `<figure class="ub-gallery-tile ub-gallery-wide">${renderImgOrFallback(mainSrc, sec.heading, "ub-gallery-img")}</figure>`
        : "";
  if (!tiles) return "";

  return `<section id="gallery" class="ub-section ub-gallery-section" data-section="gallery">
  <div class="ub-container">
    <div class="ub-section-head">
      <span class="ub-kicker">SUASANA KAMI</span>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
    <div class="ub-gallery-grid">${tiles}</div>
  </div>
</section>`;
}

function renderTestimonials(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<article class="ub-quote-card">
  ${item.description ? `<blockquote>"${escapeHtml(item.description)}"</blockquote>` : ""}
  <footer><strong>${escapeHtml(item.heading)}</strong></footer>
</article>`,
    )
    .join("");

  return `<section id="testimonials" class="ub-section ub-testimonials-section" data-section="testimonials">
  <div class="ub-container">
    <div class="ub-section-head">
      <span class="ub-kicker">ULASAN TETAMU</span>
      <h2>${escapeHtml(sec.heading)}</h2>
    </div>
    <div class="ub-quote-grid">${cards}</div>
  </div>
</section>`;
}

function renderServices(sec: SiteSpecSection): string {
  const items = sec.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map(
      (item) => `<div class="ub-service-card">
  <h3>${escapeHtml(item.heading)}</h3>
  ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
</div>`,
    )
    .join("");

  return `<section id="services" class="ub-section ub-services-section" data-section="services">
  <div class="ub-container">
    <div class="ub-section-head">
      <span class="ub-kicker">KEISTIMEWAAN</span>
      <h2>${escapeHtml(sec.heading)}</h2>
    </div>
    <div class="ub-service-grid">${cards}</div>
  </div>
</section>`;
}

function renderContactAndFooter(sec: SiteSpecSection | undefined, ctx: RenderContext): string {
  const brand = businessDisplayName(ctx.project);
  const address = ctx.project.business_address?.trim() ?? "";
  const hours = ctx.project.operating_hours?.trim() ?? "";
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const ctaHref = wa.status === "ok" ? wa.href : phone.status === "ok" ? phone.href : "";
  const ctaLabel = wa.status === "ok" ? "Tempah Meja" : phone.status === "ok" ? "Hubungi Kami" : "";

  const metaCols = [
    address
      ? `<div class="ub-footer-meta"><span class="ub-meta-label">${ICON_PIN} ALAMAT</span><p>${escapeHtml(address)}</p></div>`
      : "",
    hours
      ? `<div class="ub-footer-meta"><span class="ub-meta-label">${ICON_CLOCK} WAKTU OPERASI</span><p>${escapeHtml(hours)}</p></div>`
      : "",
    phone.status === "ok"
      ? `<div class="ub-footer-meta"><span class="ub-meta-label">${ICON_PHONE} HUBUNGI</span><p><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p></div>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const contactWrap = sec
    ? ` id="contact" data-section="contact"`
    : ` data-section="footer"`;

  return `<footer class="ub-footer"${contactWrap}>
  <div class="ub-container">
    <div class="ub-footer-row">
      <div class="ub-footer-brand">
        <div class="ub-brand">
          <span class="ub-brand-icon">${ICON_CUP}</span>
          <span class="ub-brand-text">${escapeHtml(brand.toUpperCase())}</span>
        </div>
        ${ctx.project.tagline ? `<p class="ub-footer-tag">${escapeHtml(ctx.project.tagline)}</p>` : ""}
      </div>
      ${metaCols ? `<div class="ub-footer-metas">${metaCols}</div>` : ""}
      ${ctaHref ? `<div class="ub-footer-cta"><a class="ub-btn ub-btn-orange" href="${escapeLinkHref(ctaHref)}"${/^https?:\/\//i.test(ctaHref) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(ctaLabel)}</a></div>` : ""}
    </div>
    <div class="ub-footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</p>
    </div>
  </div>
</footer>`;
}

export function renderUrbanBistroPageHtml(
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
        case "about":
          return renderAbout(sec, ctx);
        case "gallery":
          return renderGallery(sec, ctx);
        case "testimonials":
          return renderTestimonials(sec);
        case "services":
          return renderServices(sec);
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
<body class="tpl-urban-bistro">
${renderHeader(spec, page, ctx)}
<main>
${bodyParts}
</main>
${renderContactAndFooter(contactSec, ctx)}
</body>
</html>
`;
}

export function buildUrbanBistroCss(template: TemplateConfig, primaryColor: string): string {
  const charcoal = "#1C1917";
  const orange = primaryColor && /^#[0-9a-f]{6}$/i.test(primaryColor) && primaryColor.toLowerCase() !== "#1c1917"
    ? primaryColor
    : "#D95D24";
  const ivory = "#FAF7F2";
  const surface = "#FFFFFF";
  const ink = "#1C1917";
  const muted = "#57534E";
  const border = "#E7E2DA";
  const displayFont = template.fontPairing?.display ?? "'Space Grotesk', 'Plus Jakarta Sans', sans-serif";
  const bodyFont = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

  return `:root{--ub-dark:${charcoal};--ub-orange:${orange};--ub-ivory:${ivory};--ub-surface:${surface};--ub-ink:${ink};--ub-muted:${muted};--ub-border:${border};--ub-display:${displayFont};--ub-body:${bodyFont}}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body.tpl-urban-bistro{margin:0;background:var(--ub-ivory);color:var(--ub-ink);font-family:var(--ub-body);line-height:1.6;-webkit-font-smoothing:antialiased}
.ub-container{width:min(1140px,100% - 2rem);margin:0 auto}
.ub-header{position:sticky;top:0;z-index:30;background:var(--ub-dark);color:#fff;border-bottom:1px solid rgba(255,255,255,.08)}
.ub-header-inner{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:68px}
.ub-brand{display:inline-flex;align-items:center;gap:.6rem;color:#fff;text-decoration:none;font-family:var(--ub-display);font-weight:700;letter-spacing:.06em;font-size:.98rem}
.ub-brand-icon{color:var(--ub-orange);display:inline-flex}
.ub-nav-desktop{display:flex;align-items:center;gap:1.5rem}
.ub-nav-desktop a{color:rgba(255,255,255,.82);text-decoration:none;font-size:.9rem;font-weight:500;transition:color .15s}
.ub-nav-desktop a:hover,.ub-nav-desktop a[aria-current="page"]{color:#fff;text-decoration:underline;text-underline-offset:6px;text-decoration-color:var(--ub-orange)}
.ub-header-actions{display:flex;align-items:center;gap:.75rem}
.ub-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;padding:.72rem 1.4rem;border-radius:999px;font-weight:700;font-size:.9rem;text-decoration:none;transition:transform .15s,filter .15s}
.ub-btn-sm{padding:.52rem 1.1rem;font-size:.84rem}
.ub-btn-orange{background:var(--ub-orange);color:#fff}
.ub-btn-orange:hover{filter:brightness(1.06);transform:translateY(-1px)}
.ub-mobile-menu{display:none;position:relative}
.ub-mobile-menu summary{list-style:none;cursor:pointer;color:#fff;padding:.35rem;display:inline-flex}
.ub-mobile-menu summary::-webkit-details-marker{display:none}
.ub-mobile-drawer{position:absolute;right:0;top:120%;background:var(--ub-dark);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:1rem;min-width:210px;display:flex;flex-direction:column;gap:.75rem;box-shadow:0 16px 40px rgba(0,0,0,.4)}
.ub-mobile-drawer a{color:#fff;text-decoration:none;font-size:.92rem}
.ub-hero{position:relative;min-height:460px;display:flex;align-items:center;background:var(--ub-dark);color:#fff;overflow:hidden}
.ub-hero-media{position:absolute;inset:0}
.ub-hero-img{width:100%;height:100%;object-fit:cover;display:block}
.ub-hero-scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(28,25,23,.92) 0%,rgba(28,25,23,.68) 48%,rgba(28,25,23,.2) 100%)}
.ub-hero-inner{position:relative;z-index:2;padding:4.5rem 0}
.ub-hero-copy{max-width:520px}
.ub-eyebrow,.ub-kicker{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ub-orange);margin-bottom:.65rem}
.ub-hero h1{margin:0 0 .9rem;font-family:var(--ub-display);font-size:clamp(2.1rem,4.6vw,3.35rem);line-height:1.08;letter-spacing:-.02em;color:#fff}
.ub-hero p{margin:0 0 1.65rem;color:rgba(255,255,255,.86);font-size:1.02rem;max-width:46ch}
.ub-section{padding:4.25rem 0}
.ub-menu-section{background:#fff}
.ub-section-head{text-align:center;max-width:580px;margin:0 auto 2.5rem}
.ub-section-head h2{margin:0 0 .5rem;font-family:var(--ub-display);font-size:clamp(1.7rem,3vw,2.25rem);color:var(--ub-ink);letter-spacing:-.02em}
.ub-section-head p{margin:0;color:var(--ub-muted);font-size:.95rem}
.ub-menu-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.5rem}
.ub-menu-card{background:#fff;border:1px solid var(--ub-border);border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(28,25,23,.05)}
.ub-menu-media{aspect-ratio:4/3;overflow:hidden;background:#292524}
.ub-menu-img{width:100%;height:100%;object-fit:cover;display:block}
.ub-menu-body{padding:1.1rem 1.2rem 1.25rem}
.ub-menu-top{display:flex;align-items:center;justify-content:space-between;gap:.65rem;margin-bottom:.35rem}
.ub-menu-top h3{margin:0;font-size:1.02rem;font-weight:700;color:var(--ub-ink)}
.ub-price-pill{background:var(--ub-orange);color:#fff;font-weight:700;font-size:.76rem;padding:.22rem .65rem;border-radius:999px;white-space:nowrap}
.ub-menu-body p{margin:0;font-size:.86rem;color:var(--ub-muted);line-height:1.5}
.ub-about-section{background:var(--ub-ivory)}
.ub-about-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:2.75rem;align-items:center}
.ub-about-media{border-radius:16px;overflow:hidden;box-shadow:0 14px 34px rgba(28,25,23,.12);aspect-ratio:4/3}
.ub-about-img{width:100%;height:100%;object-fit:cover;display:block}
.ub-about-copy h2{margin:0 0 .9rem;font-family:var(--ub-display);font-size:clamp(1.65rem,2.8vw,2.15rem);line-height:1.15}
.ub-about-copy p{margin:0 0 .95rem;color:var(--ub-muted);font-size:.95rem}
.ub-text-link{display:inline-flex;align-items:center;gap:.45rem;color:var(--ub-ink);font-weight:700;font-size:.9rem;text-decoration:none;border-bottom:2px solid var(--ub-orange);padding-bottom:.2rem}
.ub-gallery-section{background:#fff}
.ub-gallery-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1rem}
.ub-gallery-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3;background:#292524}
.ub-gallery-wide{grid-column:1 / -1;aspect-ratio:16/6}
.ub-gallery-img{width:100%;height:100%;object-fit:cover;display:block}
.ub-testimonials-section,.ub-services-section{background:var(--ub-ivory)}
.ub-quote-grid,.ub-service-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1.25rem}
.ub-quote-card,.ub-service-card{background:#fff;border:1px solid var(--ub-border);border-radius:12px;padding:1.35rem}
.ub-quote-card blockquote{margin:0 0 .75rem;font-style:italic;color:var(--ub-ink);font-size:.95rem}
.ub-quote-card footer{color:var(--ub-orange);font-size:.85rem}
.ub-service-card h3{margin:0 0 .35rem;font-size:1rem}
.ub-service-card p{margin:0;color:var(--ub-muted);font-size:.88rem}
.ub-footer{background:var(--ub-dark);color:rgba(255,255,255,.86);padding:3rem 0 1.75rem}
.ub-footer-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2rem;padding-bottom:2rem;border-bottom:1px solid rgba(255,255,255,.1)}
.ub-footer-tag{margin:.4rem 0 0;font-size:.84rem;color:rgba(255,255,255,.65);max-width:30ch}
.ub-footer-metas{display:flex;flex-wrap:wrap;gap:1.75rem}
.ub-meta-label{display:inline-flex;align-items:center;gap:.35rem;font-size:.68rem;letter-spacing:.12em;color:var(--ub-orange);font-weight:700;margin-bottom:.3rem}
.ub-footer-meta p{margin:0;font-size:.85rem;color:rgba(255,255,255,.85);max-width:26ch}
.ub-footer-meta a{color:#fff;text-decoration:none}
.ub-footer-bottom{padding-top:1.25rem;text-align:center;font-size:.78rem;color:rgba(255,255,255,.55)}
.ub-footer-bottom p{margin:0}
.ub-img-fallback{display:flex;align-items:center;justify-content:center;background:#292524;color:rgba(255,255,255,.7);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:900px){.ub-menu-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ub-about-grid{grid-template-columns:1fr}.ub-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:720px){.ub-nav-desktop{display:none}.ub-mobile-menu{display:inline-block}.ub-header-actions > .ub-btn{display:none}.ub-menu-grid,.ub-gallery-grid{grid-template-columns:1fr}.ub-hero{min-height:420px}.ub-hero-scrim{background:linear-gradient(180deg,rgba(28,25,23,.72),rgba(28,25,23,.88))}.ub-hero-inner{padding:3.25rem 0}.ub-section{padding:3rem 0}.ub-footer-row{flex-direction:column;align-items:flex-start}}
`;
}
