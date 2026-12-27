import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pp-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Karya");
    return `<section id="hero" class="pp-hero" data-section="hero"><div class="pp-container pp-hero-grid"><div><span class="pp-tag">Portfolio Peribadi</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pp-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="pp-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pp-img", "pp-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="pp-card">${it.image_ref ? `<div class="pp-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "pp-img", "pp-fallback")}</div>` : ""}<div class="pp-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pp-section${sec.type === "services" ? " pp-soft" : ""}" data-section="${sec.type}"><div class="pp-container"><div class="pp-head">${h}${d}</div><div class="pp-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pp-section pp-soft" data-section="about"><div class="pp-container pp-split"><div class="pp-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pp-img", "pp-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pp-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pp-img", "pp-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pp-section" data-section="gallery"><div class="pp-container"><div class="pp-head">${h}</div><div class="pp-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pp-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pp-section" data-section="testimonials"><div class="pp-container"><div class="pp-head">${h}</div><div class="pp-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPersonalPortfolioPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Karya", services: "Servis", about: "Saya", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pp-body">
<header class="pp-header" data-section="header"><div class="pp-container pp-nav-in"><a class="pp-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pp-nav">${navLinks}</nav><details class="pp-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pp-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pp-footer" id="contact" data-section="contact"><div class="pp-container pp-foot-in"><div><div class="pp-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="pp-btn" href="${wa}">Jemput Kolaborasi</a>` : ""}</div></div><div class="pp-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPersonalPortfolioCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#0D9488");
  return `:root{--pp-c:${c};--pp-ink:#111827;--pp-soft:#F3F4F6;--pp-muted:#4B5563}*{box-sizing:border-box}.pp-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pp-ink);background:#fff;line-height:1.6;overflow-x:hidden}.pp-container{max-width:1120px;margin:0 auto;padding:0 24px}.pp-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:1px solid #E5E7EB}.pp-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.pp-brand{font-weight:800;font-size:1.15rem;color:var(--pp-ink);text-decoration:none}.pp-nav{display:flex;gap:24px}.pp-nav a{color:var(--pp-muted);text-decoration:none;font-weight:600}.pp-nav a[aria-current="page"],.pp-nav a:hover{color:var(--pp-c)}.pp-menu{display:none;position:relative}.pp-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D1D5DB;border-radius:8px;display:flex}.pp-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E5E7EB;border-radius:10px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.pp-drawer a{color:var(--pp-ink);text-decoration:none;padding:6px}.pp-hero{padding:68px 0}.pp-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.pp-tag{display:inline-block;padding:5px 12px;border-radius:999px;background:#CCFBF1;color:#0F766E;font-weight:700;font-size:.8rem;margin-bottom:12px}.pp-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.3vw,3.2rem);line-height:1.1;letter-spacing:-.02em}.pp-hero p{margin:0 0 24px;color:var(--pp-muted)}.pp-btn{display:inline-block;padding:12px 24px;background:var(--pp-ink);color:#fff;text-decoration:none;font-weight:700;border-radius:10px}.pp-hero-img{border-radius:20px;overflow:hidden;aspect-ratio:16/10}.pp-img{width:100%;height:100%;object-fit:cover;display:block}.pp-section{padding:72px 0}.pp-soft{background:var(--pp-soft)}.pp-head{max-width:650px;margin-bottom:32px}.pp-head h2,.pp-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.pp-lead{margin:0;color:var(--pp-muted)}.pp-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.pp-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.pp-card{background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E5E7EB}.pp-card-img{aspect-ratio:4/3}.pp-card-body{padding:20px}.pp-card-body h3{margin:0 0 6px}.pp-card-body p{margin:0;color:var(--pp-muted);font-size:.94rem}.pp-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.pp-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.pp-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.pp-quote{margin:0;background:var(--pp-soft);border-radius:16px;padding:24px}.pp-quote p{margin:0 0 10px}.pp-quote cite{font-style:normal;color:var(--pp-c);font-weight:700}.pp-footer{background:var(--pp-ink);color:#F3F4F6;padding:48px 0 22px}.pp-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #374151}.pp-foot-brand{font-size:1.2rem;font-weight:800;color:#fff;margin-bottom:6px}.pp-footer a{color:#5EEAD4;text-decoration:none}.pp-footer .pp-btn{background:var(--pp-c);color:#fff}.pp-copy{text-align:center;font-size:.82rem;color:#9CA3AF;padding-top:18px}.pp-fallback{display:flex;align-items:center;justify-content:center;background:#E5E7EB;color:#4B5563;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.pp-hero-grid,.pp-split,.pp-grid3,.pp-grid2{grid-template-columns:1fr}.pp-nav{display:none}.pp-menu{display:block}}`.trim();
}
