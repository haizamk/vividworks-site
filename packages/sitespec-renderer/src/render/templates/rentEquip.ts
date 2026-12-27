import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="re-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Sewa Peralatan");
    return `<section id="hero" class="re-hero" data-section="hero"><div class="re-container re-hero-grid"><div><span class="re-badge">Sewaan Alatan &amp; Jentera</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="re-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="re-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "re-img", "re-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="re-card">${it.image_ref ? `<div class="re-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "re-img", "re-fallback")}</div>` : ""}<div class="re-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="re-section${sec.type === "services" ? " re-gray" : ""}" data-section="${sec.type}"><div class="re-container"><div class="re-head">${h}${d}</div><div class="re-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="re-section re-gray" data-section="about"><div class="re-container re-split"><div>${h}${paras}</div><div class="re-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "re-img", "re-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="re-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "re-img", "re-fallback")}</figure>`).join("");
    return `<section id="gallery" class="re-section" data-section="gallery"><div class="re-container"><div class="re-head">${h}</div><div class="re-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="re-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="re-section re-dark" data-section="testimonials"><div class="re-container"><div class="re-head">${h}</div><div class="re-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderRentEquipPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Inventori", services: "Terma", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="re-body">
<header class="re-header" data-section="header"><div class="re-container re-nav-in"><a class="re-brand" href="#hero">${escapeHtml(brand)}</a><nav class="re-nav">${navLinks}</nav><details class="re-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="re-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="re-footer" id="contact" data-section="contact"><div class="re-container re-foot-in"><div><div class="re-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="re-btn" href="${wa}">Semak Ketersediaan</a>` : ""}</div></div><div class="re-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildRentEquipCss(_t: TemplateConfig, primaryColor: string): string {
  const y = safeHex(primaryColor, "#FACC15");
  return `:root{--re-y:${y};--re-dark:#18181B;--re-gray:#F4F4F5;--re-muted:#52525B}*{box-sizing:border-box}.re-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--re-dark);background:#fff;line-height:1.55;overflow-x:hidden}.re-container{max-width:1180px;margin:0 auto;padding:0 24px}.re-header{position:sticky;top:0;z-index:20;background:var(--re-dark);border-bottom:3px solid var(--re-y)}.re-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.re-brand{font-weight:900;font-size:1.15rem;color:var(--re-y);text-decoration:none;text-transform:uppercase}.re-nav{display:flex;gap:24px}.re-nav a{color:#E4E4E7;text-decoration:none;font-weight:700}.re-nav a[aria-current="page"],.re-nav a:hover{color:var(--re-y)}.re-menu{display:none;position:relative}.re-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #3F3F46;color:#fff;display:flex}.re-drawer{position:absolute;right:0;top:46px;background:var(--re-dark);border:1px solid #3F3F46;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.re-drawer a{color:#fff;text-decoration:none;padding:6px}.re-hero{padding:64px 0;background:var(--re-gray)}.re-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.re-badge{display:inline-block;padding:5px 12px;background:var(--re-dark);color:var(--re-y);font-weight:800;font-size:.78rem;text-transform:uppercase;margin-bottom:14px}.re-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.1;font-weight:900}.re-hero p{margin:0 0 24px;color:var(--re-muted)}.re-btn{display:inline-block;padding:12px 24px;background:var(--re-y);color:var(--re-dark);text-decoration:none;font-weight:900;text-transform:uppercase;font-size:.86rem}.re-hero-img{overflow:hidden;aspect-ratio:16/10;border:2px solid var(--re-dark)}.re-img{width:100%;height:100%;object-fit:cover;display:block}.re-section{padding:72px 0}.re-gray{background:var(--re-gray)}.re-dark{background:var(--re-dark);color:#fff}.re-dark .re-head h2{color:#fff}.re-head{max-width:650px;margin-bottom:32px}.re-head h2,.re-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);font-weight:900}.re-lead{margin:0;color:var(--re-muted)}.re-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.re-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.re-card{background:#fff;border:1px solid #D4D4D8;border-left:4px solid var(--re-dark)}.re-card-img{aspect-ratio:4/3}.re-card-body{padding:22px}.re-card-body h3{margin:0 0 6px}.re-card-body p{margin:0;color:var(--re-muted);font-size:.94rem}.re-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.re-about-img{overflow:hidden;aspect-ratio:4/3;border:2px solid var(--re-dark)}.re-tile{margin:0;overflow:hidden;aspect-ratio:4/3}.re-quote{margin:0;background:#27272A;border-left:4px solid var(--re-y);padding:24px}.re-quote p{margin:0 0 10px}.re-quote cite{font-style:normal;color:var(--re-y);font-weight:700}.re-footer{background:#09090B;color:#E4E4E7;padding:52px 0 24px}.re-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #27272A}.re-foot-brand{font-size:1.25rem;font-weight:900;color:var(--re-y);margin-bottom:8px}.re-footer a{color:var(--re-y);text-decoration:none}.re-footer .re-btn{color:var(--re-dark)}.re-copy{text-align:center;font-size:.82rem;color:#71717A;padding-top:20px}.re-fallback{display:flex;align-items:center;justify-content:center;background:#E4E4E7;color:#3F3F46;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.re-hero-grid,.re-split,.re-grid3,.re-grid2{grid-template-columns:1fr}.re-nav{display:none}.re-menu{display:block}}`.trim();
}
