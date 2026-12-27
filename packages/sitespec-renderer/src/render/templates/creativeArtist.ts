import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ca-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Lihat Karya Seni");
    return `<section id="hero" class="ca-hero" data-section="hero"><div class="ca-container ca-hero-grid"><div><span class="ca-eyebrow">Artis &amp; Ilustrator</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="ca-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="ca-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ca-img", "ca-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="ca-card">${it.image_ref ? `<div class="ca-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "ca-img", "ca-fallback")}</div>` : ""}<div class="ca-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ca-section${sec.type === "services" ? " ca-paper" : ""}" data-section="${sec.type}"><div class="ca-container"><div class="ca-head">${h}${d}</div><div class="ca-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ca-section ca-paper" data-section="about"><div class="ca-container ca-split"><div class="ca-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ca-img", "ca-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ca-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ca-img", "ca-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ca-section" data-section="gallery"><div class="ca-container"><div class="ca-head">${h}</div><div class="ca-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ca-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ca-section ca-paper" data-section="testimonials"><div class="ca-container"><div class="ca-head">${h}</div><div class="ca-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderCreativeArtistPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Karya", services: "Komisen", about: "Artis", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ca-body">
<header class="ca-header" data-section="header"><div class="ca-container ca-nav-in"><a class="ca-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ca-nav">${navLinks}</nav><details class="ca-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ca-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ca-footer" id="contact" data-section="contact"><div class="ca-container ca-foot-in"><div><div class="ca-foot-brand">${escapeHtml(brand)}</div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="ca-btn" href="${wa}">Tempah Komisen</a>` : ""}</div><div class="ca-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildCreativeArtistCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#BE123C");
  return `:root{--ca-c:${c};--ca-paper:#FFF7F5;--ca-ink:#2A1215;--ca-muted:#6B4F53}*{box-sizing:border-box}.ca-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ca-ink);background:#fff;line-height:1.65;overflow-x:hidden}.ca-body h1,.ca-body h2,.ca-brand,.ca-foot-brand{font-family:Georgia,serif}.ca-container{max-width:1160px;margin:0 auto;padding:0 24px}.ca-header{position:sticky;top:0;z-index:20;background:rgba(255,247,245,.95);border-bottom:1px solid #F5DCD6}.ca-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.ca-brand{font-size:1.3rem;font-weight:700;color:var(--ca-c);text-decoration:none}.ca-nav{display:flex;gap:24px}.ca-nav a{color:var(--ca-ink);text-decoration:none}.ca-nav a[aria-current="page"],.ca-nav a:hover{color:var(--ca-c)}.ca-menu{display:none;position:relative}.ca-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #F0C4BA;border-radius:999px;display:flex}.ca-drawer{position:absolute;right:0;top:46px;background:var(--ca-paper);border:1px solid #F5DCD6;border-radius:12px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.ca-drawer a{color:var(--ca-ink);text-decoration:none;padding:6px}.ca-hero{padding:64px 0;background:var(--ca-paper)}.ca-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:42px;align-items:center}.ca-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.16em;font-size:.75rem;color:var(--ca-c);font-weight:700;margin-bottom:12px}.ca-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.4vw,3.3rem);line-height:1.12}.ca-hero p{margin:0 0 24px;color:var(--ca-muted)}.ca-btn{display:inline-block;padding:12px 26px;background:var(--ca-c);color:#fff;text-decoration:none;font-weight:600;border-radius:999px}.ca-hero-img{border-radius:28px 8px 28px 8px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 18px 40px rgba(190,18,60,.14)}.ca-img{width:100%;height:100%;object-fit:cover;display:block}.ca-section{padding:72px 0}.ca-paper{background:var(--ca-paper)}.ca-head{max-width:650px;margin:0 auto 36px;text-align:center}.ca-head h2,.ca-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.ca-lead{margin:0;color:var(--ca-muted)}.ca-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ca-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ca-card{background:#fff;border:1px solid #F5DCD6;border-radius:16px;overflow:hidden}.ca-card-img{aspect-ratio:4/3}.ca-card-body{padding:22px}.ca-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.ca-card-body p{margin:0;color:var(--ca-muted);font-size:.94rem}.ca-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.ca-about-img{border-radius:24px;overflow:hidden;aspect-ratio:4/3}.ca-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.ca-quote{margin:0;background:#fff;border-radius:16px;padding:24px;border:1px solid #F5DCD6}.ca-quote p{margin:0 0 10px;font-family:Georgia,serif}.ca-quote cite{font-style:normal;color:var(--ca-c);font-weight:700}.ca-footer{background:var(--ca-ink);color:#FFF7F5;padding:48px 0 22px}.ca-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #4A2126}.ca-foot-brand{font-size:1.3rem}.ca-footer a{color:#FDA4AF;text-decoration:none}.ca-footer .ca-btn{color:#fff}.ca-copy{text-align:center;font-size:.82rem;color:#E5B7BD;padding-top:18px}.ca-fallback{display:flex;align-items:center;justify-content:center;background:#F5DCD6;color:#881337;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.ca-hero-grid,.ca-split,.ca-grid3,.ca-grid2{grid-template-columns:1fr}.ca-nav{display:none}.ca-menu{display:block}}`.trim();
}
