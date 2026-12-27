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
  const d = sec.description ? `<p class="ap-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Mohon Program");
    return `<section id="hero" class="ap-hero" data-section="hero">
  <div class="ap-container ap-hero-grid">
    <div>
      <span class="ap-eyebrow">Akademi Eksekutif</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p class="ap-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
      ${cta ? `<a class="ap-btn ap-btn-gold" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    </div>
    <div class="ap-hero-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ap-img", "ap-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "services") {
    const rows = (sec.items ?? []).map((it, i) => `
      <div class="ap-row">
        <span class="ap-num">0${i + 1}</span>
        <div><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </div>`).join("");
    return `<section id="servis" class="ap-section" data-section="services"><div class="ap-container"><div class="ap-head">${h}${d}</div><div class="ap-rows">${rows}</div></div></section>`;
  }
  if (sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="ap-card">
        ${it.image_ref ? `<div class="ap-card-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ap-img", "ap-fallback")}</div>` : ""}
        <div class="ap-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    return `<section id="produk" class="ap-section ap-stone" data-section="products"><div class="ap-container"><div class="ap-head">${h}${d}</div><div class="ap-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ap-section ap-stone" data-section="about"><div class="ap-container ap-split"><div><span class="ap-eyebrow">Kepimpinan &amp; Autoriti</span>${h}${paras}</div><div class="ap-about-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ap-img", "ap-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ap-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ap-img", "ap-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ap-section" data-section="gallery"><div class="ap-container"><div class="ap-head">${h}</div><div class="ap-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ap-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ap-section ap-dark" data-section="testimonials"><div class="ap-container"><div class="ap-head">${h}</div><div class="ap-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderAkademiProPageHtml(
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
<body class="ap-body">
<header class="ap-header" data-section="header">
  <div class="ap-container ap-nav-in">
    <a class="ap-brand" href="#hero">${escapeHtml(brand)}</a>
    <nav class="ap-nav">${navLinks}</nav>
    <details class="ap-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ap-drawer">${navLinks}</div></details>
  </div>
</header>
<main>${body}</main>
<footer class="ap-footer" id="contact" data-section="contact">
  <div class="ap-container ap-foot-in">
    <div><div class="ap-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="ap-btn ap-btn-gold" href="${wa}">Hubungi Penasihat</a>` : ""}</div>
  </div>
  <div class="ap-copy">&copy; 2026 ${escapeHtml(brand)}.</div>
</footer>
</body>
</html>`;
}

export function buildAkademiProCss(_template: TemplateConfig, primaryColor: string): string {
  const gold = safeHex(primaryColor, "#D97706");
  return `
:root{--ap-gold:${gold};--ap-dark:#18181B;--ap-stone:#FAFAF9;--ap-muted:#52525B;--ap-white:#FFFFFF;}
*{box-sizing:border-box}
.ap-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ap-dark);background:var(--ap-white);line-height:1.6;overflow-x:hidden}
.ap-body h1,.ap-body h2,.ap-brand,.ap-foot-brand{font-family:Georgia,"Times New Roman",serif}
.ap-container{max-width:1180px;margin:0 auto;padding:0 24px}
.ap-header{position:sticky;top:0;z-index:20;background:#18181B;border-bottom:1px solid #27272A}
.ap-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px;gap:16px}
.ap-brand{font-size:1.25rem;color:#fff;text-decoration:none;font-weight:700}
.ap-nav{display:flex;gap:26px}
.ap-nav a{color:#D4D4D8;text-decoration:none;font-size:.94rem}
.ap-nav a[aria-current="page"],.ap-nav a:hover{color:var(--ap-gold)}
.ap-menu{display:none;position:relative}
.ap-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #3F3F46;border-radius:8px;display:flex;color:#fff}
.ap-drawer{position:absolute;right:0;top:46px;background:#18181B;border:1px solid #3F3F46;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}
.ap-drawer a{color:#fff;text-decoration:none;padding:6px 8px}
.ap-hero{padding:72px 0;background:var(--ap-dark);color:#fff}
.ap-hero-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:42px;align-items:center}
.ap-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.78rem;color:var(--ap-gold);font-weight:700;margin-bottom:12px}
.ap-hero h1{margin:0 0 16px;font-size:clamp(2.1rem,4.2vw,3.2rem);line-height:1.12}
.ap-hero-desc{margin:0 0 26px;color:#D4D4D8;font-size:1.05rem}
.ap-btn{display:inline-block;padding:13px 26px;border-radius:4px;text-decoration:none;font-weight:700;font-size:.94rem}
.ap-btn-gold{background:var(--ap-gold);color:#18181B}
.ap-hero-media{border:1px solid #3F3F46;overflow:hidden;aspect-ratio:16/10;background:#27272A}
.ap-img{width:100%;height:100%;object-fit:cover;display:block}
.ap-section{padding:76px 0}
.ap-stone{background:var(--ap-stone)}
.ap-dark{background:var(--ap-dark);color:#fff}
.ap-dark .ap-head h2{color:#fff}
.ap-head{max-width:680px;margin-bottom:36px}
.ap-head h2,.ap-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.3rem)}
.ap-lead{margin:0;color:var(--ap-muted)}
.ap-rows{border-top:1px solid #E4E4E7}
.ap-row{display:flex;gap:24px;padding:24px 0;border-bottom:1px solid #E4E4E7;align-items:flex-start}
.ap-num{font-weight:800;color:var(--ap-gold);font-size:1.2rem;min-width:36px}
.ap-row h3{margin:0 0 6px;font-size:1.15rem}
.ap-row p{margin:0;color:var(--ap-muted)}
.ap-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.ap-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.ap-card{background:#fff;border:1px solid #E4E4E7}
.ap-card-media{aspect-ratio:4/3;background:#E4E4E7}
.ap-card-body{padding:22px}
.ap-card-body h3{margin:0 0 6px}
.ap-card-body p{margin:0;color:var(--ap-muted);font-size:.94rem}
.ap-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}
.ap-about-media{overflow:hidden;aspect-ratio:4/3;background:#E4E4E7}
.ap-tile{margin:0;overflow:hidden;aspect-ratio:4/3;background:#E4E4E7}
.ap-quote{margin:0;border:1px solid #3F3F46;padding:26px;background:#27272A}
.ap-quote p{margin:0 0 10px;font-family:Georgia,serif}
.ap-quote cite{font-style:normal;color:var(--ap-gold);font-weight:700;font-size:.9rem}
.ap-footer{background:#09090B;color:#E4E4E7;padding:56px 0 24px}
.ap-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #27272A}
.ap-foot-brand{font-size:1.3rem;color:#fff;margin-bottom:8px}
.ap-footer a{color:#FCD34D;text-decoration:none}
.ap-footer .ap-btn-gold{color:#18181B}
.ap-copy{text-align:center;font-size:.85rem;color:#71717A;padding-top:20px}
@media(max-width:900px){.ap-hero-grid,.ap-split,.ap-grid3,.ap-grid2{grid-template-columns:1fr}.ap-nav{display:none}.ap-menu{display:block}}
.ap-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
