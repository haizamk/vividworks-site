import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref,
  escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="wl-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Terokai Pakej");
    return `<section id="hero" class="wl-hero" data-section="hero">
  <div class="wl-container wl-hero-wrap">
    <div class="wl-hero-copy">
      <span class="wl-tag">Agensi Pelancongan</span>
      <h1>${escapeHtml(sec.heading || brand)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      ${cta ? `<a class="wl-btn wl-btn-coral" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a>` : ""}
    </div>
    <div class="wl-hero-media">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "wl-img", "wl-fallback")}</div>
  </div>
</section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="wl-card">${it.image_ref ? `<div class="wl-card-img">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "wl-img", "wl-fallback")}</div>` : ""}<div class="wl-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="wl-section${sec.type === "services" ? " wl-mist" : ""}" data-section="${sec.type}"><div class="wl-container"><div class="wl-head">${h}${d}</div><div class="wl-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="wl-section wl-mist" data-section="about"><div class="wl-container wl-split"><div>${h}${paras}</div><div class="wl-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "wl-img", "wl-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="wl-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "wl-img", "wl-fallback")}</figure>`).join("");
    return `<section id="gallery" class="wl-section" data-section="gallery"><div class="wl-container"><div class="wl-head">${h}</div><div class="wl-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="wl-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="wl-section wl-ocean" data-section="testimonials"><div class="wl-container"><div class="wl-head">${h}</div><div class="wl-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderWanderlustPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec);
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="wl-body">
<header class="wl-header" data-section="header"><div class="wl-container wl-nav-in"><a class="wl-brand" href="#hero">${escapeHtml(brand)}</a><nav class="wl-nav">${navLinks}</nav><details class="wl-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="wl-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="wl-footer" id="contact" data-section="contact"><div class="wl-container wl-foot-in"><div><div class="wl-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(ctx.project.primary_phone || "")}</a></p>` : ""}${wa ? `<a class="wl-btn wl-btn-coral" href="${wa}">Rancang Percutian</a>` : ""}</div></div><div class="wl-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildWanderlustCss(_t: TemplateConfig, primaryColor: string): string {
  const ocean = safeHex(primaryColor, "#0E7490");
  return `:root{--wl-ocean:${ocean};--wl-coral:#F97316;--wl-mist:#ECFEFF;--wl-ink:#083344;--wl-muted:#475569;--wl-white:#FFFFFF}*{box-sizing:border-box}.wl-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--wl-ink);background:var(--wl-white);line-height:1.6;overflow-x:hidden}.wl-container{max-width:1180px;margin:0 auto;padding:0 24px}.wl-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);border-bottom:1px solid #CFFAFE}.wl-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.wl-brand{font-weight:800;font-size:1.2rem;color:var(--wl-ocean);text-decoration:none}.wl-nav{display:flex;gap:24px}.wl-nav a{color:var(--wl-ink);text-decoration:none;font-weight:600}.wl-nav a[aria-current="page"],.wl-nav a:hover{color:var(--wl-coral)}.wl-menu{display:none;position:relative}.wl-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #A5F3FC;border-radius:10px;display:flex}.wl-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #CFFAFE;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.wl-drawer a{color:var(--wl-ink);text-decoration:none;padding:6px}.wl-hero{padding:64px 0;background:linear-gradient(135deg,#083344 0%,var(--wl-ocean) 100%);color:#fff}.wl-hero-wrap{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.wl-tag{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.16);font-size:.82rem;font-weight:700;margin-bottom:12px}.wl-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.12}.wl-hero p{margin:0 0 24px;color:#E0F2FE;font-size:1.05rem}.wl-hero-media{border-radius:24px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 24px 48px rgba(0,0,0,.25)}.wl-img{width:100%;height:100%;object-fit:cover;display:block}.wl-btn{display:inline-block;padding:12px 24px;border-radius:999px;font-weight:700;text-decoration:none}.wl-btn-coral{background:var(--wl-coral);color:#fff}.wl-section{padding:72px 0}.wl-mist{background:var(--wl-mist)}.wl-ocean{background:var(--wl-ocean);color:#fff}.wl-ocean .wl-head h2{color:#fff}.wl-head{max-width:680px;margin-bottom:32px}.wl-head h2,.wl-split h2{margin:0 0 8px;font-size:clamp(1.6rem,3vw,2.2rem)}.wl-lead{margin:0;color:var(--wl-muted)}.wl-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.wl-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.wl-card{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 24px rgba(8,51,68,.07);border:1px solid #E0F2FE}.wl-card-img{aspect-ratio:4/3}.wl-card-body{padding:22px}.wl-card-body h3{margin:0 0 6px}.wl-card-body p{margin:0;color:var(--wl-muted);font-size:.94rem}.wl-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.wl-about-img{border-radius:20px;overflow:hidden;aspect-ratio:4/3}.wl-tile{margin:0;border-radius:18px;overflow:hidden;aspect-ratio:4/3}.wl-quote{margin:0;background:rgba(255,255,255,.14);border-radius:18px;padding:24px}.wl-quote p{margin:0 0 10px}.wl-quote cite{font-style:normal;font-weight:700;color:#FED7AA}.wl-footer{background:#083344;color:#E0F2FE;padding:52px 0 24px}.wl-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #155E75}.wl-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.wl-footer a{color:#67E8F9;text-decoration:none}.wl-footer .wl-btn-coral{color:#fff}.wl-copy{text-align:center;font-size:.85rem;color:#94A3B8;padding-top:20px}@media(max-width:900px){.wl-hero-wrap,.wl-split,.wl-grid3,.wl-grid2{grid-template-columns:1fr}.wl-nav{display:none}.wl-menu{display:block}}.wl-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}
`.trim();
}
