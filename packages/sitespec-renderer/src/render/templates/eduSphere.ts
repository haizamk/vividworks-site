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
  const d = sec.description ? `<p class="es-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Terokai Kursus");
    return `<section id="hero" class="es-hero" data-section="hero">
  <div class="es-container es-hero-grid">
    <div>
      <span class="es-tag">Platform Pembelajaran Moden</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p class="es-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
      ${cta ? `<a class="es-btn es-btn-primary" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    </div>
    <div class="es-hero-card">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "es-img", "es-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="es-course">
        ${it.image_ref ? `<div class="es-course-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "es-img", "es-fallback")}</div>` : ""}
        <div class="es-course-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    const id = sec.type === "services" ? "servis" : "produk";
    return `<section id="${id}" class="es-section${sec.type === "services" ? " es-sky" : ""}" data-section="${sec.type}">
  <div class="es-container"><div class="es-head">${h}${d}</div><div class="es-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="es-section" data-section="about">
  <div class="es-container es-split">
    <div class="es-about-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "es-img", "es-fallback")}</div>
    <div><span class="es-eyebrow">Visi Pendidikan</span>${h}${paras}</div>
  </div>
</section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="es-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "es-img", "es-fallback")}</figure>`).join("");
    return `<section id="gallery" class="es-section es-sky" data-section="gallery"><div class="es-container"><div class="es-head">${h}</div><div class="es-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="es-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="es-section" data-section="testimonials"><div class="es-container"><div class="es-head">${h}</div><div class="es-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderEduSpherePageHtml(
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
<body class="es-body">
<header class="es-header" data-section="header">
  <div class="es-container es-nav-in">
    <a class="es-brand" href="#hero">${escapeHtml(brand)}</a>
    <nav class="es-nav">${navLinks}</nav>
    <details class="es-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="es-drawer">${navLinks}</div></details>
  </div>
</header>
<main>${body}</main>
<footer class="es-footer" id="contact" data-section="contact">
  <div class="es-container es-foot-in">
    <div><div class="es-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="es-btn es-btn-primary" href="${wa}">Daftar Via WhatsApp</a>` : ""}</div>
  </div>
  <div class="es-copy">&copy; 2026 ${escapeHtml(brand)}.</div>
</footer>
</body>
</html>`;
}

export function buildEduSphereCss(_template: TemplateConfig, primaryColor: string): string {
  const blue = safeHex(primaryColor, "#2563EB");
  return `
:root{--es-blue:${blue};--es-navy:#1E293B;--es-sky:#EFF6FF;--es-muted:#475569;--es-white:#FFFFFF;}
*{box-sizing:border-box}
.es-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--es-navy);background:var(--es-white);line-height:1.6;overflow-x:hidden}
.es-container{max-width:1180px;margin:0 auto;padding:0 24px}
.es-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:1px solid #DBEAFE}
.es-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px;gap:16px}
.es-brand{font-weight:800;font-size:1.15rem;color:var(--es-blue);text-decoration:none}
.es-nav{display:flex;gap:24px}
.es-nav a{color:var(--es-navy);text-decoration:none;font-weight:500}
.es-nav a[aria-current="page"],.es-nav a:hover{color:var(--es-blue)}
.es-menu{display:none;position:relative}
.es-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #BFDBFE;border-radius:8px;display:flex}
.es-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #DBEAFE;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}
.es-drawer a{color:var(--es-navy);text-decoration:none;padding:6px 8px}
.es-hero{padding:64px 0;background:linear-gradient(180deg,#EFF6FF 0%,#FFFFFF 100%)}
.es-hero-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:40px;align-items:center}
.es-tag{display:inline-block;padding:6px 14px;border-radius:8px;background:#DBEAFE;color:#1D4ED8;font-weight:700;font-size:.82rem;margin-bottom:14px}
.es-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.12;letter-spacing:-.02em}
.es-hero-desc{margin:0 0 24px;color:var(--es-muted);font-size:1.05rem}
.es-btn{display:inline-block;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600}
.es-btn-primary{background:var(--es-blue);color:#fff}
.es-hero-card{border-radius:18px;overflow:hidden;box-shadow:0 22px 46px rgba(30,41,59,.14);aspect-ratio:16/10;background:#DBEAFE}
.es-img{width:100%;height:100%;object-fit:cover;display:block}
.es-section{padding:72px 0}
.es-sky{background:var(--es-sky)}
.es-head{max-width:680px;margin-bottom:34px}
.es-head h2,.es-split h2{margin:0 0 8px;font-size:clamp(1.6rem,3vw,2.2rem)}
.es-lead{margin:0;color:var(--es-muted)}
.es-eyebrow{display:inline-block;color:var(--es-blue);font-weight:700;font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.es-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.es-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.es-course{background:#fff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden}
.es-course-media{aspect-ratio:4/3;background:#DBEAFE}
.es-course-body{padding:22px}
.es-course-body h3{margin:0 0 6px}
.es-course-body p{margin:0;color:var(--es-muted);font-size:.94rem}
.es-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.es-about-media{border-radius:18px;overflow:hidden;aspect-ratio:4/3;background:#DBEAFE}
.es-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3;background:#fff}
.es-quote{margin:0;background:var(--es-sky);border-radius:16px;padding:24px;border-top:4px solid var(--es-blue)}
.es-quote p{margin:0 0 10px}
.es-quote cite{font-style:normal;font-weight:700;color:var(--es-blue)}
.es-footer{background:var(--es-navy);color:#E2E8F0;padding:56px 0 24px}
.es-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #334155}
.es-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}
.es-footer a{color:#93C5FD;text-decoration:none}
.es-footer .es-btn-primary{color:#fff}
.es-copy{text-align:center;font-size:.85rem;color:#94A3B8;padding-top:20px}
@media(max-width:900px){.es-hero-grid,.es-split,.es-grid3,.es-grid2{grid-template-columns:1fr}.es-nav{display:none}.es-menu{display:block}}
.es-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
