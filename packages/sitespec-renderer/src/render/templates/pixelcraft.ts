import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pc-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Mulakan Projek");
    return `<section id="hero" class="pc-hero" data-section="hero"><div class="pc-container pc-hero-grid"><div><span class="pc-tag">Studio Kreatif &amp; Digital</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pc-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="pc-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pc-img", "pc-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="pc-card">${it.image_ref ? `<div class="pc-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "pc-img", "pc-fallback")}</div>` : ""}<div class="pc-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pc-section${sec.type === "products" ? " pc-tint" : ""}" data-section="${sec.type}"><div class="pc-container"><div class="pc-head">${h}${d}</div><div class="pc-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pc-section pc-tint" data-section="about"><div class="pc-container pc-split"><div class="pc-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pc-img", "pc-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pc-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pc-img", "pc-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pc-section" data-section="gallery"><div class="pc-container"><div class="pc-head">${h}</div><div class="pc-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pc-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pc-section pc-indigo" data-section="testimonials"><div class="pc-container"><div class="pc-head">${h}</div><div class="pc-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPixelCraftPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Kepakaran", items: "Karya", about: "Studio", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pc-body">
<header class="pc-header" data-section="header"><div class="pc-container pc-nav-in"><a class="pc-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pc-nav">${navLinks}</nav><details class="pc-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pc-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pc-footer" id="contact" data-section="contact"><div class="pc-container pc-foot-in"><div><div class="pc-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="pc-btn" href="${wa}">Bincang Projek</a>` : ""}</div></div><div class="pc-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPixelCraftCss(_t: TemplateConfig, primaryColor: string): string {
  const violet = safeHex(primaryColor, "#7C3AED");
  return `:root{--pc-v:${violet};--pc-ind:#1E1B4B;--pc-tint:#FAF9FF;--pc-muted:#5B5873}*{box-sizing:border-box}.pc-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pc-ind);background:#fff;line-height:1.6;overflow-x:hidden}.pc-container{max-width:1180px;margin:0 auto;padding:0 24px}.pc-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid #EDE9FE}.pc-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.pc-brand{font-weight:800;font-size:1.18rem;color:var(--pc-v);text-decoration:none}.pc-nav{display:flex;gap:24px}.pc-nav a{color:var(--pc-ind);text-decoration:none;font-weight:600}.pc-nav a[aria-current="page"],.pc-nav a:hover{color:var(--pc-v)}.pc-menu{display:none;position:relative}.pc-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #DDD6FE;border-radius:10px;display:flex}.pc-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #EDE9FE;border-radius:12px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.pc-drawer a{color:var(--pc-ind);text-decoration:none;padding:6px}.pc-hero{padding:64px 0;background:linear-gradient(135deg,#1E1B4B 0%,#4C1D95 100%);color:#fff}.pc-hero-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.pc-tag{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(167,139,250,.22);color:#DDD6FE;font-size:.8rem;font-weight:700;margin-bottom:14px}.pc-hero h1{margin:0 0 14px;font-size:clamp(2.1rem,4.2vw,3.2rem);line-height:1.1}.pc-hero p{margin:0 0 24px;color:#E0E7FF}.pc-btn{display:inline-block;padding:12px 26px;background:var(--pc-v);color:#fff;text-decoration:none;font-weight:700;border-radius:12px}.pc-hero-img{border-radius:20px;overflow:hidden;aspect-ratio:16/10;box-shadow:0 24px 48px rgba(0,0,0,.3)}.pc-img{width:100%;height:100%;object-fit:cover;display:block}.pc-section{padding:72px 0}.pc-tint{background:var(--pc-tint)}.pc-indigo{background:var(--pc-ind);color:#fff}.pc-indigo .pc-head h2{color:#fff}.pc-head{max-width:650px;margin-bottom:32px}.pc-head h2,.pc-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.pc-lead{margin:0;color:var(--pc-muted)}.pc-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.pc-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.pc-card{background:#fff;border:1px solid #EDE9FE;border-radius:18px;overflow:hidden}.pc-card-img{aspect-ratio:4/3}.pc-card-body{padding:22px}.pc-card-body h3{margin:0 0 6px}.pc-card-body p{margin:0;color:var(--pc-muted);font-size:.94rem}.pc-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.pc-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.pc-tile{margin:0;border-radius:18px;overflow:hidden;aspect-ratio:4/3}.pc-quote{margin:0;background:rgba(255,255,255,.1);border-radius:16px;padding:24px}.pc-quote p{margin:0 0 10px}.pc-quote cite{font-style:normal;color:#C4B5FD;font-weight:700}.pc-footer{background:#0F0D2E;color:#E0E7FF;padding:52px 0 24px}.pc-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #2E2A6E}.pc-foot-brand{font-size:1.25rem;font-weight:800;color:#fff;margin-bottom:8px}.pc-footer a{color:#C4B5FD;text-decoration:none}.pc-footer .pc-btn{color:#fff}.pc-copy{text-align:center;font-size:.82rem;color:#A5B4FC;padding-top:20px}.pc-fallback{display:flex;align-items:center;justify-content:center;background:#EDE9FE;color:#4C1D95;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.pc-hero-grid,.pc-split,.pc-grid3,.pc-grid2{grid-template-columns:1fr}.pc-nav{display:none}.pc-menu{display:block}}`.trim();
}
