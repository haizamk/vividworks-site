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
  const d = sec.description ? `<p class="vc-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Temujanji");
    const ctaHtml = cta ? `<a class="vc-btn vc-btn-teal" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : "";
    const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
    const waHtml = wa ? `<a class="vc-btn vc-btn-outline" href="${wa}">WhatsApp Klinik</a>` : "";
    return `<section id="hero" class="vc-hero" data-section="hero">
  <div class="vc-container vc-hero-grid">
    <div class="vc-hero-copy">
      <span class="vc-pill">Klinik &amp; Kesihatan Moden</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p class="vc-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
      <div class="vc-actions">${ctaHtml}${waHtml}</div>
    </div>
    <div class="vc-hero-frame">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "vc-img", "vc-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "services") {
    const cards = (sec.items ?? []).map((it, i) => `
      <article class="vc-service-card">
        <div class="vc-service-idx">0${i + 1}</div>
        <h3>${escapeHtml(it.heading || "")}</h3>
        ${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}
      </article>`).join("");
    return `<section id="servis" class="vc-section vc-ice" data-section="services">
  <div class="vc-container"><div class="vc-head">${h}${d}</div><div class="vc-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="vc-pkg-card">
        <div class="vc-pkg-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "vc-img", "vc-fallback")}</div>
        <div class="vc-pkg-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    return `<section id="produk" class="vc-section" data-section="products">
  <div class="vc-container"><div class="vc-head">${h}${d}</div><div class="vc-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "about") {
    const media = renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "vc-img", "vc-fallback");
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="vc-section" data-section="about">
  <div class="vc-container vc-split">
    <div class="vc-about-media">${media}</div>
    <div class="vc-about-copy"><span class="vc-eyebrow">Tentang Kami</span>${h}${paras}</div>
  </div>
</section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="vc-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "vc-img", "vc-fallback")}</figure>`).join("");
    return `<section id="gallery" class="vc-section vc-ice" data-section="gallery"><div class="vc-container"><div class="vc-head">${h}</div><div class="vc-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="vc-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="vc-section" data-section="testimonials"><div class="vc-container"><div class="vc-head">${h}</div><div class="vc-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderVitalCarePageHtml(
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
<body class="vc-body">
<header class="vc-header" data-section="header">
  <div class="vc-container vc-nav-in">
    <a class="vc-brand" href="#hero"><span class="vc-dot"></span>${escapeHtml(brand)}</a>
    <nav class="vc-nav">${navLinks}</nav>
    <div class="vc-nav-right">
      ${wa ? `<a class="vc-btn vc-btn-teal vc-btn-sm" href="${wa}">Temujanji</a>` : ""}
      <details class="vc-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="vc-drawer">${navLinks}</div></details>
    </div>
  </div>
</header>
<main>${body}</main>
<footer class="vc-footer" id="contact" data-section="contact">
  <div class="vc-container vc-foot-in">
    <div><div class="vc-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="vc-btn vc-btn-teal" href="${wa}">WhatsApp Kami</a>` : ""}</div>
  </div>
  <div class="vc-copy">&copy; 2026 ${escapeHtml(brand)}. Hak Cipta Terpelihara.</div>
</footer>
</body>
</html>`;
}

export function buildVitalCareCss(_template: TemplateConfig, primaryColor: string): string {
  const accent = safeHex(primaryColor, "#0D9488");
  return `
:root{--vc-teal:${accent};--vc-slate:#0F172A;--vc-ice:#F0FDFA;--vc-line:#CCFBF1;--vc-muted:#475569;--vc-white:#FFFFFF;}
*{box-sizing:border-box}
.vc-body{margin:0;font-family:"Inter",system-ui,-apple-system,sans-serif;color:var(--vc-slate);background:var(--vc-white);line-height:1.6;overflow-x:hidden}
.vc-container{max-width:1180px;margin:0 auto;padding:0 24px}
.vc-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(10px);border-bottom:1px solid #E2E8F0}
.vc-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px;gap:16px}
.vc-brand{font-weight:800;font-size:1.1rem;color:var(--vc-slate);text-decoration:none;display:inline-flex;align-items:center;gap:10px}
.vc-dot{width:12px;height:12px;border-radius:999px;background:var(--vc-teal);display:inline-block}
.vc-nav{display:flex;gap:24px}
.vc-nav a{color:#334155;text-decoration:none;font-weight:500;font-size:.95rem}
.vc-nav a[aria-current="page"],.vc-nav a:hover{color:var(--vc-teal)}
.vc-nav-right{display:flex;align-items:center;gap:10px}
.vc-menu{display:none;position:relative}
.vc-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #CBD5E1;border-radius:8px;display:flex}
.vc-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px;box-shadow:0 12px 28px rgba(15,23,42,.12)}
.vc-drawer a{color:var(--vc-slate);text-decoration:none;padding:6px 8px;border-radius:6px}
.vc-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 22px;border-radius:10px;font-weight:600;text-decoration:none;font-size:.95rem}
.vc-btn-sm{padding:9px 16px;font-size:.875rem}
.vc-btn-teal{background:var(--vc-teal);color:#fff}
.vc-btn-outline{border:1.5px solid var(--vc-teal);color:var(--vc-teal);background:transparent}
.vc-hero{padding:64px 0;background:linear-gradient(135deg,#F0FDFA 0%,#FFFFFF 60%)}
.vc-hero-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:40px;align-items:center}
.vc-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#CCFBF1;color:#0F766E;font-weight:600;font-size:.82rem;margin-bottom:14px}
.vc-hero h1{margin:0 0 16px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.12;letter-spacing:-.02em}
.vc-hero-desc{margin:0 0 24px;color:var(--vc-muted);font-size:1.05rem}
.vc-actions{display:flex;flex-wrap:wrap;gap:12px}
.vc-hero-frame{border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,.12);aspect-ratio:16/10;background:#E2E8F0}
.vc-img{width:100%;height:100%;object-fit:cover;display:block}
.vc-section{padding:72px 0}
.vc-ice{background:var(--vc-ice)}
.vc-head{max-width:680px;margin-bottom:36px}
.vc-head h2,.vc-about-copy h2{margin:0 0 10px;font-size:clamp(1.6rem,3vw,2.2rem);line-height:1.2}
.vc-lead{color:var(--vc-muted);margin:0}
.vc-eyebrow{display:inline-block;color:var(--vc-teal);font-weight:700;font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.vc-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.vc-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.vc-service-card{background:#fff;border:1px solid var(--vc-line);border-radius:16px;padding:28px;box-shadow:0 4px 14px rgba(15,23,42,.04)}
.vc-service-idx{font-size:.82rem;font-weight:800;color:var(--vc-teal);margin-bottom:10px}
.vc-service-card h3{margin:0 0 8px;font-size:1.15rem}
.vc-service-card p{margin:0;color:var(--vc-muted);font-size:.95rem}
.vc-pkg-card{background:#fff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden}
.vc-pkg-media{aspect-ratio:4/3;background:#E2E8F0}
.vc-pkg-body{padding:20px}
.vc-pkg-body h3{margin:0 0 6px}
.vc-pkg-body p{margin:0;color:var(--vc-muted)}
.vc-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.vc-about-media{border-radius:20px;overflow:hidden;aspect-ratio:4/3;background:#E2E8F0}
.vc-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3;background:#E2E8F0}
.vc-quote{margin:0;background:var(--vc-ice);border-left:4px solid var(--vc-teal);border-radius:12px;padding:24px}
.vc-quote p{margin:0 0 12px;font-style:italic}
.vc-quote cite{font-style:normal;font-weight:700;font-size:.9rem;color:#0F766E}
.vc-footer{background:var(--vc-slate);color:#E2E8F0;padding:56px 0 24px}
.vc-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:32px;border-bottom:1px solid #1E293B}
.vc-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}
.vc-footer a{color:#5EEAD4;text-decoration:none}
.vc-footer .vc-btn-teal{color:#fff}
.vc-copy{text-align:center;font-size:.85rem;color:#94A3B8;padding-top:20px}
@media(max-width:900px){.vc-hero-grid,.vc-split,.vc-grid3,.vc-grid2{grid-template-columns:1fr}.vc-nav{display:none}.vc-menu{display:block}}
.vc-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
