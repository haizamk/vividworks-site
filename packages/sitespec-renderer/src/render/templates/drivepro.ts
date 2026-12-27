import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="dp-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Sekarang");
    return `<section id="hero" class="dp-hero" data-section="hero"><div class="dp-container dp-hero-grid"><div><span class="dp-pill">Servis Kereta &amp; Detailing</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="dp-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="dp-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "dp-img", "dp-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="dp-card">${it.image_ref ? `<div class="dp-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "dp-img", "dp-fallback")}</div>` : ""}<div class="dp-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="dp-section${sec.type === "products" ? " dp-cool" : ""}" data-section="${sec.type}"><div class="dp-container"><div class="dp-head">${h}${d}</div><div class="dp-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="dp-section dp-cool" data-section="about"><div class="dp-container dp-split"><div>${h}${paras}</div><div class="dp-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "dp-img", "dp-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="dp-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "dp-img", "dp-fallback")}</figure>`).join("");
    return `<section id="gallery" class="dp-section" data-section="gallery"><div class="dp-container"><div class="dp-head">${h}</div><div class="dp-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="dp-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="dp-section dp-dark" data-section="testimonials"><div class="dp-container"><div class="dp-head">${h}</div><div class="dp-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderDriveProPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Pakej", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="dp-body">
<header class="dp-header" data-section="header"><div class="dp-container dp-nav-in"><a class="dp-brand" href="#hero">${escapeHtml(brand)}</a><nav class="dp-nav">${navLinks}</nav><details class="dp-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="dp-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="dp-footer" id="contact" data-section="contact"><div class="dp-container dp-foot-in"><div><div class="dp-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="dp-btn" href="${wa}">Tempah Slot WhatsApp</a>` : ""}</div></div><div class="dp-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildDriveProCss(_t: TemplateConfig, primaryColor: string): string {
  const cyan = safeHex(primaryColor, "#06B6D4");
  return `:root{--dp-cyan:${cyan};--dp-dark:#0F172A;--dp-cool:#F8FAFC;--dp-muted:#475569}*{box-sizing:border-box}.dp-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--dp-dark);background:#fff;line-height:1.6;overflow-x:hidden}.dp-container{max-width:1180px;margin:0 auto;padding:0 24px}.dp-header{position:sticky;top:0;z-index:20;background:rgba(15,23,42,.95);backdrop-filter:blur(8px);border-bottom:1px solid #1E293B}.dp-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.dp-brand{font-weight:800;font-size:1.15rem;color:#fff;text-decoration:none}.dp-nav{display:flex;gap:24px}.dp-nav a{color:#CBD5E1;text-decoration:none;font-weight:600}.dp-nav a[aria-current="page"],.dp-nav a:hover{color:var(--dp-cyan)}.dp-menu{display:none;position:relative}.dp-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #334155;color:#fff;border-radius:8px;display:flex}.dp-drawer{position:absolute;right:0;top:46px;background:var(--dp-dark);border:1px solid #334155;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.dp-drawer a{color:#fff;text-decoration:none;padding:6px}.dp-hero{padding:64px 0;background:linear-gradient(135deg,#0F172A 0%,#164E63 100%);color:#fff}.dp-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.dp-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(6,182,212,.2);color:#67E8F9;font-size:.8rem;font-weight:700;margin-bottom:14px}.dp-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3.1rem);line-height:1.12}.dp-hero p{margin:0 0 24px;color:#E2E8F0}.dp-btn{display:inline-block;padding:12px 24px;background:var(--dp-cyan);color:#0F172A;text-decoration:none;font-weight:800;border-radius:999px}.dp-hero-img{border-radius:20px;overflow:hidden;aspect-ratio:16/10;border:1px solid rgba(103,232,249,.3)}.dp-img{width:100%;height:100%;object-fit:cover;display:block}.dp-section{padding:72px 0}.dp-cool{background:var(--dp-cool)}.dp-dark{background:var(--dp-dark);color:#fff}.dp-dark .dp-head h2{color:#fff}.dp-head{max-width:650px;margin-bottom:32px}.mw-x{}.dp-head h2,.dp-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.dp-lead{margin:0;color:var(--dp-muted)}.dp-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.dp-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.dp-card{background:#fff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden}.dp-card-img{aspect-ratio:4/3}.dp-card-body{padding:22px}.dp-card-body h3{margin:0 0 6px}.dp-card-body p{margin:0;color:var(--dp-muted);font-size:.94rem}.dp-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.dp-about-img{border-radius:16px;overflow:hidden;aspect-ratio:4/3}.dp-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.dp-quote{margin:0;background:#1E293B;border-top:3px solid var(--dp-cyan);border-radius:14px;padding:24px}.dp-quote p{margin:0 0 10px}.dp-quote cite{font-style:normal;color:#67E8F9;font-weight:700}.dp-footer{background:#020617;color:#E2E8F0;padding:52px 0 24px}.dp-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #1E293B}.dp-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.dp-footer a{color:#67E8F9;text-decoration:none}.dp-footer .dp-btn{color:#0F172A}.dp-copy{text-align:center;font-size:.82rem;color:#94A3B8;padding-top:20px}.dp-fallback{display:flex;align-items:center;justify-content:center;background:#1E293B;color:#94A3B8;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.dp-hero-grid,.dp-split,.dp-grid3,.dp-grid2{grid-template-columns:1fr}.dp-nav{display:none}.dp-menu{display:block}}`.trim();
}
