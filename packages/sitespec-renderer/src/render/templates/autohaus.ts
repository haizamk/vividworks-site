import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ah-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Inventori");
    return `<section id="hero" class="ah-hero" data-section="hero"><div class="ah-container ah-hero-grid"><div><span class="ah-tag">Showroom Automotif</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="ah-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="ah-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ah-img", "ah-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="ah-card">${it.image_ref ? `<div class="ah-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "ah-img", "ah-fallback")}</div>` : ""}<div class="ah-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ah-section${sec.type === "services" ? " ah-light" : ""}" data-section="${sec.type}"><div class="ah-container"><div class="ah-head">${h}${d}</div><div class="ah-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ah-section ah-light" data-section="about"><div class="ah-container ah-split"><div>${h}${paras}</div><div class="ah-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ah-img", "ah-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ah-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ah-img", "ah-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ah-section" data-section="gallery"><div class="ah-container"><div class="ah-head">${h}</div><div class="ah-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ah-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ah-section ah-dark" data-section="testimonials"><div class="ah-container"><div class="ah-head">${h}</div><div class="ah-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderAutohausPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Model", services: "Servis", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ah-body">
<header class="ah-header" data-section="header"><div class="ah-container ah-nav-in"><a class="ah-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ah-nav">${navLinks}</nav><details class="ah-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ah-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ah-footer" id="contact" data-section="contact"><div class="ah-container ah-foot-in"><div><div class="ah-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="ah-btn" href="${wa}">Pandu Uji WhatsApp</a>` : ""}</div></div><div class="ah-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildAutohausCss(_t: TemplateConfig, primaryColor: string): string {
  const red = safeHex(primaryColor, "#DC2626");
  return `:root{--ah-red:${red};--ah-obs:#111827;--ah-light:#F3F4F6;--ah-muted:#4B5563}*{box-sizing:border-box}.ah-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ah-obs);background:#fff;line-height:1.55;overflow-x:hidden}.ah-container{max-width:1200px;margin:0 auto;padding:0 24px}.ah-header{position:sticky;top:0;z-index:20;background:var(--ah-obs);border-bottom:2px solid var(--ah-red)}.ah-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.ah-brand{font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#fff;text-decoration:none}.ah-nav{display:flex;gap:24px}.ah-nav a{color:#D1D5DB;text-decoration:none;font-weight:600;font-size:.9rem;text-transform:uppercase;letter-spacing:.04em}.ah-nav a[aria-current="page"],.ah-nav a:hover{color:var(--ah-red)}.ah-menu{display:none;position:relative}.ah-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #374151;color:#fff;display:flex}.ah-drawer{position:absolute;right:0;top:46px;background:var(--ah-obs);border:1px solid #374151;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.ah-drawer a{color:#fff;text-decoration:none;padding:6px}.ah-hero{padding:64px 0;background:var(--ah-obs);color:#fff}.ah-hero-grid{display:grid;grid-template-columns:1fr 1.15fr;gap:40px;align-items:center}.ah-tag{display:inline-block;border-left:3px solid var(--ah-red);padding-left:10px;font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:#FCA5A5;margin-bottom:14px}.ah-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.3vw,3.3rem);line-height:1.08;font-weight:900}.ah-hero p{margin:0 0 24px;color:#D1D5DB}.ah-btn{display:inline-block;padding:12px 26px;background:var(--ah-red);color:#fff;text-decoration:none;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:.86rem}.ah-hero-img{aspect-ratio:16/10;overflow:hidden;border:1px solid #374151}.ah-img{width:100%;height:100%;object-fit:cover;display:block}.ah-section{padding:72px 0}.ah-light{background:var(--ah-light)}.ah-dark{background:var(--ah-obs);color:#fff}.ah-dark .ah-head h2{color:#fff}.ah-head{max-width:660px;margin-bottom:32px}.ah-head h2,.ah-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem);font-weight:800}.ah-lead{margin:0;color:var(--ah-muted)}.ah-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ah-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ah-card{background:#fff;border:1px solid #E5E7EB}.ah-card-img{aspect-ratio:4/3}.ah-card-body{padding:22px}.ah-card-body h3{margin:0 0 6px}.ah-card-body p{margin:0;color:var(--ah-muted);font-size:.94rem}.ah-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.ah-about-img{aspect-ratio:4/3;overflow:hidden}.ah-tile{margin:0;aspect-ratio:4/3;overflow:hidden}.ah-quote{margin:0;background:#1F2937;border-left:3px solid var(--ah-red);padding:24px}.ah-quote p{margin:0 0 10px}.ah-quote cite{font-style:normal;color:#FCA5A5;font-weight:700}.ah-footer{background:#030712;color:#E5E7EB;padding:52px 0 24px}.ah-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #1F2937}.ah-foot-brand{font-size:1.2rem;font-weight:900;text-transform:uppercase;color:#fff;margin-bottom:8px}.ah-footer a{color:#FCA5A5;text-decoration:none}.ah-footer .ah-btn{color:#fff}.ah-copy{text-align:center;font-size:.82rem;color:#9CA3AF;padding-top:20px}.ah-fallback{display:flex;align-items:center;justify-content:center;background:#1F2937;color:#9CA3AF;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.ah-hero-grid,.ah-split,.ah-grid3,.ah-grid2{grid-template-columns:1fr}.ah-nav{display:none}.ah-menu{display:block}}`.trim();
}
