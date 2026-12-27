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
  const d = sec.description ? `<p class="kh-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Hubungi Klinik");
    return `<section id="hero" class="kh-hero" data-section="hero">
  <div class="kh-container kh-hero-grid">
    <div class="kh-hero-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "kh-img", "kh-fallback")}</div>
    <div class="kh-hero-copy">
      <span class="kh-badge">Klinik Keluarga Mesra</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p class="kh-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
      ${cta ? `<a class="kh-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    </div>
  </div>
</section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="kh-card">
        ${it.image_ref ? `<div class="kh-card-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "kh-img", "kh-fallback")}</div>` : ""}
        <div class="kh-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    const id = sec.type === "services" ? "servis" : "produk";
    return `<section id="${id}" class="kh-section${sec.type === "products" ? " kh-mint" : ""}" data-section="${sec.type}">
  <div class="kh-container"><div class="kh-head">${h}${d}</div><div class="kh-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="kh-section" data-section="about">
  <div class="kh-container kh-split">
    <div><span class="kh-eyebrow">Penjagaan Berterusan</span>${h}${paras}</div>
    <div class="kh-about-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "kh-img", "kh-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="kh-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "kh-img", "kh-fallback")}</figure>`).join("");
    return `<section id="gallery" class="kh-section kh-mint" data-section="gallery"><div class="kh-container"><div class="kh-head">${h}</div><div class="kh-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="kh-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="kh-section" data-section="testimonials"><div class="kh-container"><div class="kh-head">${h}</div><div class="kh-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderKlinikHarmoniPageHtml(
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
<body class="kh-body">
<header class="kh-header" data-section="header">
  <div class="kh-container kh-nav-in">
    <a class="kh-brand" href="#hero">${escapeHtml(brand)}</a>
    <nav class="kh-nav">${navLinks}</nav>
    <details class="kh-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="kh-drawer">${navLinks}</div></details>
  </div>
</header>
<main>${body}</main>
<footer class="kh-footer" id="contact" data-section="contact">
  <div class="kh-container kh-foot-in">
    <div><div class="kh-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="kh-btn" href="${wa}">WhatsApp Klinik</a>` : ""}</div>
  </div>
  <div class="kh-copy">&copy; 2026 ${escapeHtml(brand)}.</div>
</footer>
</body>
</html>`;
}

export function buildKlinikHarmoniCss(_template: TemplateConfig, primaryColor: string): string {
  const mint = safeHex(primaryColor, "#10B981");
  return `
:root{--kh-mint:${mint};--kh-forest:#14532D;--kh-cream:#F8FAF8;--kh-soft:#ECFDF5;--kh-muted:#4B5563;--kh-white:#FFFFFF;}
*{box-sizing:border-box}
.kh-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--kh-forest);background:var(--kh-cream);line-height:1.6;overflow-x:hidden}
.kh-container{max-width:1160px;margin:0 auto;padding:0 24px}
.kh-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid #D1FAE5}
.kh-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px;gap:16px}
.kh-brand{font-weight:800;font-size:1.15rem;color:var(--kh-forest);text-decoration:none}
.kh-nav{display:flex;gap:24px}
.kh-nav a{color:#166534;text-decoration:none;font-weight:500}
.kh-nav a[aria-current="page"],.kh-nav a:hover{color:var(--kh-mint)}
.kh-menu{display:none;position:relative}
.kh-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #A7F3D0;border-radius:10px;display:flex}
.kh-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #D1FAE5;border-radius:14px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}
.kh-drawer a{color:var(--kh-forest);text-decoration:none;padding:6px 8px}
.kh-hero{padding:56px 0;background:var(--kh-white)}
.kh-hero-grid{display:grid;grid-template-columns:1fr 1.05fr;gap:40px;align-items:center}
.kh-hero-media{border-radius:28px;overflow:hidden;aspect-ratio:16/11;background:var(--kh-soft);box-shadow:0 16px 40px rgba(20,83,45,.1)}
.kh-img{width:100%;height:100%;object-fit:cover;display:block}
.kh-badge{display:inline-block;background:var(--kh-soft);color:#047857;padding:6px 14px;border-radius:999px;font-weight:700;font-size:.82rem;margin-bottom:14px}
.kh-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,2.9rem);line-height:1.15}
.kh-hero-desc{margin:0 0 24px;color:var(--kh-muted);font-size:1.03rem}
.kh-btn{display:inline-block;padding:12px 24px;border-radius:999px;background:var(--kh-mint);color:#fff;text-decoration:none;font-weight:600}
.kh-section{padding:72px 0}
.kh-mint{background:var(--kh-soft)}
.kh-head{max-width:650px;margin-bottom:32px}
.kh-head h2,.kh-split h2{margin:0 0 8px;font-size:clamp(1.6rem,3vw,2.15rem)}
.kh-lead{margin:0;color:var(--kh-muted)}
.kh-eyebrow{display:inline-block;color:#059669;font-weight:700;font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.kh-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.kh-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.kh-card{background:#fff;border:1px solid #D1FAE5;border-radius:22px;overflow:hidden}
.kh-card-media{aspect-ratio:4/3;background:var(--kh-soft)}
.kh-card-body{padding:22px}
.kh-card-body h3{margin:0 0 6px}
.kh-card-body p{margin:0;color:var(--kh-muted);font-size:.94rem}
.kh-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.kh-about-media{border-radius:24px;overflow:hidden;aspect-ratio:4/3;background:var(--kh-soft)}
.kh-tile{margin:0;border-radius:20px;overflow:hidden;aspect-ratio:4/3;background:#fff}
.kh-quote{margin:0;background:#fff;border:1px solid #D1FAE5;border-radius:20px;padding:24px}
.kh-quote p{margin:0 0 10px;color:#1F2937}
.kh-quote cite{font-style:normal;font-weight:700;color:#047857}
.kh-footer{background:var(--kh-forest);color:#ECFDF5;padding:52px 0 24px}
.kh-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #166534}
.kh-foot-brand{font-size:1.25rem;font-weight:800;margin-bottom:8px}
.kh-footer a{color:#A7F3D0;text-decoration:none}
.kh-footer .kh-btn{color:#fff}
.kh-copy{text-align:center;font-size:.85rem;color:#86EFAC;padding-top:20px}
@media(max-width:900px){.kh-hero-grid,.kh-split,.kh-grid3,.kh-grid2{grid-template-columns:1fr}.kh-nav{display:none}.kh-menu{display:block}}
.kh-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
