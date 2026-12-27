import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pd-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Jemput Bercakap");
    return `<section id="hero" class="pd-hero" data-section="hero"><div class="pd-container pd-hero-grid"><div><span class="pd-eyebrow">Jenama Peribadi &amp; Speaker</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pd-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="pd-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pd-img", "pd-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="pd-card">${it.image_ref ? `<div class="pd-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "pd-img", "pd-fallback")}</div>` : ""}<div class="pd-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pd-section${sec.type === "products" ? " pd-soft" : ""}" data-section="${sec.type}"><div class="pd-container"><div class="pd-head">${h}${d}</div><div class="pd-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pd-section pd-soft" data-section="about"><div class="pd-container pd-split"><div>${h}${paras}</div><div class="pd-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pd-img", "pd-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pd-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pd-img", "pd-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pd-section" data-section="gallery"><div class="pd-container"><div class="pd-head">${h}</div><div class="pd-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pd-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pd-section pd-navy" data-section="testimonials"><div class="pd-container"><div class="pd-head">${h}</div><div class="pd-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPersonalBrandPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Topik", items: "Buku", about: "Profil", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pd-body">
<header class="pd-header" data-section="header"><div class="pd-container pd-nav-in"><a class="pd-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pd-nav">${navLinks}</nav><details class="pd-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pd-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pd-footer" id="contact" data-section="contact"><div class="pd-container pd-foot-in"><div><div class="pd-foot-brand">${escapeHtml(brand)}</div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="pd-btn" href="${wa}">Jemputan Media &amp; Acara</a>` : ""}</div><div class="pd-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPersonalBrandCss(_t: TemplateConfig, primaryColor: string): string {
  const g = safeHex(primaryColor, "#D97706");
  return `:root{--pd-gold:${g};--pd-navy:#0F172A;--pd-soft:#F8FAFC;--pd-muted:#475569}*{box-sizing:border-box}.pd-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pd-navy);background:#fff;line-height:1.65;overflow-x:hidden}.pd-body h1,.pd-body h2,.pd-brand,.pd-foot-brand{font-family:Georgia,serif}.pd-container{max-width:1160px;margin:0 auto;padding:0 24px}.pd-header{position:sticky;top:0;z-index:20;background:var(--pd-navy);border-bottom:1px solid #1E293B}.pd-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.pd-brand{font-size:1.25rem;color:#fff;text-decoration:none;font-weight:700}.pd-nav{display:flex;gap:26px}.pd-nav a{color:#CBD5E1;text-decoration:none}.pd-nav a[aria-current="page"],.pd-nav a:hover{color:var(--pd-gold)}.pd-menu{display:none;position:relative}.pd-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #334155;color:#fff;border-radius:8px;display:flex}.pd-drawer{position:absolute;right:0;top:46px;background:var(--pd-navy);border:1px solid #334155;border-radius:10px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.pd-drawer a{color:#fff;text-decoration:none;padding:6px}.pd-hero{padding:72px 0;background:var(--pd-navy);color:#fff}.pd-hero-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:42px;align-items:center}.pd-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.16em;font-size:.74rem;color:var(--pd-gold);font-weight:700;margin-bottom:12px}.pd-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.4vw,3.3rem);line-height:1.12}.pd-hero p{margin:0 0 24px;color:#CBD5E1}.pd-btn{display:inline-block;padding:12px 26px;background:var(--pd-gold);color:#0F172A;text-decoration:none;font-weight:800;border-radius:6px}.pd-hero-img{border-radius:16px;overflow:hidden;aspect-ratio:4/4.4;border:1px solid #334155}.pd-img{width:100%;height:100%;object-fit:cover;display:block}.pd-section{padding:72px 0}.pd-soft{background:var(--pd-soft)}.pd-navy{background:var(--pd-navy);color:#fff}.pd-navy .pd-head h2{color:#fff}.pd-head{max-width:650px;margin-bottom:32px}.pd-head h2,.pd-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.pd-lead{margin:0;color:var(--pd-muted)}.pd-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.pd-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.pd-card{background:#fff;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden}.pd-card-img{aspect-ratio:4/3}.pd-card-body{padding:22px}.pd-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.pd-card-body p{margin:0;color:var(--pd-muted);font-size:.94rem}.pd-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.pd-about-img{border-radius:16px;overflow:hidden;aspect-ratio:4/3}.pd-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}.pd-quote{margin:0;background:#1E293B;border-left:3px solid var(--pd-gold);padding:24px}.pd-quote p{margin:0 0 10px;font-family:Georgia,serif}.pd-quote cite{font-style:normal;color:var(--pd-gold);font-weight:700}.pd-footer{background:#020617;color:#E2E8F0;padding:48px 0 22px}.pd-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #1E293B}.pd-foot-brand{font-size:1.25rem;color:#fff}.pd-footer a{color:#FCD34D;text-decoration:none}.pd-footer .pd-btn{color:#0F172A}.pd-copy{text-align:center;font-size:.82rem;color:#94A3B8;padding-top:18px}.pd-fallback{display:flex;align-items:center;justify-content:center;background:#1E293B;color:#94A3B8;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.pd-hero-grid,.pd-split,.pd-grid3,.pd-grid2{grid-template-columns:1fr}.pd-nav{display:none}.pd-menu{display:block}}`.trim();
}
