import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="mw-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Servis");
    return `<section id="hero" class="mw-hero" data-section="hero"><div class="mw-container mw-hero-grid"><div><span class="mw-tag">Bengkel &amp; Penyelenggaraan</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="mw-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="mw-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "mw-img", "mw-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="mw-card">${it.image_ref ? `<div class="mw-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "mw-img", "mw-fallback")}</div>` : ""}<div class="mw-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="mw-section${sec.type === "products" ? " mw-gray" : ""}" data-section="${sec.type}"><div class="mw-container"><div class="mw-head">${h}${d}</div><div class="mw-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="mw-section mw-gray" data-section="about"><div class="mw-container mw-split"><div class="mw-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "mw-img", "mw-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="mw-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "mw-img", "mw-fallback")}</figure>`).join("");
    return `<section id="gallery" class="mw-section" data-section="gallery"><div class="mw-container"><div class="mw-head">${h}</div><div class="mw-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="mw-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="mw-section mw-gray" data-section="testimonials"><div class="mw-container"><div class="mw-head">${h}</div><div class="mw-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderMotorWorksPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Pakej", about: "Bengkel", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="mw-body">
<header class="mw-header" data-section="header"><div class="mw-container mw-nav-in"><a class="mw-brand" href="#hero">${escapeHtml(brand)}</a><nav class="mw-nav">${navLinks}</nav><details class="mw-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="mw-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="mw-footer" id="contact" data-section="contact"><div class="mw-container mw-foot-in"><div><div class="mw-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="mw-btn" href="${wa}">WhatsApp Bengkel</a>` : ""}</div></div><div class="mw-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildMotorWorksCss(_t: TemplateConfig, primaryColor: string): string {
  const orange = safeHex(primaryColor, "#EA580C");
  return `:root{--mw-or:${orange};--mw-gun:#1F2937;--mw-gray:#F9FAFB;--mw-muted:#4B5563}*{box-sizing:border-box}.mw-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--mw-gun);background:#fff;line-height:1.6;overflow-x:hidden}.mw-container{max-width:1180px;margin:0 auto;padding:0 24px}.mw-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:2px solid var(--mw-gun)}.mw-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.mw-brand{font-weight:900;font-size:1.15rem;color:var(--mw-gun);text-decoration:none;text-transform:uppercase}.mw-nav{display:flex;gap:24px}.mw-nav a{color:var(--mw-gun);text-decoration:none;font-weight:700;font-size:.92rem}.mw-nav a[aria-current="page"],.mw-nav a:hover{color:var(--mw-or)}.mw-menu{display:none;position:relative}.mw-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D1D5DB;display:flex}.mw-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #D1D5DB;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.mw-drawer a{color:var(--mw-gun);text-decoration:none;padding:6px}.mw-hero{padding:60px 0;background:linear-gradient(135deg,#F9FAFB 0%,#FFF7ED 100%)}.mw-hero-grid{display:grid;grid-template-columns:1fr 1.08fr;gap:40px;align-items:center}.mw-tag{display:inline-block;padding:5px 12px;background:var(--mw-gun);color:#fff;font-size:.78rem;font-weight:700;text-transform:uppercase;margin-bottom:14px}.mw-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3rem);line-height:1.12;font-weight:900}.mw-hero p{margin:0 0 24px;color:var(--mw-muted)}.mw-btn{display:inline-block;padding:12px 24px;background:var(--mw-or);color:#fff;text-decoration:none;font-weight:700;border-radius:6px}.mw-hero-img{border-radius:12px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 18px 40px rgba(31,41,55,.14)}.mw-img{width:100%;height:100%;object-fit:cover;display:block}.mw-section{padding:72px 0}.mw-gray{background:var(--mw-gray)}.mw-head{max-width:650px;margin-bottom:32px}.mw-head h2,.mw-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);font-weight:800}.mw-lead{margin:0;color:var(--mw-muted)}.mw-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.mw-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.mw-card{background:#fff;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden;border-bottom:3px solid var(--mw-or)}.mw-card-img{aspect-ratio:4/3}.mw-card-body{padding:22px}.mw-card-body h3{margin:0 0 6px}.mw-card-body p{margin:0;color:var(--mw-muted);font-size:.94rem}.mw-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.mw-about-img{border-radius:10px;overflow:hidden;aspect-ratio:4/3}.mw-tile{margin:0;border-radius:10px;overflow:hidden;aspect-ratio:4/3}.mw-quote{margin:0;background:#fff;border-left:4px solid var(--mw-or);padding:24px;border-radius:8px}.mw-quote p{margin:0 0 10px}.mw-quote cite{font-style:normal;color:var(--mw-or);font-weight:700}.mw-footer{background:var(--mw-gun);color:#F3F4F6;padding:52px 0 24px}.mw-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #374151}.mw-foot-brand{font-size:1.2rem;font-weight:900;color:#fff;text-transform:uppercase;margin-bottom:8px}.mw-footer a{color:#FDBA74;text-decoration:none}.mw-footer .mw-btn{color:#fff}.mw-copy{text-align:center;font-size:.82rem;color:#9CA3AF;padding-top:20px}.mw-fallback{display:flex;align-items:center;justify-content:center;background:#E5E7EB;color:#4B5563;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.mw-hero-grid,.mw-split,.mw-grid3,.mw-grid2{grid-template-columns:1fr}.mw-nav{display:none}.mw-menu{display:block}}`.trim();
}
