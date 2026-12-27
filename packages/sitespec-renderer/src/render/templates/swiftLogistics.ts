import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="sl-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Minta Sebut Harga");
    return `<section id="hero" class="sl-hero" data-section="hero"><div class="sl-container sl-hero-grid"><div><span class="sl-badge">Logistik &amp; Penghantaran</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="sl-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="sl-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sl-img", "sl-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="sl-card">${it.image_ref ? `<div class="sl-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "sl-img", "sl-fallback")}</div>` : ""}<div class="sl-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="sl-section${sec.type === "products" ? " sl-ice" : ""}" data-section="${sec.type}"><div class="sl-container"><div class="sl-head">${h}${d}</div><div class="sl-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="sl-section sl-ice" data-section="about"><div class="sl-container sl-split"><div>${h}${paras}</div><div class="sl-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sl-img", "sl-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="sl-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "sl-img", "sl-fallback")}</figure>`).join("");
    return `<section id="gallery" class="sl-section" data-section="gallery"><div class="sl-container"><div class="sl-head">${h}</div><div class="sl-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="sl-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="sl-section sl-navy" data-section="testimonials"><div class="sl-container"><div class="sl-head">${h}</div><div class="sl-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderSwiftLogisticsPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Kadar", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="sl-body">
<header class="sl-header" data-section="header"><div class="sl-container sl-nav-in"><a class="sl-brand" href="#hero">${escapeHtml(brand)}</a><nav class="sl-nav">${navLinks}</nav><details class="sl-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="sl-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="sl-footer" id="contact" data-section="contact"><div class="sl-container sl-foot-in"><div><div class="sl-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="sl-btn" href="${wa}">WhatsApp Logistik</a>` : ""}</div></div><div class="sl-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildSwiftLogisticsCss(_t: TemplateConfig, primaryColor: string): string {
  const b = safeHex(primaryColor, "#0284C7");
  return `:root{--sl-b:${b};--sl-navy:#0C4A6E;--sl-ice:#F0F9FF;--sl-muted:#475569}*{box-sizing:border-box}.sl-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--sl-navy);background:#fff;line-height:1.6;overflow-x:hidden}.sl-container{max-width:1180px;margin:0 auto;padding:0 24px}.sl-header{position:sticky;top:0;z-index:20;background:var(--sl-navy);border-bottom:2px solid #F97316}.sl-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.sl-brand{font-weight:900;font-size:1.15rem;color:#fff;text-decoration:none;text-transform:uppercase}.sl-nav{display:flex;gap:24px}.sl-nav a{color:#E0F2FE;text-decoration:none;font-weight:600}.sl-nav a[aria-current="page"],.sl-nav a:hover{color:#FDBA74}.sl-menu{display:none;position:relative}.sl-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #0369A1;color:#fff;border-radius:8px;display:flex}.sl-drawer{position:absolute;right:0;top:46px;background:var(--sl-navy);border:1px solid #0369A1;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.sl-drawer a{color:#fff;text-decoration:none;padding:6px}.sl-hero{padding:64px 0;background:linear-gradient(135deg,#0C4A6E 0%,#0369A1 100%);color:#fff}.sl-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.sl-badge{display:inline-block;padding:5px 12px;background:#F97316;color:#fff;font-weight:800;font-size:.78rem;text-transform:uppercase;border-radius:4px;margin-bottom:14px}.sl-hero h1{margin:0 0 14px;font-size:clamp(2rem,4.1vw,3.1rem);line-height:1.12;font-weight:900}.sl-hero p{margin:0 0 24px;color:#E0F2FE}.sl-btn{display:inline-block;padding:12px 24px;background:#F97316;color:#fff;text-decoration:none;font-weight:800;border-radius:6px}.sl-hero-img{border-radius:14px;overflow:hidden;aspect-ratio:16/10;border:2px solid rgba(255,255,255,.2)}.sl-img{width:100%;height:100%;object-fit:cover;display:block}.sl-section{padding:72px 0}.sl-ice{background:var(--sl-ice)}.sl-navy{background:var(--sl-navy);color:#fff}.sl-navy .sl-head h2{color:#fff}.sl-head{max-width:650px;margin-bottom:32px}.sl-head h2,.sl-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);font-weight:800}.sl-lead{margin:0;color:var(--sl-muted)}.sl-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.sl-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.sl-card{background:#fff;border:1px solid #BAE6FD;border-radius:12px;overflow:hidden}.sl-card-img{aspect-ratio:4/3}.sl-card-body{padding:22px}.sl-card-body h3{margin:0 0 6px}.sl-card-body p{margin:0;color:var(--sl-muted);font-size:.94rem}.sl-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.sl-about-img{border-radius:14px;overflow:hidden;aspect-ratio:4/3}.sl-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}.sl-quote{margin:0;background:rgba(255,255,255,.12);border-radius:12px;padding:24px}.sl-quote p{margin:0 0 10px}.sl-quote cite{font-style:normal;color:#FDBA74;font-weight:700}.sl-footer{background:#082F49;color:#E0F2FE;padding:52px 0 24px}.sl-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #0C4A6E}.sl-foot-brand{font-size:1.25rem;font-weight:900;color:#fff;margin-bottom:8px}.sl-footer a{color:#7DD3FC;text-decoration:none}.sl-footer .sl-btn{color:#fff}.sl-copy{text-align:center;font-size:.82rem;color:#7DD3FC;padding-top:20px}.sl-fallback{display:flex;align-items:center;justify-content:center;background:#E0F2FE;color:#0C4A6E;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.sl-hero-grid,.sl-split,.sl-grid3,.sl-grid2{grid-template-columns:1fr}.sl-nav{display:none}.sl-menu{display:block}}`.trim();
}
