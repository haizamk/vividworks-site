import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="sw-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Koleksi");
    return `<section id="hero" class="sw-hero" data-section="hero"><div class="sw-container sw-hero-grid"><div><span class="sw-eyebrow">Edisi Eksklusif</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="sw-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="sw-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sw-img", "sw-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="sw-card">${it.image_ref ? `<div class="sw-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "sw-img", "sw-fallback")}</div>` : ""}<div class="sw-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="sw-section${sec.type === "services" ? " sw-burg" : ""}" data-section="${sec.type}"><div class="sw-container"><div class="sw-head">${h}${d}</div><div class="sw-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="sw-section sw-burg" data-section="about"><div class="sw-container sw-split"><div>${h}${paras}</div><div class="sw-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "sw-img", "sw-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="sw-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "sw-img", "sw-fallback")}</figure>`).join("");
    return `<section id="gallery" class="sw-section" data-section="gallery"><div class="sw-container"><div class="sw-head">${h}</div><div class="sw-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="sw-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="sw-section" data-section="testimonials"><div class="sw-container"><div class="sw-head">${h}</div><div class="sw-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderSignatureWorksPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Karya", services: "Servis", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="sw-body">
<header class="sw-header" data-section="header"><div class="sw-container sw-nav-in"><a class="sw-brand" href="#hero">${escapeHtml(brand)}</a><nav class="sw-nav">${navLinks}</nav><details class="sw-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="sw-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="sw-footer" id="contact" data-section="contact"><div class="sw-container sw-foot-in"><div><div class="sw-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="sw-btn" href="${wa}">Pertanyaan VIP</a>` : ""}</div></div><div class="sw-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildSignatureWorksCss(_t: TemplateConfig, primaryColor: string): string {
  const g = safeHex(primaryColor, "#D4AF37");
  return `:root{--sw-gold:${g};--sw-burg:#4C0519;--sw-ivory:#FFFBF5;--sw-muted:#6B5B5E}*{box-sizing:border-box}.sw-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--sw-burg);background:var(--sw-ivory);line-height:1.65;overflow-x:hidden}.sw-body h1,.sw-body h2,.sw-brand,.sw-foot-brand{font-family:Georgia,serif}.sw-container{max-width:1160px;margin:0 auto;padding:0 24px}.sw-header{position:sticky;top:0;z-index:20;background:var(--sw-burg);border-bottom:1px solid #881337}.sw-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.sw-brand{font-size:1.3rem;color:var(--sw-gold);text-decoration:none;letter-spacing:.06em}.sw-nav{display:flex;gap:26px}.sw-nav a{color:#FFE4E6;text-decoration:none}.sw-nav a[aria-current="page"],.sw-nav a:hover{color:var(--sw-gold)}.sw-menu{display:none;position:relative}.sw-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #9F1239;color:var(--sw-gold);display:flex}.sw-drawer{position:absolute;right:0;top:46px;background:var(--sw-burg);border:1px solid #9F1239;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.sw-drawer a{color:#FFE4E6;text-decoration:none;padding:6px}.sw-hero{padding:68px 0;background:var(--sw-burg);color:#FFFBF5}.sw-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:42px;align-items:center}.sw-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.16em;font-size:.74rem;color:var(--sw-gold);margin-bottom:12px}.sw-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.3vw,3.2rem);line-height:1.14}.sw-hero p{margin:0 0 24px;color:#FECDD3}.sw-btn{display:inline-block;padding:12px 26px;background:var(--sw-gold);color:var(--sw-burg);text-decoration:none;font-weight:700;letter-spacing:.04em}.sw-hero-img{overflow:hidden;aspect-ratio:16/10;border:1px solid #9F1239}.sw-img{width:100%;height:100%;object-fit:cover;display:block}.sw-section{padding:72px 0}.sw-burg{background:var(--sw-burg);color:#FFFBF5}.sw-burg .sw-head h2,.sw-burg .sw-split h2{color:#FFFBF5}.sw-burg .sw-lead{color:#FECDD3}.sw-head{max-width:650px;margin:0 auto 36px;text-align:center}.sw-head h2,.sw-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.sw-lead{margin:0;color:var(--sw-muted)}.sw-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.sw-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.sw-card{background:#fff;border:1px solid #F3E5D8}.sw-burg .sw-card{background:#660B24;border-color:#9F1239;color:#fff}.sw-card-img{aspect-ratio:4/3}.sw-card-body{padding:22px}.sw-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.sw-card-body p{margin:0;color:var(--sw-muted);font-size:.94rem}.sw-burg .sw-card-body p{color:#FECDD3}.sw-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.sw-about-img{overflow:hidden;aspect-ratio:4/3}.sw-tile{margin:0;overflow:hidden;aspect-ratio:4/3}.sw-quote{margin:0;background:#fff;border-top:3px solid var(--sw-gold);padding:24px}.sw-quote p{margin:0 0 10px;font-family:Georgia,serif}.sw-quote cite{font-style:normal;color:var(--sw-burg);font-weight:700}.sw-footer{background:#2A030E;color:#FFE4E6;padding:52px 0 24px}.sw-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #4C0519}.sw-foot-brand{font-size:1.3rem;color:var(--sw-gold);margin-bottom:8px}.sw-footer a{color:var(--sw-gold);text-decoration:none}.sw-footer .sw-btn{color:var(--sw-burg)}.sw-copy{text-align:center;font-size:.82rem;color:#FDA4AF;padding-top:20px}.sw-fallback{display:flex;align-items:center;justify-content:center;background:#660B24;color:#FECDD3;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.sw-hero-grid,.sw-split,.sw-grid3,.sw-grid2{grid-template-columns:1fr}.sw-nav{display:none}.sw-menu{display:block}}`.trim();
}
