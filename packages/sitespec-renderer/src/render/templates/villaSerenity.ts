import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="vs-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Villa");
    return `<section id="hero" class="vs-hero" data-section="hero"><div class="vs-container vs-hero-grid"><div><span class="vs-eyebrow">Penginapan Mewah Persendirian</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}${cta ? `<a class="vs-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}</div><div class="vs-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "vs-img", "vs-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="vs-card">${it.image_ref ? `<div class="vs-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "vs-img", "vs-fallback")}</div>` : ""}<div class="vs-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="vs-section${sec.type === "services" ? " vs-dark" : ""}" data-section="${sec.type}"><div class="vs-container"><div class="vs-head">${h}${d}</div><div class="vs-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="vs-section vs-dark" data-section="about"><div class="vs-container vs-split"><div>${h}${paras}</div><div class="vs-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "vs-img", "vs-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="vs-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "vs-img", "vs-fallback")}</figure>`).join("");
    return `<section id="gallery" class="vs-section" data-section="gallery"><div class="vs-container"><div class="vs-head">${h}</div><div class="vs-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="vs-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="vs-section vs-dark" data-section="testimonials"><div class="vs-container"><div class="vs-head">${h}</div><div class="vs-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderVillaSerenityPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="vs-body">
<header class="vs-header" data-section="header"><div class="vs-container vs-nav-in"><a class="vs-brand" href="#hero">${escapeHtml(brand)}</a><nav class="vs-nav">${navLinks}</nav><details class="vs-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="vs-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="vs-footer" id="contact" data-section="contact"><div class="vs-container vs-foot-in"><div><div class="vs-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="vs-btn" href="${wa}">Concierge WhatsApp</a>` : ""}</div></div><div class="vs-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildVillaSerenityCss(_t: TemplateConfig, primaryColor: string): string {
  const gold = safeHex(primaryColor, "#C8A97E");
  return `:root{--vs-gold:${gold};--vs-obs:#141413;--vs-ivory:#FDFBF7;--vs-muted:#6B655B}*{box-sizing:border-box}.vs-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--vs-obs);background:var(--vs-ivory);line-height:1.65;overflow-x:hidden}.vs-body h1,.vs-body h2,.vs-brand,.vs-foot-brand{font-family:Georgia,serif;letter-spacing:.02em}.vs-container{max-width:1180px;margin:0 auto;padding:0 24px}.vs-header{position:sticky;top:0;z-index:20;background:var(--vs-obs);border-bottom:1px solid #2A2926}.vs-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.vs-brand{font-size:1.3rem;color:var(--vs-gold);text-decoration:none;text-transform:uppercase;letter-spacing:.12em}.vs-nav{display:flex;gap:26px}.vs-nav a{color:#E7E2D8;text-decoration:none;font-size:.9rem;letter-spacing:.04em}.vs-nav a[aria-current="page"],.vs-nav a:hover{color:var(--vs-gold)}.vs-menu{display:none;position:relative}.sv-x{}.vs-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #3F3D38;display:flex;color:var(--vs-gold)}.vs-drawer{position:absolute;right:0;top:46px;background:var(--vs-obs);border:1px solid #3F3D38;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.vs-drawer a{color:#E7E2D8;text-decoration:none;padding:6px}.vs-hero{padding:72px 0;background:var(--vs-obs);color:var(--vs-ivory)}.vs-hero-grid{display:grid;grid-template-columns:1fr 1.15fr;gap:42px;align-items:center}.vs-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.18em;font-size:.74rem;color:var(--vs-gold);margin-bottom:14px}.vs-hero h1{margin:0 0 16px;font-size:clamp(2.1rem,4.4vw,3.3rem);line-height:1.14}.vs-hero p{margin:0 0 26px;color:#CFC9BE}.vs-btn{display:inline-block;padding:13px 28px;border:1px solid var(--vs-gold);background:var(--vs-gold);color:var(--vs-obs);text-decoration:none;font-weight:700;letter-spacing:.06em;font-size:.86rem;text-transform:uppercase}.vs-hero-img{aspect-ratio:16/10;overflow:hidden;border:1px solid #2F2E2A}.vs-img{width:100%;height:100%;object-fit:cover;display:block}.vs-section{padding:76px 0}.vs-dark{background:var(--vs-obs);color:var(--vs-ivory)}.vs-dark .vs-head h2,.vs-dark .vs-split h2{color:var(--vs-ivory)}.vs-dark .vs-lead{color:#B8B2A6}.vs-head{max-width:660px;margin:0 auto 40px;text-align:center}.vs-head h2,.vs-split h2{margin:0 0 10px;font-size:clamp(1.7rem,3vw,2.3rem)}.vs-lead{margin:0;color:var(--vs-muted)}.vs-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.vs-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.vs-card{background:#fff;border:1px solid #E9E2D4}.vs-dark .vs-card{background:#1E1D1B;border-color:#2F2E2A;color:var(--vs-ivory)}.vs-card-img{aspect-ratio:4/3}.vs-card-body{padding:24px}.vs-card-body h3{margin:0 0 8px;font-family:Georgia,serif}.vs-card-body p{margin:0;color:var(--vs-muted);font-size:.94rem}.vs-dark .vs-card-body p{color:#C5BEB1}.vs-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.vs-about-img{aspect-ratio:4/3;overflow:hidden;border:1px solid #2F2E2A}.vs-tile{margin:0;aspect-ratio:4/3;overflow:hidden}.vs-quote{margin:0;border:1px solid #3A3832;padding:28px}.vs-quote p{margin:0 0 12px;font-family:Georgia,serif;font-size:1.05rem}.vs-quote cite{font-style:normal;color:var(--vs-gold);letter-spacing:.08em;text-transform:uppercase;font-size:.82rem}.vs-footer{background:#0D0D0C;color:#E7E2D8;padding:56px 0 24px}.vs-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #262522}.vs-foot-brand{font-size:1.25rem;color:var(--vs-gold);text-transform:uppercase;letter-spacing:.1em;margin-bottom:8px}.vs-footer a{color:var(--vs-gold);text-decoration:none}.vs-footer .vs-btn{color:var(--vs-obs)}.vs-copy{text-align:center;font-size:.82rem;color:#8D877B;padding-top:20px}@media(max-width:900px){.vs-hero-grid,.vs-split,.vs-grid3,.vs-grid2{grid-template-columns:1fr}.vs-nav{display:none}.vs-menu{display:block}}.vs-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
