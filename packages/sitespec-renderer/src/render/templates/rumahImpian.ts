import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ri-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Reka Rumah Anda");
    return `<section id="hero" class="ri-hero" data-section="hero"><div class="ri-container ri-hero-grid"><div><span class="ri-eyebrow">Hiasan Dalaman &amp; Kediaman</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}${cta ? `<a class="ri-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}</div><div class="ri-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ri-img", "ri-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="ri-card">${it.image_ref ? `<div class="ri-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ri-img", "ri-fallback")}</div>` : ""}<div class="ri-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ri-section${sec.type === "services" ? " ri-alab" : ""}" data-section="${sec.type}"><div class="ri-container"><div class="ri-head">${h}${d}</div><div class="ri-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ri-section ri-alab" data-section="about"><div class="ri-container ri-split"><div>${h}${paras}</div><div class="ri-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ri-img", "ri-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ri-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ri-img", "ri-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ri-section" data-section="gallery"><div class="ri-container"><div class="ri-head">${h}</div><div class="ri-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ri-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ri-section ri-alab" data-section="testimonials"><div class="ri-container"><div class="ri-head">${h}</div><div class="ri-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderRumahImpianPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ri-body">
<header class="ri-header" data-section="header"><div class="ri-container ri-nav-in"><a class="ri-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ri-nav">${navLinks}</nav><details class="ri-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ri-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ri-footer" id="contact" data-section="contact"><div class="ri-container ri-foot-in"><div><div class="ri-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="ri-btn" href="${wa}">WhatsApp Pereka</a>` : ""}</div></div><div class="ri-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildRumahImpianCss(_t: TemplateConfig, primaryColor: string): string {
  const terra = safeHex(primaryColor, "#B45309");
  return `:root{--ri-terra:${terra};--ri-alab:#FBF9F5;--ri-esp:#292524;--ri-muted:#57534E}*{box-sizing:border-box}.ri-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ri-esp);background:#fff;line-height:1.65;overflow-x:hidden}.ri-body h1,.ri-body h2,.ri-brand,.ri-foot-brand{font-family:Georgia,serif}.ri-container{max-width:1160px;margin:0 auto;padding:0 24px}.ri-header{position:sticky;top:0;z-index:20;background:rgba(251,249,245,.95);border-bottom:1px solid #EAE2D7}.ri-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.ri-brand{font-size:1.3rem;font-weight:700;color:var(--ri-esp);text-decoration:none}.ri-nav{display:flex;gap:26px}.ri-nav a{color:var(--ri-esp);text-decoration:none}.ri-nav a[aria-current="page"],.ri-nav a:hover{color:var(--ri-terra)}.ri-menu{display:none;position:relative}.ri-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D6CFC4;border-radius:8px;display:flex}.ri-drawer{position:absolute;right:0;top:46px;background:var(--ri-alab);border:1px solid #EAE2D7;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.ri-drawer a{color:var(--ri-esp);text-decoration:none;padding:6px}.ri-hero{padding:64px 0;background:var(--ri-alab)}.ri-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:42px;align-items:center}.ri-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--ri-terra);font-weight:700;margin-bottom:10px}.ri-hero h1{margin:0 0 14px;font-size:clamp(2rem,4.2vw,3.1rem);line-height:1.15}.ri-hero p{margin:0 0 24px;color:var(--ri-muted)}.ri-btn{display:inline-block;padding:12px 26px;background:var(--ri-terra);color:#fff;text-decoration:none;font-weight:600;border-radius:6px}.ri-hero-img{border-radius:18px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 18px 42px rgba(41,37,36,.12)}.ri-img{width:100%;height:100%;object-fit:cover;display:block}.ri-section{padding:72px 0}.ri-alab{background:var(--ri-alab)}.ri-head{max-width:650px;margin-bottom:34px}.ri-head h2,.ri-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.2rem)}.ri-lead{margin:0;color:var(--ri-muted)}.ri-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ri-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ri-card{background:#fff;border:1px solid #EAE2D7;border-radius:12px;overflow:hidden}.ri-card-img{aspect-ratio:4/3}.ri-card-body{padding:22px}.ri-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.ri-card-body p{margin:0;color:var(--ri-muted);font-size:.94rem}.ri-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.ri-about-img{border-radius:16px;overflow:hidden;aspect-ratio:4/3}.ri-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}.ri-quote{margin:0;background:#fff;border-left:4px solid var(--ri-terra);border-radius:10px;padding:24px}.ri-quote p{margin:0 0 10px;font-family:Georgia,serif}.ri-quote cite{font-style:normal;color:var(--ri-terra);font-weight:700}.ri-footer{background:var(--ri-esp);color:#FBF9F5;padding:52px 0 24px}.ri-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #44403C}.ri-foot-brand{font-size:1.3rem;margin-bottom:8px}.ri-footer a{color:#FCD34D;text-decoration:none}.ri-footer .ri-btn{color:#fff}.ri-copy{text-align:center;font-size:.85rem;color:#A8A29E;padding-top:20px}@media(max-width:900px){.ri-hero-grid,.ri-split,.ri-grid3,.ri-grid2{grid-template-columns:1fr}.ri-nav{display:none}.ri-menu{display:block}}.ri-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
