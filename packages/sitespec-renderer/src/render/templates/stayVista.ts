import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="sv-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Semak Kekosongan");
    return `<section id="hero" class="sv-hero" data-section="hero"><div class="sv-container sv-hero-center"><span class="sv-eyebrow">Penginapan Butik &amp; Homestay</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}${cta ? `<a class="sv-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}<div class="sv-hero-frame">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sv-img", "sv-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="sv-card">${it.image_ref ? `<div class="sv-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "sv-img", "sv-fallback")}</div>` : ""}<div class="sv-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="sv-section${sec.type === "services" ? " sv-linen" : ""}" data-section="${sec.type}"><div class="sv-container"><div class="sv-head">${h}${d}</div><div class="sv-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="sv-section sv-linen" data-section="about"><div class="sv-container sv-split"><div class="sv-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sv-img", "sv-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="sv-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "sv-img", "sv-fallback")}</figure>`).join("");
    return `<section id="gallery" class="sv-section" data-section="gallery"><div class="sv-container"><div class="sv-head">${h}</div><div class="sv-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="sv-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="sv-section sv-linen" data-section="testimonials"><div class="sv-container"><div class="sv-head">${h}</div><div class="sv-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderStayVistaPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="sv-body">
<header class="sv-header" data-section="header"><div class="sv-container sv-nav-in"><a class="sv-brand" href="#hero">${escapeHtml(brand)}</a><nav class="sv-nav">${navLinks}</nav><details class="sv-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="sv-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="sv-footer" id="contact" data-section="contact"><div class="sv-container sv-foot-in"><div><div class="sv-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="sv-btn sv-btn-light" href="${wa}">Tempah Via WhatsApp</a>` : ""}</div></div><div class="sv-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildStayVistaCss(_t: TemplateConfig, primaryColor: string): string {
  const wood = safeHex(primaryColor, "#854D0E");
  return `:root{--sv-wood:${wood};--sv-linen:#FAF6F0;--sv-forest:#2F4F4F;--sv-muted:#57534E;--sv-white:#FFFFFF}*{box-sizing:border-box}.sv-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--sv-forest);background:var(--sv-white);line-height:1.65;overflow-x:hidden}.sv-body h1,.sv-body h2,.sv-brand,.sv-foot-brand{font-family:Georgia,serif}.sv-container{max-width:1140px;margin:0 auto;padding:0 24px}.sv-header{position:sticky;top:0;z-index:20;background:rgba(250,246,240,.94);border-bottom:1px solid #E7DFD1}.sv-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.sv-brand{font-size:1.3rem;font-weight:700;color:var(--sv-forest);text-decoration:none}.sv-nav{display:flex;gap:26px}.sv-nav a{color:var(--sv-forest);text-decoration:none}.sv-nav a[aria-current="page"],.sv-nav a:hover{color:var(--sv-wood)}.sv-menu{display:none;position:relative}.sv-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D6CCC2;border-radius:10px;display:flex}.sv-drawer{position:absolute;right:0;top:46px;background:var(--sv-linen);border:1px solid #E7DFD1;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.sv-drawer a{color:var(--sv-forest);text-decoration:none;padding:6px}.sv-hero{padding:64px 0;background:var(--sv-linen);text-align:center}.sv-hero-center{max-width:960px}.sv-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--sv-wood);font-weight:700;margin-bottom:10px}.sv-hero h1{margin:0 auto 14px;max-width:740px;font-size:clamp(2.1rem,4.5vw,3.2rem);line-height:1.15}.sv-hero p{margin:0 auto 24px;max-width:600px;color:var(--sv-muted)}.sv-btn{display:inline-block;padding:12px 26px;border-radius:8px;background:var(--sv-wood);color:#fff;text-decoration:none;font-weight:600}.sv-btn-light{background:var(--sv-linen);color:var(--sv-forest)}.sv-hero-frame{margin-top:34px;border-radius:20px;overflow:hidden;aspect-ratio:16/8.6;box-shadow:0 18px 42px rgba(47,79,79,.12)}.sv-img{width:100%;height:100%;object-fit:cover;display:block}.sv-section{padding:72px 0}.sv-linen{background:var(--sv-linen)}.sv-head{max-width:660px;margin:0 auto 36px;text-align:center}.sv-head h2,.sv-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.sv-lead{margin:0;color:var(--sv-muted)}.sv-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.sv-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.sv-card{background:#fff;border:1px solid #EAE2D6;border-radius:16px;overflow:hidden}.sv-card-img{aspect-ratio:4/3}.sv-card-body{padding:22px}.sv-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.sv-card-body p{margin:0;color:var(--sv-muted);font-size:.94rem}.sv-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.sv-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.sv-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.sv-quote{margin:0;background:#fff;border:1px solid #E7DFD1;border-radius:16px;padding:24px}.sv-quote p{margin:0 0 10px;font-family:Georgia,serif}.sv-quote cite{font-style:normal;color:var(--sv-wood);font-weight:700}.sv-footer{background:var(--sv-forest);color:#FAF6F0;padding:52px 0 24px}.sv-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #3D6262}.sv-foot-brand{font-size:1.3rem;margin-bottom:8px}.sv-footer a{color:#E7DFD1;text-decoration:none}.sv-footer .sv-btn-light{color:var(--sv-forest)}.sv-copy{text-align:center;font-size:.85rem;color:#CBD5D1;padding-top:20px}@media(max-width:900px){.sv-split,.sv-grid3,.sv-grid2{grid-template-columns:1fr}.sv-nav{display:none}.sv-menu{display:block}}.sv-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
