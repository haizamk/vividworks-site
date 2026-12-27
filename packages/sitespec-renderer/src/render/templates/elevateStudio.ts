import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="el-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Terokai Studio");
    return `<section id="hero" class="el-hero" data-section="hero"><div class="el-container el-hero-grid"><div><span class="el-eyebrow">Studio Butik</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="el-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="el-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "el-img", "el-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="el-card">${it.image_ref ? `<div class="el-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "el-img", "el-fallback")}</div>` : ""}<div class="el-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="el-section${sec.type === "products" ? " el-linen" : ""}" data-section="${sec.type}"><div class="el-container"><div class="el-head">${h}${d}</div><div class="el-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="el-section el-linen" data-section="about"><div class="el-container el-split"><div class="el-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "el-img", "el-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="el-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "el-img", "el-fallback")}</figure>`).join("");
    return `<section id="gallery" class="el-section" data-section="gallery"><div class="el-container"><div class="el-head">${h}</div><div class="el-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="el-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="el-section el-linen" data-section="testimonials"><div class="el-container"><div class="el-head">${h}</div><div class="el-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderElevateStudioPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Karya", about: "Studio", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="el-body">
<header class="el-header" data-section="header"><div class="el-container el-nav-in"><a class="el-brand" href="#hero">${escapeHtml(brand)}</a><nav class="el-nav">${navLinks}</nav><details class="el-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="el-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="el-footer" id="contact" data-section="contact"><div class="el-container el-foot-in"><div><div class="el-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="el-btn" href="${wa}">WhatsApp Studio</a>` : ""}</div></div><div class="el-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildElevateStudioCss(_t: TemplateConfig, primaryColor: string): string {
  const b = safeHex(primaryColor, "#B45309");
  return `:root{--el-b:${b};--el-dark:#18181B;--el-linen:#FAFAF8;--el-muted:#52525B}*{box-sizing:border-box}.el-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--el-dark);background:#fff;line-height:1.65;overflow-x:hidden}.el-body h1,.el-body h2,.el-brand,.el-foot-brand{font-family:Georgia,serif}.el-container{max-width:1160px;margin:0 auto;padding:0 24px}.el-header{position:sticky;top:0;z-index:20;background:rgba(250,250,248,.95);border-bottom:1px solid #E4E4E7}.el-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.el-brand{font-size:1.3rem;font-weight:700;color:var(--el-dark);text-decoration:none}.el-nav{display:flex;gap:26px}.el-nav a{color:var(--el-dark);text-decoration:none}.el-nav a[aria-current="page"],.el-nav a:hover{color:var(--el-b)}.el-menu{display:none;position:relative}.el-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D4D4D8;display:flex}.el-drawer{position:absolute;right:0;top:46px;background:var(--el-linen);border:1px solid #E4E4E7;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.el-drawer a{color:var(--el-dark);text-decoration:none;padding:6px}.el-hero{padding:68px 0;background:var(--el-linen)}.el-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:42px;align-items:center}.el-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--el-b);font-weight:700;margin-bottom:12px}.el-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.3vw,3.2rem);line-height:1.12}.el-hero p{margin:0 0 24px;color:var(--el-muted)}.el-btn{display:inline-block;padding:12px 26px;background:var(--el-dark);color:#fff;text-decoration:none;font-weight:600}.el-hero-img{overflow:hidden;aspect-ratio:16/10}.el-img{width:100%;height:100%;object-fit:cover;display:block}.el-section{padding:72px 0}.el-linen{background:var(--el-linen)}.el-head{max-width:650px;margin-bottom:32px}.el-head h2,.el-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.el-lead{margin:0;color:var(--el-muted)}.el-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.el-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.el-card{background:#fff;border:1px solid #E4E4E7}.el-card-img{aspect-ratio:4/3}.el-card-body{padding:22px}.el-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.el-card-body p{margin:0;color:var(--el-muted);font-size:.94rem}.el-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.el-about-img{overflow:hidden;aspect-ratio:4/3}.el-tile{margin:0;overflow:hidden;aspect-ratio:4/3}.el-quote{margin:0;background:#fff;border-left:3px solid var(--el-b);padding:24px}.el-quote p{margin:0 0 10px;font-family:Georgia,serif}.el-quote cite{font-style:normal;color:var(--el-b);font-weight:700}.el-footer{background:var(--el-dark);color:#FAFAF8;padding:52px 0 24px}.el-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #3F3F46}.el-foot-brand{font-size:1.3rem;margin-bottom:8px}.el-footer a{color:#FCD34D;text-decoration:none}.el-footer .el-btn{background:var(--el-b);color:#fff}.el-copy{text-align:center;font-size:.82rem;color:#A1A1AA;padding-top:20px}.el-fallback{display:flex;align-items:center;justify-content:center;background:#E4E4E7;color:#52525B;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.el-hero-grid,.el-split,.el-grid3,.el-grid2{grid-template-columns:1fr}.el-nav{display:none}.el-menu{display:block}}`.trim();
}
