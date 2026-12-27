import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="le-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Kutipan");
    return `<section id="hero" class="le-hero" data-section="hero"><div class="le-container le-hero-grid"><div><span class="le-pill">Dobi &amp; Cucian Pantas</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="le-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="le-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "le-img", "le-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="le-card">${it.image_ref ? `<div class="le-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "le-img", "le-fallback")}</div>` : ""}<div class="le-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="le-section${sec.type === "products" ? " le-sky" : ""}" data-section="${sec.type}"><div class="le-container"><div class="le-head">${h}${d}</div><div class="le-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="le-section le-sky" data-section="about"><div class="le-container le-split"><div class="le-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "le-img", "le-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="le-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "le-img", "le-fallback")}</figure>`).join("");
    return `<section id="gallery" class="le-section" data-section="gallery"><div class="le-container"><div class="le-head">${h}</div><div class="le-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="le-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="le-section" data-section="testimonials"><div class="le-container"><div class="le-head">${h}</div><div class="le-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderLaundryExpressPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Harga", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="le-body">
<header class="le-header" data-section="header"><div class="le-container le-nav-in"><a class="le-brand" href="#hero">${escapeHtml(brand)}</a><nav class="le-nav">${navLinks}</nav><details class="le-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="le-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="le-footer" id="contact" data-section="contact"><div class="le-container le-foot-in"><div><div class="le-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="le-btn" href="${wa}">WhatsApp Dobi</a>` : ""}</div></div><div class="le-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildLaundryExpressCss(_t: TemplateConfig, primaryColor: string): string {
  const s = safeHex(primaryColor, "#0EA5E9");
  return `:root{--le-s:${s};--le-sky:#F0F9FF;--le-ink:#0369A1;--le-muted:#475569}*{box-sizing:border-box}.le-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:#0F172A;background:#fff;line-height:1.6;overflow-x:hidden}.le-container{max-width:1160px;margin:0 auto;padding:0 24px}.le-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid #E0F2FE}.le-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.le-brand{font-weight:800;font-size:1.2rem;color:var(--le-s);text-decoration:none}.le-nav{display:flex;gap:24px}.le-nav a{color:#0F172A;text-decoration:none;font-weight:600}.le-nav a[aria-current="page"],.le-nav a:hover{color:var(--le-s)}.le-menu{display:none;position:relative}.le-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #BAE6FD;border-radius:12px;display:flex}.le-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E0F2FE;border-radius:14px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.le-drawer a{color:#0F172A;text-decoration:none;padding:6px}.le-hero{padding:60px 0;background:linear-gradient(180deg,#F0F9FF 0%,#FFFFFF 100%)}.le-hero-grid{display:grid;grid-template-columns:1fr 1.08fr;gap:40px;align-items:center}.le-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#E0F2FE;color:var(--le-ink);font-weight:700;font-size:.82rem;margin-bottom:12px}.le-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3rem);line-height:1.14}.le-hero p{margin:0 0 24px;color:var(--le-muted)}.le-btn{display:inline-block;padding:12px 26px;border-radius:999px;background:var(--le-s);color:#fff;text-decoration:none;font-weight:700}.le-hero-img{border-radius:28px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 16px 38px rgba(14,165,233,.14)}.le-img{width:100%;height:100%;object-fit:cover;display:block}.le-section{padding:72px 0}.le-sky{background:var(--le-sky)}.le-head{max-width:650px;margin:0 auto 34px;text-align:center}.le-head h2,.le-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.le-lead{margin:0;color:var(--le-muted)}.le-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.le-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.le-card{background:#fff;border:1px solid #E0F2FE;border-radius:22px;overflow:hidden}.le-card-img{aspect-ratio:4/3}.le-card-body{padding:22px}.le-card-body h3{margin:0 0 6px}.le-card-body p{margin:0;color:var(--le-muted);font-size:.94rem}.le-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.le-about-img{border-radius:24px;overflow:hidden;aspect-ratio:4/3}.le-tile{margin:0;border-radius:20px;overflow:hidden;aspect-ratio:4/3}.le-quote{margin:0;background:var(--le-sky);border-radius:20px;padding:24px}.le-quote p{margin:0 0 10px}.le-quote cite{font-style:normal;color:var(--le-ink);font-weight:700}.le-footer{background:#0C4A6E;color:#E0F2FE;padding:52px 0 24px}.le-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #075985}.le-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.le-footer a{color:#7DD3FC;text-decoration:none}.le-footer .le-btn{color:#fff}.le-copy{text-align:center;font-size:.82rem;color:#BAE6FD;padding-top:20px}.le-fallback{display:flex;align-items:center;justify-content:center;background:#E0F2FE;color:#0369A1;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.le-hero-grid,.le-split,.le-grid3,.le-grid2{grid-template-columns:1fr}.le-nav{display:none}.le-menu{display:block}}`.trim();
}
