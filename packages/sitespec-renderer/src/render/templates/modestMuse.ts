/**
 * Dedicated renderer for GOSME Catalog Template #08 — Modest Muse (`modest-muse`).
 * Palette: Dusty Rose #B76E79 | Plum #4A1F38 | Cream #FAF6F2 | Serif + Sans editorial lookbook.
 */
import { resolveContactRef } from "../../contact/resolver.js";
import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import {
  ICON_MENU_SVG,
  brandName,
  buildStandardNav,
  escapeExternalHref,
  escapeLinkHref,
  parsePriceMeta,
  renderImgOrFallback,
  resolvePrimaryCta,
  safeHex,
} from "./sharedHelpers.js";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

export function renderModestMusePageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssHref: string,
): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Koleksi", about: "Butik", contact: "Hubungi" });
  const navHtml = nav
    .map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`)
    .join("");
  const cta = resolvePrimaryCta(ctx, "Temujanji");
  const fontUrl = template.fontPairing?.googleFontsUrl ?? FONT_URL;

  const renderSection = (sec: SiteSpecSection): string => {
    if (sec.type === "hero") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="hero" class="mm-hero" data-section="hero">
  <div class="mm-container mm-hero-grid">
    <div class="mm-hero-copy">
      <span class="mm-eyebrow">${escapeHtml(spec.site.category)}</span>
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="mm-btn" href="${escapeLinkHref(sec.cta?.href ?? "#produk")}">${escapeHtml(sec.cta?.label ?? "Lihat Koleksi")}</a>
    </div>
    <div class="mm-hero-frame">
      ${renderImgOrFallback(src, sec.heading, "mm-hero-img", "mm-fallback")}
    </div>
  </div>
</section>`;
    }
    if (sec.type === "products") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      const cards = items
        .map((it) => {
          const p = parsePriceMeta(it);
          const src = it.image_ref ? ctx.media[it.image_ref] : undefined;
          return `<article class="mm-card">
  <div class="mm-card-img-wrap">${renderImgOrFallback(src, p.title, "mm-card-img", "mm-fallback")}</div>
  <div class="mm-card-body">
    <h3>${escapeHtml(p.title)}</h3>
    ${p.subtitle ? `<p>${escapeHtml(p.subtitle)}</p>` : ""}
    ${p.price ? `<span class="mm-price">${escapeHtml(p.price)}</span>` : ""}
  </div>
</article>`;
        })
        .join("");
      return `<section id="produk" class="mm-section mm-lookbook" data-section="products">
  <div class="mm-container">
    <div class="mm-head"><h2>${escapeHtml(sec.heading)}</h2>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}</div>
    <div class="mm-grid">${cards}</div>
  </div>
</section>`;
    }
    if (sec.type === "about") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="about" class="mm-section mm-story" data-section="about">
  <div class="mm-container mm-story-grid">
    <div class="mm-story-media">${renderImgOrFallback(src, sec.heading, "mm-story-img", "mm-fallback")}</div>
    <div class="mm-story-copy">
      <span class="mm-eyebrow">Kisah Jenama</span>
      <h2>${escapeHtml(sec.heading)}</h2>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
    </div>
  </div>
</section>`;
    }
    if (sec.type === "services") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="servis" class="mm-section mm-pillars" data-section="services"><div class="mm-container"><div class="mm-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="mm-pillar-grid">${items.map((it) => `<div class="mm-pillar"><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>`).join("")}</div></div></section>`;
    }
    if (sec.type === "gallery") {
      const items = sec.items ?? [];
      const tiles = items.map((it) => (it.image_ref && ctx.media[it.image_ref] ? `<figure class="mm-tile">${renderImgOrFallback(ctx.media[it.image_ref], it.heading, "mm-card-img", "mm-fallback")}</figure>` : "")).filter(Boolean).join("");
      return tiles ? `<section id="gallery" class="mm-section" data-section="gallery"><div class="mm-container"><div class="mm-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="mm-gal-grid">${tiles}</div></div></section>` : "";
    }
    if (sec.type === "testimonials") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="testimonials" class="mm-section mm-quotes" data-section="testimonials"><div class="mm-container"><div class="mm-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="mm-pillar-grid">${items.map((it) => `<blockquote class="mm-quote"><p>"${escapeHtml(it.description ?? "")}"</p><cite>${escapeHtml(it.heading)}</cite></blockquote>`).join("")}</div></div></section>`;
    }
    return "";
  };

  const contactSec = page.sections.find((s) => s.type === "contact");
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const addr = ctx.project.business_address?.trim() ?? "";
  const hrs = ctx.project.operating_hours?.trim() ?? "";
  const body = page.sections.filter((s) => s.type !== "contact").map(renderSection).join("\n");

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
<body class="tpl-modest-muse">
<header class="mm-header" data-section="header">
  <div class="mm-container mm-header-inner">
    <nav class="mm-nav" aria-label="Navigasi utama">${navHtml}</nav>
    <a class="mm-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">${escapeHtml(brand)}</a>
    <div class="mm-actions">
      <a class="mm-btn mm-btn-sm" href="${escapeLinkHref(cta.href)}"${/^https?:\/\//i.test(cta.href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(cta.label)}</a>
      <details class="mm-mob"><summary aria-label="Buka menu">${ICON_MENU_SVG}</summary><div class="mm-drawer">${navHtml}</div></details>
    </div>
  </div>
</header>
<main>${body}</main>
<footer class="mm-footer"${contactSec ? ' id="contact" data-section="contact"' : ' data-section="footer"'}>
  <div class="mm-container mm-foot-grid">
    <div><div class="mm-foot-brand">${escapeHtml(brand)}</div>${ctx.project.tagline ? `<p>${escapeHtml(ctx.project.tagline)}</p>` : ""}</div>
    <div>${addr ? `<p>${escapeHtml(addr)}</p>` : ""}${hrs ? `<p>${escapeHtml(hrs)}</p>` : ""}${phone.status === "ok" ? `<p><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}</div>
    <div>${wa.status === "ok" ? `<a class="mm-btn mm-btn-rose" href="${escapeExternalHref(wa.href)}">Tempah via WhatsApp</a>` : ""}</div>
  </div>
  <div class="mm-copy">&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</div>
</footer>
</body>
</html>`;
}

export function buildModestMuseCss(template: TemplateConfig, primaryColor: string): string {
  const plum = "#4A1F38";
  const rose = safeHex(primaryColor, "#B76E79");
  const cream = "#FAF6F2";
  const display = template.fontPairing?.display ?? "'Cormorant Garamond', Georgia, serif";
  const body = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
  return `:root{--mm-plum:${plum};--mm-rose:${rose};--mm-cream:${cream};--mm-ink:#2B1A23;--mm-muted:#6D5662;--mm-line:#E8DDD8}
*,*::before,*::after{box-sizing:border-box}
body.tpl-modest-muse{margin:0;background:var(--mm-cream);color:var(--mm-ink);font-family:${body};line-height:1.6}
.mm-container{width:min(1120px,100% - 2rem);margin:0 auto}
.mm-header{background:var(--mm-cream);border-bottom:1px solid var(--mm-line);position:sticky;top:0;z-index:30}
.mm-header-inner{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:1rem;min-height:70px}
.mm-nav{display:flex;gap:1.35rem}
.mm-nav a{color:var(--mm-ink);text-decoration:none;font-size:.86rem;font-weight:500}
.mm-nav a[aria-current="page"],.mm-nav a:hover{color:var(--mm-rose)}
.mm-brand{font-family:${display};font-size:1.7rem;font-weight:600;color:var(--mm-plum);text-decoration:none;letter-spacing:.02em;text-align:center}
.mm-actions{display:flex;justify-content:flex-end;align-items:center;gap:.6rem}
.mm-btn{display:inline-flex;align-items:center;justify-content:center;padding:.72rem 1.5rem;border-radius:999px;background:var(--mm-plum);color:#fff;text-decoration:none;font-weight:600;font-size:.86rem}
.mm-btn-sm{padding:.48rem 1.05rem;font-size:.8rem}
.mm-btn-rose{background:var(--mm-rose);color:#fff}
.mm-mob{display:none;position:relative}
.mm-mob summary{list-style:none;cursor:pointer;display:inline-flex;padding:.3rem}
.mm-mob summary::-webkit-details-marker{display:none}
.mm-drawer{position:absolute;right:0;top:120%;background:#fff;border:1px solid var(--mm-line);border-radius:12px;padding:1rem;min-width:190px;display:flex;flex-direction:column;gap:.7rem;box-shadow:0 12px 28px rgba(74,31,56,.14)}
.mm-drawer a{color:var(--mm-ink);text-decoration:none}
.mm-hero{padding:3.25rem 0}
.mm-hero-grid{display:grid;grid-template-columns:.95fr 1.05fr;gap:2.75rem;align-items:center}
.mm-eyebrow{display:inline-block;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--mm-rose);font-weight:700;margin-bottom:.6rem}
.mm-hero h1{margin:0 0 .9rem;font-family:${display};font-size:clamp(2.4rem,5vw,3.8rem);line-height:1.06;color:var(--mm-plum);font-weight:600}
.mm-hero p{margin:0 0 1.6rem;color:var(--mm-muted);max-width:42ch}
.mm-hero-frame{border-radius:22px 22px 160px 22px;overflow:hidden;border:6px solid #fff;box-shadow:0 16px 38px rgba(74,31,56,.12);aspect-ratio:16/11}
.mm-hero-img,.mm-card-img,.mm-story-img{width:100%;height:100%;object-fit:cover;display:block}
.mm-section{padding:3.75rem 0}
.mm-lookbook{background:#fff}
.mm-head{text-align:center;max-width:540px;margin:0 auto 2.3rem}
.mm-head h2{margin:0 0 .4rem;font-family:${display};font-size:clamp(1.8rem,3vw,2.4rem);color:var(--mm-plum)}
.mm-head p{margin:0;color:var(--mm-muted);font-size:.93rem}
.mm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.75rem}
.mm-card{background:var(--mm-cream);border:1px solid var(--mm-line);border-radius:20px;overflow:hidden}
.mm-card-img-wrap{aspect-ratio:4/3;overflow:hidden}
.mm-card-body{padding:1.25rem 1.35rem}
.mm-card-body h3{margin:0 0 .35rem;font-family:${display};font-size:1.35rem;color:var(--mm-plum)}
.mm-card-body p{margin:0 0 .5rem;color:var(--mm-muted);font-size:.88rem}
.mm-price{font-weight:700;color:var(--mm-rose);font-size:.95rem}
.mm-story-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.5rem;align-items:center}
.mm-story-media{border-radius:20px;overflow:hidden;aspect-ratio:4/3}
.mm-story-copy h2{margin:0 0 .7rem;font-family:${display};font-size:2.1rem;color:var(--mm-plum)}
.mm-story-copy p{margin:0;color:var(--mm-muted)}
.mm-pillar-grid,.mm-gal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1.25rem}
.mm-pillar,.mm-quote{background:#fff;border:1px solid var(--mm-line);border-radius:16px;padding:1.25rem;margin:0}
.mm-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}
.mm-footer{background:var(--mm-plum);color:rgba(255,255,255,.88);padding:2.75rem 0 1.4rem}
.mm-foot-grid{display:grid;grid-template-columns:1.2fr 1fr auto;gap:1.75rem;align-items:start;padding-bottom:1.5rem;border-bottom:1px solid rgba(255,255,255,.15)}
.mm-foot-brand{font-family:${display};font-size:1.65rem;color:#fff;margin-bottom:.35rem}
.mm-footer p{margin:0 0 .35rem;font-size:.85rem;color:rgba(255,255,255,.82)}
.mm-footer a{color:#fff;text-decoration:none}
.mm-copy{width:min(1120px,100% - 2rem);margin:1.1rem auto 0;text-align:center;font-size:.76rem;color:rgba(255,255,255,.65)}
.mm-fallback{display:flex;align-items:center;justify-content:center;background:#EFE5E2;color:var(--mm-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:780px){.mm-header-inner{grid-template-columns:1fr auto}.mm-nav,.mm-actions>.mm-btn{display:none}.mm-brand{text-align:left;font-size:1.35rem}.mm-mob{display:inline-block}.mm-hero-grid,.mm-grid,.mm-story-grid,.mm-foot-grid{grid-template-columns:1fr}.mm-hero{padding:2rem 0}.mm-section{padding:2.75rem 0}}
`;
}
