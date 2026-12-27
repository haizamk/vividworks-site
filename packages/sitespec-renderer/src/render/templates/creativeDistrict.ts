import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="cd-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Portfolio");
    return `<section id="hero" class="cd-hero" data-section="hero"><div class="cd-container cd-hero-grid"><div><span class="cd-badge">Agensi Kreatif Moden</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="cd-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="cd-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "cd-img", "cd-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="cd-card">${it.image_ref ? `<div class="cd-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "cd-img", "cd-fallback")}</div>` : ""}<div class="cd-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="cd-section${sec.type === "services" ? " cd-dark" : ""}" data-section="${sec.type}"><div class="cd-container"><div class="cd-head">${h}${d}</div><div class="cd-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="cd-section" data-section="about"><div class="cd-container cd-split"><div>${h}${paras}</div><div class="cd-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "cd-img", "cd-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="cd-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "cd-img", "cd-fallback")}</figure>`).join("");
    return `<section id="gallery" class="cd-section cd-alab" data-section="gallery"><div class="cd-container"><div class="cd-head">${h}</div><div class="cd-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="cd-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="cd-section cd-dark" data-section="testimonials"><div class="cd-container"><div class="cd-head">${h}</div><div class="cd-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderCreativeDistrictPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Projek", services: "Servis", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="cd-body">
<header class="cd-header" data-section="header"><div class="cd-container cd-nav-in"><a class="cd-brand" href="#hero">${escapeHtml(brand)}</a><nav class="cd-nav">${navLinks}</nav><details class="cd-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="cd-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="cd-footer" id="contact" data-section="contact"><div class="cd-container cd-foot-in"><div><div class="cd-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="cd-btn" href="${wa}">Mulakan Kolaborasi</a>` : ""}</div></div><div class="cd-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildCreativeDistrictCss(_t: TemplateConfig, primaryColor: string): string {
  const lime = safeHex(primaryColor, "#84CC16");
  return `:root{--cd-lime:${lime};--cd-jet:#09090B;--cd-alab:#FAFAFA;--cd-muted:#52525B}*{box-sizing:border-box}.cd-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--cd-jet);background:#fff;line-height:1.55;overflow-x:hidden}.cd-container{max-width:1200px;margin:0 auto;padding:0 24px}.cd-header{position:sticky;top:0;z-index:20;background:var(--cd-jet);border-bottom:1px solid #27272A}.cd-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.cd-brand{font-weight:900;font-size:1.15rem;color:var(--cd-lime);text-decoration:none;letter-spacing:.04em;text-transform:uppercase}.cd-nav{display:flex;gap:24px}.cd-nav a{color:#E4E4E7;text-decoration:none;font-weight:600}.cd-nav a[aria-current="page"],.cd-nav a:hover{color:var(--cd-lime)}.cd-menu{display:none;position:relative}.cd-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #3F3F46;color:#fff;display:flex}.cd-drawer{position:absolute;right:0;top:46px;background:var(--cd-jet);border:1px solid #3F3F46;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.cd-drawer a{color:#fff;text-decoration:none;padding:6px}.cd-hero{padding:68px 0;background:var(--cd-jet);color:#fff}.cd-hero-grid{display:grid;grid-template-columns:1fr 1.15fr;gap:40px;align-items:center}.cd-badge{display:inline-block;padding:5px 12px;background:var(--cd-lime);color:var(--cd-jet);font-weight:800;font-size:.76rem;text-transform:uppercase;margin-bottom:14px}.cd-hero h1{margin:0 0 14px;font-size:clamp(2.2rem,4.5vw,3.5rem);line-height:1.05;font-weight:900;letter-spacing:-.03em}.cd-hero p{margin:0 0 24px;color:#A1A1AA}.cd-btn{display:inline-block;padding:12px 26px;background:var(--cd-lime);color:var(--cd-jet);text-decoration:none;font-weight:800;text-transform:uppercase;font-size:.86rem}.cd-hero-img{aspect-ratio:16/10;overflow:hidden;border:1px solid #27272A}.cd-img{width:100%;height:100%;object-fit:cover;display:block}.cd-section{padding:72px 0}.cd-alab{background:var(--cd-alab)}.cd-dark{background:var(--cd-jet);color:#fff}.cd-dark .cd-head h2{color:#fff}.cd-dark .cd-lead{color:#A1A1AA}.cd-head{max-width:650px;margin-bottom:32px}.cd-head h2,.cd-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.3rem);font-weight:900}.cd-lead{margin:0;color:var(--cd-muted)}.cd-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.cd-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.cd-card{background:#fff;border:2px solid var(--cd-jet)}.cd-dark .cd-card{background:#18181B;border-color:#27272A;color:#fff}.cd-card-img{aspect-ratio:4/3}.cd-card-body{padding:22px}.cd-card-body h3{margin:0 0 6px}.cd-card-body p{margin:0;color:var(--cd-muted);font-size:.94rem}.cd-dark .cd-card-body p{color:#A1A1AA}.cd-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.cd-about-img{aspect-ratio:4/3;overflow:hidden}.cd-tile{margin:0;aspect-ratio:4/3;overflow:hidden}.cd-quote{margin:0;border:1px solid #3F3F46;padding:24px}.cd-quote p{margin:0 0 10px}.cd-quote cite{font-style:normal;color:var(--cd-lime);font-weight:700}.cd-footer{background:#000;color:#E4E4E7;padding:52px 0 24px}.cd-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #27272A}.cd-foot-brand{font-size:1.2rem;font-weight:900;color:var(--cd-lime);text-transform:uppercase;margin-bottom:8px}.cd-footer a{color:var(--cd-lime);text-decoration:none}.cd-footer .cd-btn{color:var(--cd-jet)}.cd-copy{text-align:center;font-size:.82rem;color:#71717A;padding-top:20px}.cd-fallback{display:flex;align-items:center;justify-content:center;background:#27272A;color:#A1A1AA;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.cd-hero-grid,.cd-split,.cd-grid3,.cd-grid2{grid-template-columns:1fr}.cd-nav{display:none}.cd-menu{display:block}}`.trim();
}
