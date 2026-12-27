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
  const d = sec.description ? `<p class="pw-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Sesi");
    return `<section id="hero" class="pw-hero" data-section="hero">
  <div class="pw-container pw-hero-center">
    <span class="pw-eyebrow">Kesejahteraan Holistik</span>
    <h1>${escapeHtml(sec.heading || brand)}</h1>
    ${sec.description ? `<p class="pw-hero-desc">${escapeHtml(sec.description)}</p>` : ""}
    ${cta ? `<a class="pw-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    <div class="pw-hero-banner">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pw-img", "pw-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `
      <article class="pw-card">
        ${it.image_ref ? `<div class="pw-card-media">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pw-img", "pw-fallback")}</div>` : ""}
        <div class="pw-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>
      </article>`).join("");
    const id = sec.type === "services" ? "servis" : "produk";
    return `<section id="${id}" class="pw-section${sec.type === "services" ? " pw-sand" : ""}" data-section="${sec.type}">
  <div class="pw-container"><div class="pw-head">${h}${d}</div><div class="pw-grid3">${cards}</div></div>
</section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pw-section pw-sand" data-section="about">
  <div class="pw-container pw-split">
    <div class="pw-about-copy"><span class="pw-eyebrow">Falsafah Kami</span>${h}${paras}</div>
    <div class="pw-arch">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pw-img", "pw-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pw-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pw-img", "pw-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pw-section" data-section="gallery"><div class="pw-container"><div class="pw-head">${h}</div><div class="pw-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pw-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pw-section pw-sage-band" data-section="testimonials"><div class="pw-container"><div class="pw-head">${h}</div><div class="pw-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPureWellnessPageHtml(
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
<body class="pw-body">
<header class="pw-header" data-section="header">
  <div class="pw-container pw-nav-in">
    <a class="pw-brand" href="#hero">${escapeHtml(brand)}</a>
    <nav class="pw-nav">${navLinks}</nav>
    <details class="pw-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pw-drawer">${navLinks}</div></details>
  </div>
</header>
<main>${body}</main>
<footer class="pw-footer" id="contact" data-section="contact">
  <div class="pw-container pw-foot-in">
    <div><div class="pw-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div>
    <div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="pw-btn pw-btn-light" href="${wa}">Tempah Melalui WhatsApp</a>` : ""}</div>
  </div>
  <div class="pw-copy">&copy; 2026 ${escapeHtml(brand)}.</div>
</footer>
</body>
</html>`;
}

export function buildPureWellnessCss(_template: TemplateConfig, primaryColor: string): string {
  const sage = safeHex(primaryColor, "#4D7C6F");
  return `
:root{--pw-sage:${sage};--pw-sand:#F6F2EB;--pw-ink:#262A26;--pw-muted:#5C635C;--pw-white:#FFFFFF;}
*{box-sizing:border-box}
.pw-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pw-ink);background:var(--pw-white);line-height:1.65;overflow-x:hidden}
.pw-body h1,.pw-body h2,.pw-brand,.pw-foot-brand{font-family:Georgia,"Times New Roman",serif}
.pw-container{max-width:1140px;margin:0 auto;padding:0 24px}
.pw-header{position:sticky;top:0;z-index:20;background:rgba(246,242,235,.92);backdrop-filter:blur(8px);border-bottom:1px solid #E5DFD3}
.pw-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px;gap:16px}
.pw-brand{font-size:1.3rem;font-weight:700;letter-spacing:.02em;color:var(--pw-ink);text-decoration:none}
.pw-nav{display:flex;gap:28px}
.pw-nav a{color:var(--pw-ink);text-decoration:none;font-size:.94rem}
.pw-nav a[aria-current="page"],.pw-nav a:hover{color:var(--pw-sage)}
.pw-menu{display:none;position:relative}
.pw-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D6CEC0;border-radius:999px;display:flex}
.pw-drawer{position:absolute;right:0;top:46px;background:var(--pw-sand);border:1px solid #E5DFD3;border-radius:14px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}
.pw-drawer a{color:var(--pw-ink);text-decoration:none;padding:6px 8px}
.pw-hero{padding:64px 0 48px;background:var(--pw-sand);text-align:center}
.pw-hero-center{max-width:960px}
.pw-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--pw-sage);font-weight:700;margin-bottom:12px}
.pw-hero h1{margin:0 auto 14px;max-width:760px;font-size:clamp(2.1rem,4.5vw,3.3rem);line-height:1.15;font-weight:600}
.pw-hero-desc{margin:0 auto 24px;max-width:620px;color:var(--pw-muted);font-size:1.05rem}
.pw-btn{display:inline-block;padding:13px 28px;border-radius:999px;background:var(--pw-sage);color:#fff;text-decoration:none;font-weight:600;font-size:.94rem}
.pw-btn-light{background:var(--pw-sand);color:var(--pw-ink)}
.pw-hero-banner{margin-top:36px;border-radius:28px;overflow:hidden;aspect-ratio:16/8.2;background:#E5DFD3;box-shadow:0 20px 44px rgba(38,42,38,.1)}
.pw-img{width:100%;height:100%;object-fit:cover;display:block}
.pw-section{padding:76px 0}
.pw-sand{background:var(--pw-sand)}
.pw-sage-band{background:var(--pw-sage);color:#fff}
.pw-sage-band .pw-head h2,.pw-sage-band .pw-lead{color:#fff}
.pw-head{max-width:660px;margin:0 auto 40px;text-align:center}
.pw-head h2,.pw-about-copy h2{margin:0 0 10px;font-size:clamp(1.7rem,3vw,2.3rem);font-weight:600}
.pw-lead{color:var(--pw-muted);margin:0}
.pw-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.pw-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}
.pw-card{background:#fff;border:1px solid #EAE4D9;border-radius:22px;overflow:hidden}
.pw-card-media{aspect-ratio:4/3;background:#EAE4D9}
.pw-card-body{padding:24px}
.pw-card-body h3{margin:0 0 8px;font-family:Georgia,serif;font-size:1.2rem}
.pw-card-body p{margin:0;color:var(--pw-muted);font-size:.95rem}
.pw-split{display:grid;grid-template-columns:1fr .95fr;gap:48px;align-items:center}
.pw-arch{border-radius:999px 999px 24px 24px;overflow:hidden;aspect-ratio:4/4.3;background:#E5DFD3}
.pw-tile{margin:0;border-radius:20px;overflow:hidden;aspect-ratio:4/3;background:#EAE4D9}
.pw-quote{margin:0;background:rgba(255,255,255,.14);border-radius:20px;padding:28px}
.pw-quote p{margin:0 0 12px;font-family:Georgia,serif;font-size:1.08rem}
.pw-quote cite{font-style:normal;font-size:.9rem;opacity:.9}
.pw-footer{background:var(--pw-ink);color:#ECE8DF;padding:56px 0 24px}
.pw-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:32px;border-bottom:1px solid #3A403A}
.pw-foot-brand{font-size:1.35rem;margin-bottom:8px;color:#fff}
.pw-footer a{color:#B8D4C9;text-decoration:none}
.pw-footer .pw-btn-light{color:var(--pw-ink)}
.pw-copy{text-align:center;font-size:.85rem;color:#A5ACA5;padding-top:20px}
@media(max-width:900px){.pw-split,.pw-grid3,.pw-grid2{grid-template-columns:1fr}.pw-nav{display:none}.pw-menu{display:block}}
.pw-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
