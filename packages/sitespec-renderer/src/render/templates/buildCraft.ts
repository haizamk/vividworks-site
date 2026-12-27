import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="bc-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Dapatkan Sebut Harga");
    return `<section id="hero" class="bc-hero" data-section="hero"><div class="bc-container bc-hero-grid"><div><span class="bc-badge">Kontraktor &amp; Renovasi</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}${cta ? `<a class="bc-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}</div><div class="bc-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "bc-img", "bc-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="bc-card">${it.image_ref ? `<div class="bc-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "bc-img", "bc-fallback")}</div>` : ""}<div class="bc-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="bc-section${sec.type === "products" ? " bc-mist" : ""}" data-section="${sec.type}"><div class="bc-container"><div class="bc-head">${h}${d}</div><div class="bc-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="bc-section bc-mist" data-section="about"><div class="bc-container bc-split"><div class="bc-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "bc-img", "bc-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="bc-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "bc-img", "bc-fallback")}</figure>`).join("");
    return `<section id="gallery" class="bc-section" data-section="gallery"><div class="bc-container"><div class="bc-head">${h}</div><div class="bc-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="bc-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="bc-section bc-steel" data-section="testimonials"><div class="bc-container"><div class="bc-head">${h}</div><div class="bc-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderBuildCraftPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="bc-body">
<header class="bc-header" data-section="header"><div class="bc-container bc-nav-in"><a class="bc-brand" href="#hero">${escapeHtml(brand)}</a><nav class="bc-nav">${navLinks}</nav><details class="bc-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="bc-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="bc-footer" id="contact" data-section="contact"><div class="bc-container bc-foot-in"><div><div class="bc-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="bc-btn" href="${wa}">WhatsApp Kontraktor</a>` : ""}</div></div><div class="bc-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildBuildCraftCss(_t: TemplateConfig, primaryColor: string): string {
  const amber = safeHex(primaryColor, "#EAB308");
  return `:root{--bc-amber:${amber};--bc-steel:#1E293B;--bc-mist:#F8FAFC;--bc-muted:#475569}*{box-sizing:border-box}.bc-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--bc-steel);background:#fff;line-height:1.6;overflow-x:hidden}.bc-container{max-width:1180px;margin:0 auto;padding:0 24px}.bc-header{position:sticky;top:0;z-index:20;background:var(--bc-steel);border-bottom:3px solid var(--bc-amber)}.bc-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.bc-brand{font-weight:900;font-size:1.15rem;text-transform:uppercase;letter-spacing:.06em;color:#fff;text-decoration:none}.bc-nav{display:flex;gap:24px}.bc-nav a{color:#E2E8F0;text-decoration:none;font-weight:600;font-size:.92rem}.bc-nav a[aria-current="page"],.bc-nav a:hover{color:var(--bc-amber)}.bc-menu{display:none;position:relative}.bc-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #475569;color:#fff;display:flex}.bc-drawer{position:absolute;right:0;top:46px;background:var(--bc-steel);border:1px solid #475569;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.bc-drawer a{color:#fff;text-decoration:none;padding:6px}.bc-hero{padding:64px 0;background:var(--bc-steel);color:#fff}.bc-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.bc-badge{display:inline-block;padding:6px 12px;background:var(--bc-amber);color:#0F172A;font-weight:800;font-size:.78rem;text-transform:uppercase;margin-bottom:14px}.bc-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.12;font-weight:900}.bc-hero p{margin:0 0 24px;color:#CBD5E1}.bc-btn{display:inline-block;padding:12px 24px;background:var(--bc-amber);color:#0F172A;text-decoration:none;font-weight:800;text-transform:uppercase;font-size:.86rem}.bc-hero-img{aspect-ratio:16/10;overflow:hidden;border:2px solid #334155}.bc-img{width:100%;height:100%;object-fit:cover;display:block}.bc-section{padding:72px 0}.bc-mist{background:var(--bc-mist)}.bc-steel{background:var(--bc-steel);color:#fff}.bc-steel .bc-head h2{color:#fff}.bc-head{max-width:660px;margin-bottom:32px}.bc-head h2,.bc-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);font-weight:800}.bc-lead{margin:0;color:var(--bc-muted)}.bc-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.bc-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.bc-card{background:#fff;border:1px solid #CBD5E1;border-top:4px solid var(--bc-amber)}.bc-card-img{aspect-ratio:4/3}.bc-card-body{padding:22px}.bc-card-body h3{margin:0 0 6px}.bc-card-body p{margin:0;color:var(--bc-muted);font-size:.94rem}.bc-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.bc-about-img{aspect-ratio:4/3;overflow:hidden;border:2px solid #CBD5E1}.bc-tile{margin:0;aspect-ratio:4/3;overflow:hidden}.bc-quote{margin:0;background:#334155;padding:24px;border-left:4px solid var(--bc-amber)}.bc-quote p{margin:0 0 10px}.bc-quote cite{font-style:normal;color:var(--bc-amber);font-weight:700}.bc-footer{background:#0F172A;color:#E2E8F0;padding:52px 0 24px}.bc-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #1E293B}.bc-foot-brand{font-size:1.25rem;font-weight:900;color:#fff;text-transform:uppercase;margin-bottom:8px}.bc-footer a{color:#FDE047;text-decoration:none}.bc-footer .bc-btn{color:#0F172A}.bc-copy{text-align:center;font-size:.82rem;color:#94A3B8;padding-top:20px}@media(max-width:900px){.bc-hero-grid,.bc-split,.bc-grid3,.bc-grid2{grid-template-columns:1fr}.bc-nav{display:none}.bc-menu{display:block}}.bc-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
