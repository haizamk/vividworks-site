import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ec-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Rancang Majlis");
    return `<section id="hero" class="ec-hero" data-section="hero"><div class="ec-container ec-hero-center"><span class="ec-eyebrow">Pengurusan Majlis &amp; Acara</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="ec-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a><div class="ec-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ec-img", "ec-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="ec-card">${it.image_ref ? `<div class="ec-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "ec-img", "ec-fallback")}</div>` : ""}<div class="ec-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ec-section${sec.type === "products" ? " ec-plum" : ""}" data-section="${sec.type}"><div class="ec-container"><div class="ec-head">${h}${d}</div><div class="ec-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ec-section ec-plum" data-section="about"><div class="ec-container ec-split"><div>${h}${paras}</div><div class="ec-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ec-img", "ec-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ec-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ec-img", "ec-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ec-section" data-section="gallery"><div class="ec-container"><div class="ec-head">${h}</div><div class="ec-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ec-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ec-section" data-section="testimonials"><div class="ec-container"><div class="ec-head">${h}</div><div class="ec-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderEventCraftPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Pakej", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ec-body">
<header class="ec-header" data-section="header"><div class="ec-container ec-nav-in"><a class="ec-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ec-nav">${navLinks}</nav><details class="ec-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ec-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ec-footer" id="contact" data-section="contact"><div class="ec-container ec-foot-in"><div><div class="ec-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="ec-btn" href="${wa}">Semak Tarikh</a>` : ""}</div></div><div class="ec-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildEventCraftCss(_t: TemplateConfig, primaryColor: string): string {
  const g = safeHex(primaryColor, "#D97706");
  return `:root{--ec-gold:${g};--ec-plum:#2E1065;--ec-soft:#FAF5FF;--ec-muted:#5B526E}*{box-sizing:border-box}.ec-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ec-plum);background:#fff;line-height:1.65;overflow-x:hidden}.ec-body h1,.ec-body h2,.ec-brand,.ec-foot-brand{font-family:Georgia,serif}.ec-container{max-width:1160px;margin:0 auto;padding:0 24px}.ec-header{position:sticky;top:0;z-index:20;background:var(--ec-plum);border-bottom:1px solid #4C1D95}.ec-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.ec-brand{font-size:1.3rem;color:#FCD34D;text-decoration:none}.ec-nav{display:flex;gap:26px}.ec-nav a{color:#F3E8FF;text-decoration:none}.ec-nav a[aria-current="page"],.ec-nav a:hover{color:#FCD34D}.ec-menu{display:none;position:relative}.ec-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #6D28D9;color:#fff;border-radius:8px;display:flex}.ec-drawer{position:absolute;right:0;top:46px;background:var(--ec-plum);border:1px solid #6D28D9;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.ec-drawer a{color:#fff;text-decoration:none;padding:6px}.ec-hero{padding:64px 0;background:var(--ec-soft);text-align:center}.ec-hero-center{max-width:960px}.ec-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--ec-gold);font-weight:700;margin-bottom:12px}.ec-hero h1{margin:0 auto 14px;max-width:740px;font-size:clamp(2.1rem,4.4vw,3.2rem);line-height:1.14}.ec-hero p{margin:0 auto 24px;max-width:600px;color:var(--ec-muted)}.ec-btn{display:inline-block;padding:12px 26px;background:var(--ec-gold);color:#fff;text-decoration:none;font-weight:700;border-radius:999px}.ec-hero-img{margin-top:34px;border-radius:20px;overflow:hidden;aspect-ratio:16/8.6;box-shadow:0 18px 42px rgba(46,16,101,.16)}.ec-img{width:100%;height:100%;object-fit:cover;display:block}.ec-section{padding:72px 0}.ec-plum{background:var(--ec-plum);color:#F3E8FF}.ec-plum .ec-head h2,.ec-plum .ec-split h2{color:#fff}.ec-plum .ec-lead{color:#DDD6FE}.ec-head{max-width:650px;margin:0 auto 36px;text-align:center}.ec-head h2,.ec-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.ec-lead{margin:0;color:var(--ec-muted)}.ec-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ec-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ec-card{background:#fff;border:1px solid #EDE9FE;border-radius:16px;overflow:hidden}.ec-plum .ec-card{background:#3B0764;border-color:#5B21B6;color:#fff}.ec-card-img{aspect-ratio:4/3}.ec-card-body{padding:22px}.ec-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.ec-card-body p{margin:0;color:var(--ec-muted);font-size:.94rem}.ec-plum .ec-card-body p{color:#DDD6FE}.ec-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.ec-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.ec-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.ec-quote{margin:0;background:var(--ec-soft);border-radius:16px;padding:24px;border-left:4px solid var(--ec-gold)}.ec-quote p{margin:0 0 10px;font-family:Georgia,serif}.ec-quote cite{font-style:normal;color:var(--ec-plum);font-weight:700}.ec-footer{background:#1E0B4B;color:#F3E8FF;padding:52px 0 24px}.ec-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #4C1D95}.ec-foot-brand{font-size:1.3rem;color:#FCD34D;margin-bottom:8px}.ec-footer a{color:#FCD34D;text-decoration:none}.ec-footer .ec-btn{color:#fff}.ec-copy{text-align:center;font-size:.82rem;color:#C4B5FD;padding-top:20px}.ec-fallback{display:flex;align-items:center;justify-content:center;background:#EDE9FE;color:#4C1D95;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.ec-split,.ec-grid3,.ec-grid2{grid-template-columns:1fr}.ec-nav{display:none}.ec-menu{display:block}}`.trim();
}
