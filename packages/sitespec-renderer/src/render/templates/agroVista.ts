import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="av-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Hubungi Kami");
    return `<section id="hero" class="av-hero" data-section="hero"><div class="av-container av-hero-grid"><div><span class="av-tag">Pertanian Moden &amp; Agro</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="av-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="av-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "av-img", "av-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="av-card">${it.image_ref ? `<div class="av-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "av-img", "av-fallback")}</div>` : ""}<div class="av-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="av-section${sec.type === "services" ? " av-sand" : ""}" data-section="${sec.type}"><div class="av-container"><div class="av-head">${h}${d}</div><div class="av-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="av-section av-sand" data-section="about"><div class="av-container av-split"><div>${h}${paras}</div><div class="av-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "av-img", "av-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="av-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "av-img", "av-fallback")}</figure>`).join("");
    return `<section id="gallery" class="av-section" data-section="gallery"><div class="av-container"><div class="av-head">${h}</div><div class="av-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="av-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="av-section av-olive" data-section="testimonials"><div class="av-container"><div class="av-head">${h}</div><div class="av-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderAgroVistaPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Produk", services: "Servis", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="av-body">
<header class="av-header" data-section="header"><div class="av-container av-nav-in"><a class="av-brand" href="#hero">${escapeHtml(brand)}</a><nav class="av-nav">${navLinks}</nav><details class="av-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="av-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="av-footer" id="contact" data-section="contact"><div class="av-container av-foot-in"><div><div class="av-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="av-btn" href="${wa}">WhatsApp Agro</a>` : ""}</div></div><div class="av-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildAgroVistaCss(_t: TemplateConfig, primaryColor: string): string {
  const s = safeHex(primaryColor, "#65A30D");
  return `:root{--av-sage:${s};--av-olive:#365314;--av-sand:#F7F7F0;--av-muted:#4B5563}*{box-sizing:border-box}.av-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--av-olive);background:#fff;line-height:1.6;overflow-x:hidden}.av-container{max-width:1180px;margin:0 auto;padding:0 24px}.av-header{position:sticky;top:0;z-index:20;background:var(--av-olive);border-bottom:2px solid var(--av-sage)}.av-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.av-brand{font-weight:800;font-size:1.15rem;color:#fff;text-decoration:none}.av-nav{display:flex;gap:24px}.av-nav a{color:#ECFCCB;text-decoration:none;font-weight:600}.av-nav a[aria-current="page"],.av-nav a:hover{color:#BEF264}.av-menu{display:none;position:relative}.av-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #4D7C0F;color:#fff;display:flex;border-radius:8px}.av-drawer{position:absolute;right:0;top:46px;background:var(--av-olive);border:1px solid #4D7C0F;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.av-drawer a{color:#fff;text-decoration:none;padding:6px}.av-hero{padding:64px 0;background:var(--av-sand)}.av-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.av-tag{display:inline-block;padding:5px 12px;background:#ECFCCB;color:var(--av-olive);font-weight:700;font-size:.8rem;border-radius:6px;margin-bottom:12px}.av-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3rem);line-height:1.12;font-weight:800}.av-hero p{margin:0 0 24px;color:var(--av-muted)}.av-btn{display:inline-block;padding:12px 24px;background:var(--av-sage);color:#fff;text-decoration:none;font-weight:700;border-radius:8px}.av-hero-img{border-radius:16px;overflow:hidden;aspect-ratio:16/10}.av-img{width:100%;height:100%;object-fit:cover;display:block}.av-section{padding:72px 0}.av-sand{background:var(--av-sand)}.av-olive{background:var(--av-olive);color:#fff}.av-olive .av-head h2{color:#fff}.av-head{max-width:650px;margin-bottom:32px}.av-head h2,.av-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.av-lead{margin:0;color:var(--av-muted)}.av-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.av-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.av-card{background:#fff;border:1px solid #E4E7D5;border-radius:14px;overflow:hidden}.av-card-img{aspect-ratio:4/3}.av-card-body{padding:22px}.av-card-body h3{margin:0 0 6px}.av-card-body p{margin:0;color:var(--av-muted);font-size:.94rem}.av-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.av-about-img{border-radius:16px;overflow:hidden;aspect-ratio:4/3}.av-tile{margin:0;border-radius:14px;overflow:hidden;aspect-ratio:4/3}.av-quote{margin:0;background:rgba(255,255,255,.12);border-radius:14px;padding:24px}.av-quote p{margin:0 0 10px}.av-quote cite{font-style:normal;color:#BEF264;font-weight:700}.av-footer{background:#1A2E05;color:#ECFCCB;padding:52px 0 24px}.av-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #365314}.av-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.av-footer a{color:#BEF264;text-decoration:none}.av-footer .av-btn{color:#fff}.av-copy{text-align:center;font-size:.82rem;color:#A3E635;padding-top:20px}.av-fallback{display:flex;align-items:center;justify-content:center;background:#ECFCCB;color:#365314;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.av-hero-grid,.av-split,.av-grid3,.av-grid2{grid-template-columns:1fr}.av-nav{display:none}.av-menu{display:block}}`.trim();
}
