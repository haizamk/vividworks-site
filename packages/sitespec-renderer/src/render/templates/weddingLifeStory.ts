import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ws-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Sahkan Kehadiran");
    return `<section id="hero" class="ws-hero" data-section="hero"><div class="ws-container ws-hero-center"><span class="ws-eyebrow">Walimatulurus &amp; Kisah Hidup</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="ws-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a><div class="ws-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ws-img", "ws-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="ws-card">${it.image_ref ? `<div class="ws-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "ws-img", "ws-fallback")}</div>` : ""}<div class="ws-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ws-section${sec.type === "products" ? " ws-blush" : ""}" data-section="${sec.type}"><div class="ws-container"><div class="ws-head">${h}${d}</div><div class="ws-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ws-section ws-blush" data-section="about"><div class="ws-container ws-split"><div class="ws-arch">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ws-img", "ws-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ws-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ws-img", "ws-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ws-section" data-section="gallery"><div class="ws-container"><div class="ws-head">${h}</div><div class="ws-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ws-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ws-section ws-blush" data-section="testimonials"><div class="ws-container"><div class="ws-head">${h}</div><div class="ws-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderWeddingLifeStoryPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Atur Cara", items: "Detik", about: "Kisah", contact: "RSVP" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ws-body">
<header class="ws-header" data-section="header"><div class="ws-container ws-nav-in"><a class="ws-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ws-nav">${navLinks}</nav><details class="ws-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ws-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ws-footer" id="contact" data-section="contact"><div class="ws-container ws-foot-in"><div><div class="ws-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="ws-btn" href="${wa}">RSVP WhatsApp</a>` : ""}</div><div class="ws-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildWeddingLifeStoryCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#A87C7C");
  return `:root{--ws-c:${c};--ws-blush:#FCF5F3;--ws-ink:#4A3737;--ws-muted:#7A6363}*{box-sizing:border-box}.ws-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ws-ink);background:#fff;line-height:1.7;overflow-x:hidden}.ws-body h1,.ws-body h2,.ws-brand,.ws-foot-brand{font-family:Georgia,serif;font-weight:500}.ws-container{max-width:1080px;margin:0 auto;padding:0 24px}.ws-header{position:sticky;top:0;z-index:20;background:rgba(252,245,243,.95);border-bottom:1px solid #F0DFDB}.ws-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.ws-brand{font-size:1.3rem;color:var(--ws-ink);text-decoration:none;font-style:italic}.ws-nav{display:flex;gap:26px}.ws-nav a{color:var(--ws-ink);text-decoration:none;font-size:.94rem}.ws-nav a[aria-current="page"],.ws-nav a:hover{color:var(--ws-c)}.ws-menu{display:none;position:relative}.ws-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #E5CFC9;border-radius:999px;display:flex}.ws-drawer{position:absolute;right:0;top:46px;background:var(--ws-blush);border:1px solid #F0DFDB;border-radius:14px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.ws-drawer a{color:var(--ws-ink);text-decoration:none;padding:6px}.ws-hero{padding:68px 0 48px;background:var(--ws-blush);text-align:center}.ws-hero-center{max-width:920px}.ws-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.18em;font-size:.74rem;color:var(--ws-c);margin-bottom:12px}.ws-hero h1{margin:0 auto 14px;max-width:720px;font-size:clamp(2.2rem,4.6vw,3.4rem);line-height:1.14}.ws-hero p{margin:0 auto 24px;max-width:580px;color:var(--ws-muted)}.ws-btn{display:inline-block;padding:12px 30px;border-radius:999px;background:var(--ws-c);color:#fff;text-decoration:none;font-weight:600;letter-spacing:.04em}.ws-hero-img{margin-top:36px;border-radius:28px;overflow:hidden;aspect-ratio:16/8.6;box-shadow:0 20px 44px rgba(74,55,55,.12)}.ws-img{width:100%;height:100%;object-fit:cover;display:block}.ws-section{padding:76px 0}.ws-blush{background:var(--ws-blush)}.ws-head{max-width:650px;margin:0 auto 38px;text-align:center}.ws-head h2,.ws-split h2{margin:0 0 8px;font-size:clamp(1.75rem,3vw,2.3rem)}.ws-lead{margin:0;color:var(--ws-muted)}.ws-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ws-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ws-card{background:#fff;border:1px solid #F0DFDB;border-radius:20px;overflow:hidden;text-align:center}.ws-card-img{aspect-ratio:4/3}.ws-card-body{padding:22px}.ws-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.ws-card-body p{margin:0;color:var(--ws-muted);font-size:.94rem}.ws-split{display:grid;grid-template-columns:.95fr 1fr;gap:46px;align-items:center}.ws-arch{border-radius:999px 999px 24px 24px;overflow:hidden;aspect-ratio:4/4.5}.ws-tile{margin:0;border-radius:20px;overflow:hidden;aspect-ratio:4/3}.ws-quote{margin:0;background:#fff;border:1px solid #F0DFDB;border-radius:20px;padding:26px;text-align:center}.ws-quote p{margin:0 0 10px;font-family:Georgia,serif;font-style:italic}.ws-quote cite{font-style:normal;color:var(--ws-c);font-weight:700}.ws-footer{background:var(--ws-ink);color:#FCF5F3;padding:48px 0 22px;text-align:center}.ws-foot-in{display:flex;flex-direction:column;align-items:center;gap:12px;padding-bottom:22px;border-bottom:1px solid #6B5252}.ws-foot-brand{font-size:1.35rem;font-style:italic}.ws-footer a{color:#F5DCD6;text-decoration:none}.ws-footer .ws-btn{color:#fff}.ws-copy{font-size:.82rem;color:#D8BFC0;padding-top:16px}.ws-fallback{display:flex;align-items:center;justify-content:center;background:#F0DFDB;color:#5C4444;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.ws-split,.ws-grid3,.ws-grid2{grid-template-columns:1fr}.ws-nav{display:none}.ws-menu{display:block}}`.trim();
}
