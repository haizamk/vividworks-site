import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="nb-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Mula Sekarang");
    return `<section id="hero" class="nb-hero" data-section="hero"><div class="nb-container nb-hero-grid"><div><span class="nb-tag">Penyelesaian Perniagaan</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="nb-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="nb-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "nb-img", "nb-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="nb-card">${it.image_ref ? `<div class="nb-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "nb-img", "nb-fallback")}</div>` : ""}<div class="nb-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="nb-section${sec.type === "products" ? " nb-frost" : ""}" data-section="${sec.type}"><div class="nb-container"><div class="nb-head">${h}${d}</div><div class="nb-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="nb-section nb-frost" data-section="about"><div class="nb-container nb-split"><div>${h}${paras}</div><div class="nb-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "nb-img", "nb-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="nb-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "nb-img", "nb-fallback")}</figure>`).join("");
    return `<section id="gallery" class="nb-section" data-section="gallery"><div class="nb-container"><div class="nb-head">${h}</div><div class="nb-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="nb-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="nb-section nb-dark" data-section="testimonials"><div class="nb-container"><div class="nb-head">${h}</div><div class="nb-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderNovaBusinessPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Solusi", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="nb-body">
<header class="nb-header" data-section="header"><div class="nb-container nb-nav-in"><a class="nb-brand" href="#hero">${escapeHtml(brand)}</a><nav class="nb-nav">${navLinks}</nav><details class="nb-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="nb-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="nb-footer" id="contact" data-section="contact"><div class="nb-container nb-foot-in"><div><div class="nb-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="nb-btn" href="${wa}">WhatsApp Kami</a>` : ""}</div></div><div class="nb-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildNovaBusinessCss(_t: TemplateConfig, primaryColor: string): string {
  const i = safeHex(primaryColor, "#4F46E5");
  return `:root{--nb-i:${i};--nb-dark:#0F172A;--nb-frost:#F8FAFC;--nb-muted:#475569}*{box-sizing:border-box}.nb-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--nb-dark);background:#fff;line-height:1.6;overflow-x:hidden}.nb-container{max-width:1180px;margin:0 auto;padding:0 24px}.nb-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid #E2E8F0}.nb-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.nb-brand{font-weight:800;font-size:1.18rem;color:var(--nb-i);text-decoration:none}.nb-nav{display:flex;gap:24px}.nb-nav a{color:var(--nb-dark);text-decoration:none;font-weight:600}.nb-nav a[aria-current="page"],.nb-nav a:hover{color:var(--nb-i)}.nb-menu{display:none;position:relative}.nb-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #CBD5E1;border-radius:8px;display:flex}.nb-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.nb-drawer a{color:var(--nb-dark);text-decoration:none;padding:6px}.nb-hero{padding:64px 0;background:linear-gradient(135deg,#EEF2FF 0%,#FFFFFF 100%)}.nb-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.nb-tag{display:inline-block;padding:6px 14px;border-radius:999px;background:#E0E7FF;color:var(--nb-i);font-weight:700;font-size:.8rem;margin-bottom:12px}.nb-hero h1{margin:0 0 14px;font-size:clamp(2rem,4.2vw,3.1rem);line-height:1.12;letter-spacing:-.02em}.nb-hero p{margin:0 0 24px;color:var(--nb-muted)}.nb-btn{display:inline-block;padding:12px 24px;background:var(--nb-i);color:#fff;text-decoration:none;font-weight:700;border-radius:10px}.nb-hero-img{border-radius:18px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 20px 44px rgba(15,23,42,.12)}.nb-img{width:100%;height:100%;object-fit:cover;display:block}.nb-section{padding:72px 0}.nb-frost{background:var(--nb-frost)}.nb-dark{background:var(--nb-dark);color:#fff}.nb-dark .nb-head h2{color:#fff}.nb-head{max-width:650px;margin-bottom:32px}.nb-head h2,.nb-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.nb-lead{margin:0;color:var(--nb-muted)}.nb-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.nb-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.nb-card{background:#fff;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden}.nb-card-img{aspect-ratio:4/3}.nb-card-body{padding:22px}.nb-card-body h3{margin:0 0 6px}.nb-card-body p{margin:0;color:var(--nb-muted);font-size:.94rem}.nb-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.nb-about-img{border-radius:16px;overflow:hidden;aspect-ratio:4/3}.nb-tile{margin:0;border-radius:14px;overflow:hidden;aspect-ratio:4/3}.nb-quote{margin:0;background:#1E293B;border-radius:14px;padding:24px}.nb-quote p{margin:0 0 10px}.nb-quote cite{font-style:normal;color:#A5B4FC;font-weight:700}.nb-footer{background:#020617;color:#E2E8F0;padding:52px 0 24px}.nb-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #1E293B}.nb-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.nb-footer a{color:#A5B4FC;text-decoration:none}.nb-footer .nb-btn{color:#fff}.nb-copy{text-align:center;font-size:.82rem;color:#94A3B8;padding-top:20px}.nb-fallback{display:flex;align-items:center;justify-content:center;background:#E0E7FF;color:#3730A3;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.nb-hero-grid,.nb-split,.nb-grid3,.nb-grid2{grid-template-columns:1fr}.nb-nav{display:none}.nb-menu{display:block}}`.trim();
}
