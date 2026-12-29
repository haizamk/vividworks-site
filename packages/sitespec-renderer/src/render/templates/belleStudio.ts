/**
 * Dedicated renderer for GOSME Catalog Template #09 — Belle Studio (`belle-studio`).
 * Palette: Blush #E8C4C4 | Pearl #FDFBF9 | Cocoa #3E2723 | Beauty studio appointment-first.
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
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

export function renderBelleStudioPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssHref: string,
): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Rawatan", about: "Studio", contact: "Temujanji" });
  const navHtml = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const cta = resolvePrimaryCta(ctx, "Tempah Slot");
  const fontUrl = template.fontPairing?.googleFontsUrl ?? FONT_URL;

  const renderSection = (sec: SiteSpecSection): string => {
    if (sec.type === "hero") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="hero" class="bs-hero" data-section="hero">
  <div class="bs-hero-bg">${renderImgOrFallback(src, sec.heading, "bs-hero-img", "bs-fallback")}</div>
  <div class="bs-hero-veil" aria-hidden="true"></div>
  <div class="bs-container bs-hero-inner">
    <div class="bs-hero-card">
      <span class="bs-pill">${escapeHtml(spec.site.category)}</span>
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="bs-btn" href="${escapeLinkHref(sec.cta?.href ?? "#produk")}">${escapeHtml(sec.cta?.label ?? "Tempah Temujanji")}</a>
    </div>
  </div>
</section>`;
    }
    if (sec.type === "products") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="produk" class="bs-section bs-menu" data-section="products">
  <div class="bs-container">
    <div class="bs-head"><h2>${escapeHtml(sec.heading)}</h2>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}</div>
    <div class="bs-grid">${items.map((it) => {
      const p = parsePriceMeta(it);
      const src = it.image_ref ? ctx.media[it.image_ref] : undefined;
      return `<article class="bs-card"><div class="bs-thumb">${renderImgOrFallback(src, p.title, "bs-img", "bs-fallback")}</div><div class="bs-card-text"><h3>${escapeHtml(p.title)}</h3>${p.subtitle ? `<p>${escapeHtml(p.subtitle)}</p>` : ""}${p.price ? `<strong class="bs-price">${escapeHtml(p.price)}</strong>` : ""}</div></article>`;
    }).join("")}</div>
  </div>
</section>`;
    }
    if (sec.type === "about") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="about" class="bs-section bs-about" data-section="about"><div class="bs-container bs-split"><div><span class="bs-kicker">Tentang Studio</span><h2>${escapeHtml(sec.heading)}</h2>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}</div><div class="bs-about-img">${renderImgOrFallback(src, sec.heading, "bs-img", "bs-fallback")}</div></div></section>`;
    }
    if (sec.type === "services") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="servis" class="bs-section" data-section="services"><div class="bs-container"><div class="bs-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="bs-row3">${items.map((it) => `<div class="bs-box"><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>`).join("")}</div></div></section>`;
    }
    if (sec.type === "gallery") {
      const tiles = (sec.items ?? []).map((it) => (it.image_ref && ctx.media[it.image_ref] ? `<figure class="bs-tile">${renderImgOrFallback(ctx.media[it.image_ref], it.heading, "bs-img", "bs-fallback")}</figure>` : "")).filter(Boolean).join("");
      return tiles ? `<section id="gallery" class="bs-section" data-section="gallery"><div class="bs-container"><div class="bs-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="bs-row3">${tiles}</div></div></section>` : "";
    }
    if (sec.type === "testimonials") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="testimonials" class="bs-section bs-menu" data-section="testimonials"><div class="bs-container"><div class="bs-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="bs-row3">${items.map((it) => `<blockquote class="bs-box"><p>"${escapeHtml(it.description ?? "")}"</p><cite>${escapeHtml(it.heading)}</cite></blockquote>`).join("")}</div></div></section>`;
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
<body class="tpl-belle-studio">
<header class="bs-header" data-section="header">
  <div class="bs-container bs-head-in">
    <a class="bs-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">${escapeHtml(brand)}</a>
    <nav class="bs-nav" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="bs-act">
      <a class="bs-btn bs-btn-sm" href="${escapeLinkHref(cta.href)}"${/^https?:\/\//i.test(cta.href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(cta.label)}</a>
      <details class="bs-mob"><summary aria-label="Buka menu">${ICON_MENU_SVG}</summary><div class="bs-drawer">${navHtml}</div></details>
    </div>
  </div>
</header>
<main>${body}</main>
<footer class="bs-footer"${contactSec ? ' id="contact" data-section="contact"' : ' data-section="footer"'}>
  <div class="bs-container bs-foot-in">
    <div><div class="bs-foot-brand">${escapeHtml(brand)}</div>${addr ? `<p>${escapeHtml(addr)}</p>` : ""}${hrs ? `<p>${escapeHtml(hrs)}</p>` : ""}</div>
    <div>${phone.status === "ok" ? `<p><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}${wa.status === "ok" ? `<a class="bs-btn bs-btn-blush" href="${escapeExternalHref(wa.href)}">Tempah via WhatsApp</a>` : ""}</div>
  </div>
  <div class="bs-copy">&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</div>
</footer>
</body>
</html>`;
}

export function buildBelleStudioCss(template: TemplateConfig, primaryColor: string): string {
  const cocoa = "#3E2723";
  const accent = safeHex(primaryColor, "#9C4F5C");
  const pearl = "#FDFBF9";
  const blush = "#F5E4E4";
  const display = template.fontPairing?.display ?? "'Playfair Display', Georgia, serif";
  const body = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
  return `:root{--bs-cocoa:${cocoa};--bs-accent:${accent};--bs-pearl:${pearl};--bs-blush:${blush};--bs-muted:#6F5A56;--bs-line:#EAD8D6}
*,*::before,*::after{box-sizing:border-box}
body.tpl-belle-studio{margin:0;background:var(--bs-pearl);color:var(--bs-cocoa);font-family:${body};line-height:1.6}
.bs-container{width:min(1100px,100% - 2rem);margin:0 auto}
.bs-header{background:rgba(253,251,249,.95);border-bottom:1px solid var(--bs-line);position:sticky;top:0;z-index:30}
.bs-head-in{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:66px}
.bs-brand{font-family:${display};font-size:1.45rem;font-style:italic;font-weight:600;color:var(--bs-cocoa);text-decoration:none}
.bs-nav{display:flex;gap:1.5rem}
.bs-nav a{color:var(--bs-cocoa);text-decoration:none;font-size:.88rem;font-weight:500}
.bs-nav a[aria-current="page"],.bs-nav a:hover{color:var(--bs-accent)}
.bs-act{display:flex;align-items:center;gap:.6rem}
.bs-btn{display:inline-flex;align-items:center;justify-content:center;padding:.7rem 1.4rem;border-radius:999px;background:var(--bs-accent);color:#fff;text-decoration:none;font-weight:600;font-size:.86rem}
.bs-btn-sm{padding:.48rem 1.05rem;font-size:.8rem}
.bs-btn-blush{background:#E8C4C4;color:var(--bs-cocoa)}
.bs-mob{display:none;position:relative}
.bs-mob summary{list-style:none;cursor:pointer;display:inline-flex;padding:.3rem}
.bs-mob summary::-webkit-details-marker{display:none}
.bs-drawer{position:absolute;right:0;top:120%;background:#fff;border:1px solid var(--bs-line);border-radius:12px;padding:1rem;min-width:190px;display:flex;flex-direction:column;gap:.7rem;box-shadow:0 12px 28px rgba(62,39,35,.14)}
.bs-drawer a{color:var(--bs-cocoa);text-decoration:none}
.bs-hero{position:relative;min-height:450px;display:flex;align-items:center;overflow:hidden}
.bs-hero-bg{position:absolute;inset:0}
.bs-hero-img,.bs-img{width:100%;height:100%;object-fit:cover;display:block}
.bs-hero-veil{position:absolute;inset:0;background:rgba(62,39,35,.22)}
.bs-hero-inner{position:relative;z-index:2;padding:3rem 0}
.bs-hero-card{max-width:460px;background:rgba(253,251,249,.94);padding:2.2rem;border-radius:20px;box-shadow:0 18px 40px rgba(62,39,35,.16);border:1px solid var(--bs-line)}
.bs-pill{display:inline-block;background:var(--bs-blush);color:var(--bs-accent);font-size:.7rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.24rem .7rem;border-radius:999px;margin-bottom:.7rem}
.bs-hero-card h1{margin:0 0 .7rem;font-family:${display};font-size:clamp(2rem,4vw,2.85rem);line-height:1.12;color:var(--bs-cocoa)}
.bs-hero-card p{margin:0 0 1.4rem;color:var(--bs-muted);font-size:.95rem}
.bs-section{padding:3.75rem 0}
.bs-menu{background:var(--bs-blush)}
.bs-head{text-align:center;max-width:520px;margin:0 auto 2.2rem}
.bs-head h2{margin:0 0 .35rem;font-family:${display};font-size:2.1rem;color:var(--bs-cocoa)}
.bs-head p{margin:0;color:var(--bs-muted);font-size:.92rem}
.bs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5rem}
.bs-card{display:flex;gap:1.15rem;align-items:center;background:#fff;border:1px solid var(--bs-line);border-radius:18px;padding:1rem}
.bs-thumb{width:130px;height:110px;border-radius:12px;overflow:hidden;flex-shrink:0}
.bs-card-text h3{margin:0 0 .3rem;font-family:${display};font-size:1.2rem}
.bs-card-text p{margin:0 0 .35rem;color:var(--bs-muted);font-size:.84rem}
.bs-price{color:var(--bs-accent);font-size:.92rem}
.bs-split{display:grid;grid-template-columns:1fr 1fr;gap:2.5rem;align-items:center}
.bs-kicker{font-size:.72rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--bs-accent)}
.bs-about h2{margin:.4rem 0 .7rem;font-family:${display};font-size:2rem}
.bs-about p{margin:0;color:var(--bs-muted)}
.bs-about-img{border-radius:20px;overflow:hidden;aspect-ratio:4/3}
.bs-row3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1.25rem}
.bs-box{background:#fff;border:1px solid var(--bs-line);border-radius:16px;padding:1.25rem;margin:0}
.bs-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}
.bs-footer{background:var(--bs-cocoa);color:rgba(255,255,255,.88);padding:2.6rem 0 1.4rem}
.bs-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem;padding-bottom:1.4rem;border-bottom:1px solid rgba(255,255,255,.15)}
.bs-foot-brand{font-family:${display};font-style:italic;font-size:1.55rem;color:#fff;margin-bottom:.35rem}
.bs-footer p{margin:0 0 .35rem;font-size:.85rem;color:rgba(255,255,255,.8)}
.bs-footer a{color:#fff;text-decoration:none}
.bs-copy{width:min(1100px,100% - 2rem);margin:1.1rem auto 0;text-align:center;font-size:.76rem;color:rgba(255,255,255,.65)}
.bs-fallback{display:flex;align-items:center;justify-content:center;background:#F2E3E3;color:var(--bs-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:780px){.bs-nav,.bs-act>.bs-btn{display:none}.bs-mob{display:inline-block}.bs-grid,.bs-split{grid-template-columns:1fr}.bs-card{flex-direction:column;align-items:flex-start}.bs-thumb{width:100%;height:170px}.bs-hero{min-height:380px}.bs-section{padding:2.75rem 0}}
`;
}
