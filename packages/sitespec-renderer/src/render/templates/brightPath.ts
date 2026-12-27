import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import {
  ICON_MENU_SVG,
  brandName,
  buildStandardNav,
  escapeExternalHref,
  escapeLinkHref,
  renderImgOrFallback,
  resolvePrimaryCta,
  safeHex,
} from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="bp-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Daftar Kelas");
    return `<section id="hero" class="bp-hero" data-section="hero">
  <div class="bp-container bp-hero-grid">
    <div>
      <span class="bp-pill">Pusat Tuisyen &amp; Pembelajaran</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p class="bp-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
      ${cta ? `<a class="bp-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    </div>
    <div class="bp-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "bp-img", "bp-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="bp-card">
        ${it.image_ref ? `<div class="bp-card-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "bp-img", "bp-fallback")}</div>` : ""}
        <div class="bp-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    const id = sec.type === "services" ? "servis" : "produk";
    return `<section id="${id}" class="bp-section${sec.type === "services" ? " bp-cream" : ""}" data-section="${sec.type}">
  <div class="bp-container"><div class="bp-head">${h}${d}</div><div class="bp-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="bp-section" data-section="about">
  <div class="bp-container bp-split">
    <div class="bp-about-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "bp-img", "bp-fallback")}</div>
    <div><span class="bp-eyebrow">Pendekatan Ceria</span>${h}${paras}</div>
  </div>
</section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="bp-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "bp-img", "bp-fallback")}</figure>`).join("");
    return `<section id="gallery" class="bp-section bp-cream" data-section="gallery"><div class="bp-container"><div class="bp-head">${h}</div><div class="bp-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="bp-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="bp-section" data-section="testimonials"><div class="bp-container"><div class="bp-head">${h}</div><div class="bp-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderBrightPathPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  _template: TemplateConfig,
  cssHref: string,
): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  const body = page.sections.map((s) => renderSection(s, ctx, brand)).join("\n");
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  return `<!doctype html>
<html lang="${escapeHtml(spec.site.language || "ms")}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title>
<link rel="stylesheet" href="${escapeHtml(cssHref)}" />
</head>
<body class="bp-body">
<header class="bp-header" data-section="header">
  <div class="bp-container bp-nav-in">
    <a class="bp-brand" href="#hero">${escapeHtml(brand)}</a>
    <nav class="bp-nav">${navLinks}</nav>
    <details class="bp-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="bp-drawer">${navLinks}</div></details>
  </div>
</header>
<main>${body}</main>
<footer class="bp-footer" id="contact" data-section="contact">
  <div class="bp-container bp-foot-in">
    <div><div class="bp-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="bp-btn bp-btn-sun" href="${wa}">Daftar Via WhatsApp</a>` : ""}</div>
  </div>
  <div class="bp-copy">&copy; 2026 ${escapeHtml(brand)}.</div>
</footer>
</body>
</html>`;
}

export function buildBrightPathCss(_template: TemplateConfig, primaryColor: string): string {
  const sky = safeHex(primaryColor, "#0284C7");
  return `
:root{--bp-sky:${sky};--bp-sun:#F59E0B;--bp-cream:#FFFDF7;--bp-ink:#0C4A6E;--bp-muted:#475569;--bp-white:#FFFFFF;}
*{box-sizing:border-box}
.bp-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--bp-ink);background:var(--bp-white);line-height:1.6;overflow-x:hidden}
.bp-container{max-width:1160px;margin:0 auto;padding:0 24px}
.bp-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:2px solid #E0F2FE}
.bp-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px;gap:16px}
.bp-brand{font-weight:800;font-size:1.2rem;color:var(--bp-sky);text-decoration:none}
.bp-nav{display:flex;gap:24px}
.bp-nav a{color:var(--bp-ink);text-decoration:none;font-weight:600}
.bp-nav a[aria-current="page"],.bp-nav a:hover{color:var(--bp-sky)}
.bp-menu{display:none;position:relative}
.bp-menu summary{list-style:none;cursor:pointer;padding:8px;border:2px solid #BAE6FD;border-radius:12px;display:flex}
.bp-drawer{position:absolute;right:0;top:46px;background:#fff;border:2px solid #BAE6FD;border-radius:16px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}
.bp-drawer a{color:var(--bp-ink);text-decoration:none;padding:6px 8px;font-weight:600}
.bp-hero{padding:60px 0;background:linear-gradient(135deg,#FFFDF7 0%,#E0F2FE 100%)}
.bp-hero-grid{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.bp-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#FEF3C7;color:#92400E;font-weight:700;font-size:.82rem;margin-bottom:14px}
.bp-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3rem);line-height:1.15}
.bp-hero-desc{margin:0 0 24px;color:var(--bp-muted);font-size:1.05rem}
.bp-btn{display:inline-block;padding:13px 26px;border-radius:999px;background:var(--bp-sky);color:#fff;text-decoration:none;font-weight:700}
.bp-btn-sun{background:var(--bp-sun);color:#0F172A}
.bp-hero-img{border-radius:32px;overflow:hidden;border:4px solid #fff;box-shadow:0 18px 40px rgba(2,132,199,.16);aspect-ratio:16/11;background:#E0F2FE}
.bp-img{width:100%;height:100%;object-fit:cover;display:block}
.bp-section{padding:72px 0}
.bp-cream{background:var(--bp-cream)}
.bp-head{max-width:650px;margin:0 auto 36px;text-align:center}
.bp-head h2,.bp-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}
.bp-lead{margin:0;color:var(--bp-muted)}
.bp-eyebrow{display:inline-block;color:var(--bp-sun);font-weight:800;font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.bp-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.bp-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.bp-card{background:#fff;border:2px solid #E0F2FE;border-radius:24px;overflow:hidden}
.bp-card-media{aspect-ratio:4/3;background:#E0F2FE}
.bp-card-body{padding:22px}
.bp-card-body h3{margin:0 0 6px}
.bp-card-body p{margin:0;color:var(--bp-muted);font-size:.94rem}
.bp-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.bp-about-media{border-radius:28px;overflow:hidden;aspect-ratio:4/3;background:#FEF3C7}
.bp-tile{margin:0;border-radius:24px;overflow:hidden;aspect-ratio:4/3;background:#E0F2FE}
.bp-quote{margin:0;background:#FEF3C7;border-radius:24px;padding:24px;color:#451A03}
.bp-quote p{margin:0 0 10px}
.bp-quote cite{font-style:normal;font-weight:700;color:#92400E}
.bp-footer{background:var(--bp-ink);color:#E0F2FE;padding:52px 0 24px}
.bp-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #075985}
.bp-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}
.bp-footer a{color:#7DD3FC;text-decoration:none}
.bp-footer .bp-btn-sun{color:#0F172A}
.bp-copy{text-align:center;font-size:.85rem;color:#BAE6FD;padding-top:20px}
@media(max-width:900px){.bp-hero-grid,.bp-split,.bp-grid3,.bp-grid2{grid-template-columns:1fr}.bp-nav{display:none}.bp-menu{display:block}}
.bp-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
