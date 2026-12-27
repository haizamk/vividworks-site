import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="fh-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Hasil Segar");
    return `<section id="hero" class="fh-hero" data-section="hero"><div class="fh-container fh-hero-grid"><div><span class="fh-eyebrow">Segar Dari Ladang</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="fh-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="fh-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "fh-img", "fh-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="fh-card">${it.image_ref ? `<div class="fh-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "fh-img", "fh-fallback")}</div>` : ""}<div class="fh-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="fh-section${sec.type === "services" ? " fh-cream" : ""}" data-section="${sec.type}"><div class="fh-container"><div class="fh-head">${h}${d}</div><div class="fh-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="fh-section fh-cream" data-section="about"><div class="fh-container fh-split"><div class="fh-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "fh-img", "fh-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="fh-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "fh-img", "fh-fallback")}</figure>`).join("");
    return `<section id="gallery" class="fh-section" data-section="gallery"><div class="fh-container"><div class="fh-head">${h}</div><div class="fh-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="fh-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="fh-section fh-green" data-section="testimonials"><div class="fh-container"><div class="fh-head">${h}</div><div class="fh-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderFreshHarvestPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Hasil", services: "Bekalan", about: "Ladang", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="fh-body">
<header class="fh-header" data-section="header"><div class="fh-container fh-nav-in"><a class="fh-brand" href="#hero">${escapeHtml(brand)}</a><nav class="fh-nav">${navLinks}</nav><details class="fh-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="fh-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="fh-footer" id="contact" data-section="contact"><div class="fh-container fh-foot-in"><div><div class="fh-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="fh-btn fh-btn-gold" href="${wa}">Pesan WhatsApp</a>` : ""}</div></div><div class="fh-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildFreshHarvestCss(_t: TemplateConfig, primaryColor: string): string {
  const g = safeHex(primaryColor, "#15803D");
  return `:root{--fh-g:${g};--fh-gold:#CA8A04;--fh-cream:#FEFCE8;--fh-ink:#14532D;--fh-muted:#4B5563}*{box-sizing:border-box}.fh-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--fh-ink);background:#fff;line-height:1.6;overflow-x:hidden}.fh-body h1,.fh-body h2,.fh-brand,.fh-foot-brand{font-family:Georgia,serif}.fh-container{max-width:1160px;margin:0 auto;padding:0 24px}.fh-header{position:sticky;top:0;z-index:20;background:rgba(254,252,232,.95);border-bottom:1px solid #DCFCE7}.fh-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.fh-brand{font-size:1.3rem;font-weight:700;color:var(--fh-g);text-decoration:none}.fh-nav{display:flex;gap:24px}.fh-nav a{color:var(--fh-ink);text-decoration:none;font-weight:600}.fh-nav a[aria-current="page"],.fh-nav a:hover{color:var(--fh-g)}.fh-menu{display:none;position:relative}.fh-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #BBF7D0;border-radius:10px;display:flex}.fh-drawer{position:absolute;right:0;top:46px;background:var(--fh-cream);border:1px solid #DCFCE7;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.fh-drawer a{color:var(--fh-ink);text-decoration:none;padding:6px}.fh-hero{padding:60px 0;background:var(--fh-cream)}.fh-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.fh-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.12em;font-size:.78rem;color:var(--fh-g);font-weight:700;margin-bottom:10px}.fh-hero h1{margin:0 0 14px;font-size:clamp(2rem,4.2vw,3.1rem);line-height:1.14}.fh-hero p{margin:0 0 24px;color:var(--fh-muted)}.fh-btn{display:inline-block;padding:12px 26px;border-radius:999px;background:var(--fh-g);color:#fff;text-decoration:none;font-weight:700}.fh-btn-gold{background:var(--fh-gold);color:#fff}.fh-hero-img{border-radius:24px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 18px 40px rgba(20,83,45,.14)}.fh-img{width:100%;height:100%;object-fit:cover;display:block}.fh-section{padding:72px 0}.fh-cream{background:var(--fh-cream)}.fh-green{background:var(--fh-g);color:#fff}.fh-green .fh-head h2{color:#fff}.fh-head{max-width:650px;margin-bottom:32px}.fh-head h2,.fh-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.fh-lead{margin:0;color:var(--fh-muted)}.fh-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.fh-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.fh-card{background:#fff;border:1px solid #DCFCE7;border-radius:18px;overflow:hidden}.fh-card-img{aspect-ratio:4/3}.fh-card-body{padding:22px}.fh-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.fh-card-body p{margin:0;color:var(--fh-muted);font-size:.94rem}.fh-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.fh-about-img{border-radius:20px;overflow:hidden;aspect-ratio:4/3}.fh-tile{margin:0;border-radius:18px;overflow:hidden;aspect-ratio:4/3}.fh-quote{margin:0;background:rgba(255,255,255,.14);border-radius:18px;padding:24px}.fh-quote p{margin:0 0 10px;font-family:Georgia,serif}.fh-quote cite{font-style:normal;color:#FEF08A;font-weight:700}.fh-footer{background:var(--fh-ink);color:#FEFCE8;padding:52px 0 24px}.fh-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #166534}.fh-foot-brand{font-size:1.3rem;margin-bottom:8px}.fh-footer a{color:#BBF7D0;text-decoration:none}.fh-footer .fh-btn-gold{color:#fff}.fh-copy{text-align:center;font-size:.82rem;color:#86EFAC;padding-top:20px}.fh-fallback{display:flex;align-items:center;justify-content:center;background:#DCFCE7;color:#14532D;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.fh-hero-grid,.fh-split,.fh-grid3,.fh-grid2{grid-template-columns:1fr}.fh-nav{display:none}.fh-menu{display:block}}`.trim();
}
