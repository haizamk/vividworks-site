import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="da-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Hubungi Atelier");
    return `<section id="hero" class="da-hero" data-section="hero"><div class="da-container da-hero-center"><span class="da-eyebrow">Digital Craft &amp; Design</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="da-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a><div class="da-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "da-img", "da-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="da-card">${it.image_ref ? `<div class="da-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "da-img", "da-fallback")}</div>` : ""}<div class="da-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="da-section${sec.type === "services" ? " da-paper" : ""}" data-section="${sec.type}"><div class="da-container"><div class="da-head">${h}${d}</div><div class="da-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="da-section da-paper" data-section="about"><div class="da-container da-split"><div class="da-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "da-img", "da-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="da-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "da-img", "da-fallback")}</figure>`).join("");
    return `<section id="gallery" class="da-section" data-section="gallery"><div class="da-container"><div class="da-head">${h}</div><div class="da-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="da-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="da-section da-paper" data-section="testimonials"><div class="da-container"><div class="da-head">${h}</div><div class="da-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderDigitalAtelierPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Karya", services: "Servis", about: "Atelier", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="da-body">
<header class="da-header" data-section="header"><div class="da-container da-nav-in"><a class="da-brand" href="#hero">${escapeHtml(brand)}</a><nav class="da-nav">${navLinks}</nav><details class="da-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="da-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="da-footer" id="contact" data-section="contact"><div class="da-container da-foot-in"><div><div class="da-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="da-btn" href="${wa}">WhatsApp Atelier</a>` : ""}</div></div><div class="da-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildDigitalAtelierCss(_t: TemplateConfig, primaryColor: string): string {
  const rose = safeHex(primaryColor, "#E11D48");
  return `:root{--da-rose:${rose};--da-ink:#1C1917;--da-paper:#FFFBF7;--da-muted:#57534E}*{box-sizing:border-box}.da-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--da-ink);background:#fff;line-height:1.65;overflow-x:hidden}.da-body h1,.da-body h2,.da-brand,.da-foot-brand{font-family:Georgia,serif}.da-container{max-width:1140px;margin:0 auto;padding:0 24px}.da-header{position:sticky;top:0;z-index:20;background:rgba(255,251,247,.95);border-bottom:1px solid #F3E8E2}.da-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:74px}.da-brand{font-size:1.3rem;font-weight:700;color:var(--da-ink);text-decoration:none}.da-nav{display:flex;gap:26px}.da-nav a{color:var(--da-ink);text-decoration:none}.da-nav a[aria-current="page"],.da-nav a:hover{color:var(--da-rose)}.da-menu{display:none;position:relative}.da-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #E7D5CD;border-radius:999px;display:flex}.da-drawer{position:absolute;right:0;top:46px;background:var(--da-paper);border:1px solid #F3E8E2;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.da-drawer a{color:var(--da-ink);text-decoration:none;padding:6px}.da-hero{padding:64px 0;background:var(--da-paper);text-align:center}.da-hero-center{max-width:960px}.da-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.16em;font-size:.75rem;color:var(--da-rose);font-weight:700;margin-bottom:12px}.da-hero h1{margin:0 auto 14px;max-width:740px;font-size:clamp(2.1rem,4.5vw,3.3rem);line-height:1.12}.da-hero p{margin:0 auto 24px;max-width:600px;color:var(--da-muted)}.da-btn{display:inline-block;padding:12px 28px;background:var(--da-rose);color:#fff;text-decoration:none;font-weight:600;border-radius:999px}.da-hero-img{margin-top:34px;border-radius:20px;overflow:hidden;aspect-ratio:16/8.6;box-shadow:0 20px 44px rgba(28,25,23,.12)}.da-img{width:100%;height:100%;object-fit:cover;display:block}.da-section{padding:72px 0}.da-paper{background:var(--da-paper)}.da-head{max-width:660px;margin:0 auto 36px;text-align:center}.da-head h2,.da-split h2{margin:0 0 8px;font-size:clamp(1.7rem,3vw,2.25rem)}.da-lead{margin:0;color:var(--da-muted)}.da-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.da-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.da-card{background:#fff;border:1px solid #F3E8E2;border-radius:16px;overflow:hidden}.da-card-img{aspect-ratio:4/3}.da-card-body{padding:22px}.da-card-body h3{margin:0 0 6px;font-family:Georgia,serif}.da-card-body p{margin:0;color:var(--da-muted);font-size:.94rem}.da-split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:center}.da-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.da-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.da-quote{margin:0;background:#fff;border:1px solid #F3E8E2;border-radius:16px;padding:24px}.da-quote p{margin:0 0 10px;font-family:Georgia,serif}.da-quote cite{font-style:normal;color:var(--da-rose);font-weight:700}.da-footer{background:var(--da-ink);color:#FFFBF7;padding:52px 0 24px}.da-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #44403C}.da-foot-brand{font-size:1.3rem;margin-bottom:8px}.da-footer a{color:#FDA4AF;text-decoration:none}.da-footer .da-btn{color:#fff}.da-copy{text-align:center;font-size:.82rem;color:#A8A29E;padding-top:20px}.da-fallback{display:flex;align-items:center;justify-content:center;background:#F3E8E2;color:#57534E;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.da-split,.da-grid3,.da-grid2{grid-template-columns:1fr}.da-nav{display:none}.da-menu{display:block}}`.trim();
}
