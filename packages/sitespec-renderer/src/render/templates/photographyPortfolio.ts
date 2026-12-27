import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pg-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Sesi");
    return `<section id="hero" class="pg-hero" data-section="hero"><div class="pg-container pg-hero-center"><span class="pg-eyebrow">Fotografi Editorial</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pg-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a><div class="pg-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pg-img", "pg-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pg-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pg-img", "pg-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pg-section pg-dark" data-section="gallery"><div class="pg-container"><div class="pg-head">${h}</div><div class="pg-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="pg-card">${it.image_ref ? `<div class="pg-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "pg-img", "pg-fallback")}</div>` : ""}<div class="pg-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pg-section" data-section="${sec.type}"><div class="pg-container"><div class="pg-head">${h}${d}</div><div class="pg-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pg-section pg-dark" data-section="about"><div class="pg-container pg-split"><div class="pg-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pg-img", "pg-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pg-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pg-section" data-section="testimonials"><div class="pg-container"><div class="pg-head">${h}</div><div class="pg-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPhotographyPortfolioPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Pakej", items: "Siri", about: "Jurugambar", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pg-body">
<header class="pg-header" data-section="header"><div class="pg-container pg-nav-in"><a class="pg-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pg-nav">${navLinks}</nav><details class="pg-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pg-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pg-footer" id="contact" data-section="contact"><div class="pg-container pg-foot-in"><div><div class="pg-foot-brand">${escapeHtml(brand)}</div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="pg-btn" href="${wa}">Tempah Tarikh</a>` : ""}</div><div class="pg-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPhotographyPortfolioCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#D4D4D8");
  return `:root{--pg-c:${c};--pg-bg:#0A0A0A;--pg-card:#171717;--pg-muted:#A3A3A3}*{box-sizing:border-box}.pg-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:#FAFAFA;background:var(--pg-bg);line-height:1.65;overflow-x:hidden}.pg-body h1,.pg-body h2,.pg-brand,.pg-foot-brand{font-family:Georgia,serif;font-weight:500}.pg-container{max-width:1200px;margin:0 auto;padding:0 24px}.pg-header{position:sticky;top:0;z-index:20;background:rgba(10,10,10,.92);backdrop-filter:blur(8px);border-bottom:1px solid #262626}.pg-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.pg-brand{font-size:1.25rem;color:#fff;text-decoration:none;letter-spacing:.1em;text-transform:uppercase}.pg-nav{display:flex;gap:26px}.pg-nav a{color:#A3A3A3;text-decoration:none;font-size:.9rem;letter-spacing:.04em}.pg-nav a[aria-current="page"],.pg-nav a:hover{color:#fff}.pg-menu{display:none;position:relative}.pg-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #404040;color:#fff;display:flex}.pg-drawer{position:absolute;right:0;top:46px;background:#171717;border:1px solid #404040;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.pg-drawer a{color:#fff;text-decoration:none;padding:6px}.pg-hero{padding:68px 0 48px;text-align:center}.pg-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.2em;font-size:.74rem;color:var(--pg-muted);margin-bottom:14px}.pg-hero h1{margin:0 auto 14px;max-width:780px;font-size:clamp(2.2rem,4.6vw,3.5rem);line-height:1.1}.pg-hero p{margin:0 auto 24px;max-width:580px;color:var(--pg-muted)}.pg-btn{display:inline-block;padding:12px 28px;border:1px solid #fff;background:#fff;color:#0A0A0A;text-decoration:none;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.82rem}.pg-hero-img{margin-top:38px;overflow:hidden;aspect-ratio:16/8.6;background:#171717}.pg-img{width:100%;height:100%;object-fit:cover;display:block}.pg-section{padding:76px 0}.pg-dark{background:#121212}.pg-head{max-width:650px;margin:0 auto 38px;text-align:center}.pg-head h2,.pg-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.3rem)}.pg-lead{margin:0;color:var(--pg-muted)}.pg-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.pg-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.pg-card{background:var(--pg-card);border:1px solid #262626}.pg-card-img{aspect-ratio:4/3}.pg-card-body{padding:22px}.pg-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.pg-card-body p{margin:0;color:var(--pg-muted);font-size:.93rem}.pg-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.pg-about-img{overflow:hidden;aspect-ratio:4/3}.pg-tile{margin:0;overflow:hidden;aspect-ratio:4/3}.pg-quote{margin:0;border:1px solid #262626;padding:26px}.pg-quote p{margin:0 0 10px;font-family:Georgia,serif;color:#E5E5E5}.pg-quote cite{font-style:normal;color:var(--pg-muted);letter-spacing:.08em;text-transform:uppercase;font-size:.82rem}.pg-footer{background:#050505;color:#E5E5E5;padding:52px 0 24px;border-top:1px solid #262626}.pg-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #262626}.pg-foot-brand{font-size:1.25rem;letter-spacing:.1em;text-transform:uppercase}.pg-footer a{color:#fff;text-decoration:none}.pg-footer .pg-btn{color:#0A0A0A}.pg-copy{text-align:center;font-size:.82rem;color:#737373;padding-top:18px}.pg-fallback{display:flex;align-items:center;justify-content:center;background:#262626;color:#A3A3A3;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.pg-split,.pg-grid3,.pg-grid2{grid-template-columns:1fr}.pg-nav{display:none}.pg-menu{display:block}}`.trim();
}
