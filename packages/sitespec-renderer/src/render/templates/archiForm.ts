import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="af-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Projek");
    return `<section id="hero" class="af-hero" data-section="hero"><div class="af-container af-hero-grid"><div><span class="af-eyebrow">Studio Arkitek</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}${cta ? `<a class="af-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}</div><div class="af-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "af-img", "af-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it, i) => `<article class="af-card">${it.image_ref ? `<div class="af-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "af-img", "af-fallback")}</div>` : ""}<div class="af-card-body"><span class="af-idx">0${i + 1}</span><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="af-section${sec.type === "products" ? " af-chalk" : ""}" data-section="${sec.type}"><div class="af-container"><div class="af-head">${h}${d}</div><div class="af-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="af-section af-chalk" data-section="about"><div class="af-container af-split"><div class="af-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "af-img", "af-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="af-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "af-img", "af-fallback")}</figure>`).join("");
    return `<section id="gallery" class="af-section" data-section="gallery"><div class="af-container"><div class="af-head">${h}</div><div class="af-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="af-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="af-section af-chalk" data-section="testimonials"><div class="af-container"><div class="af-head">${h}</div><div class="af-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderArchiFormPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="af-body">
<header class="af-header" data-section="header"><div class="af-container af-nav-in"><a class="af-brand" href="#hero">${escapeHtml(brand)}</a><nav class="af-nav">${navLinks}</nav><details class="af-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="af-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="af-footer" id="contact" data-section="contact"><div class="af-container af-foot-in"><div><div class="af-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="af-btn af-btn-blue" href="${wa}">Konsultasi Projek</a>` : ""}</div></div><div class="af-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildArchiFormCss(_t: TemplateConfig, primaryColor: string): string {
  const blue = safeHex(primaryColor, "#3B82F6");
  return `:root{--af-blue:${blue};--af-ink:#27272A;--af-chalk:#FAFAFA;--af-line:#E4E4E7;--af-muted:#52525B}*{box-sizing:border-box}.af-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--af-ink);background:#fff;line-height:1.55;overflow-x:hidden}.af-container{max-width:1200px;margin:0 auto;padding:0 24px}.af-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid var(--af-line)}.af-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:68px}.af-brand{font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--af-ink);text-decoration:none}.af-nav{display:flex;gap:28px}.af-nav a{color:var(--af-ink);text-decoration:none;font-size:.9rem;font-weight:500}.af-nav a[aria-current="page"],.af-nav a:hover{color:var(--af-blue)}.af-menu{display:none;position:relative}.af-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid var(--af-line);display:flex}.af-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid var(--af-line);padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.af-drawer a{color:var(--af-ink);text-decoration:none;padding:6px}.af-hero{padding:64px 0;border-bottom:1px solid var(--af-line)}.af-hero-grid{display:grid;grid-template-columns:.95fr 1.15fr;gap:40px;align-items:center}.af-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.16em;font-size:.75rem;color:var(--af-blue);font-weight:700;margin-bottom:12px}.af-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.2vw,3.3rem);line-height:1.08;letter-spacing:-.03em}.af-hero p{margin:0 0 24px;color:var(--af-muted)}.af-btn{display:inline-block;padding:12px 24px;background:var(--af-ink);color:#fff;text-decoration:none;font-weight:600;font-size:.9rem}.af-btn-blue{background:var(--af-blue)}.af-hero-img{aspect-ratio:16/10;background:var(--af-chalk);overflow:hidden}.af-img{width:100%;height:100%;object-fit:cover;display:block}.af-section{padding:72px 0}.af-chalk{background:var(--af-chalk)}.af-head{max-width:660px;margin-bottom:34px}.af-head h2,.af-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);letter-spacing:-.02em}.af-lead{margin:0;color:var(--af-muted)}.af-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--af-line);border:1px solid var(--af-line)}.af-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.af-card{background:#fff}.af-card-img{aspect-ratio:4/3}.af-card-body{padding:26px}.af-idx{font-size:.78rem;font-weight:700;color:var(--af-blue);display:block;margin-bottom:8px}.af-card-body h3{margin:0 0 8px}.af-card-body p{margin:0;color:var(--af-muted);font-size:.93rem}.af-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.af-about-img{aspect-ratio:4/3;overflow:hidden}.af-tile{margin:0;aspect-ratio:4/3;background:#fff;overflow:hidden}.af-quote{margin:0;background:#fff;border-left:3px solid var(--af-blue);padding:24px}.af-quote p{margin:0 0 10px}.af-quote cite{font-style:normal;font-weight:700;font-size:.88rem}.af-footer{background:var(--af-ink);color:#E4E4E7;padding:52px 0 24px}.af-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #3F3F46}.af-foot-brand{font-size:1.15rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#fff;margin-bottom:8px}.af-footer a{color:#93C5FD;text-decoration:none}.af-footer .af-btn-blue{color:#fff}.af-copy{text-align:center;font-size:.82rem;color:#A1A1AA;padding-top:20px}@media(max-width:900px){.af-hero-grid,.af-split,.af-grid3,.af-grid2{grid-template-columns:1fr}.af-nav{display:none}.af-menu{display:block}}.af-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
