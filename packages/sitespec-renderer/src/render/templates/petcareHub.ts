import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="ph-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Penjagaan");
    return `<section id="hero" class="ph-hero" data-section="hero"><div class="ph-container ph-hero-grid"><div><span class="ph-pill">Penjagaan Haiwan Kesayangan</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="ph-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="ph-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ph-img", "ph-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="ph-card">${it.image_ref ? `<div class="ph-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "ph-img", "ph-fallback")}</div>` : ""}<div class="ph-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="ph-section${sec.type === "products" ? " ph-warm" : ""}" data-section="${sec.type}"><div class="ph-container"><div class="ph-head">${h}${d}</div><div class="ph-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="ph-section ph-warm" data-section="about"><div class="ph-container ph-split"><div class="ph-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "ph-img", "ph-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="ph-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "ph-img", "ph-fallback")}</figure>`).join("");
    return `<section id="gallery" class="ph-section" data-section="gallery"><div class="ph-container"><div class="ph-head">${h}</div><div class="ph-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="ph-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="ph-section ph-warm" data-section="testimonials"><div class="ph-container"><div class="ph-head">${h}</div><div class="ph-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPetCareHubPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Pakej", about: "Kami", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="ph-body">
<header class="ph-header" data-section="header"><div class="ph-container ph-nav-in"><a class="ph-brand" href="#hero">${escapeHtml(brand)}</a><nav class="ph-nav">${navLinks}</nav><details class="ph-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="ph-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="ph-footer" id="contact" data-section="contact"><div class="ph-container ph-foot-in"><div><div class="ph-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}${ctx.project.operating_hours ? `<p>${escapeHtml(ctx.project.operating_hours)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="ph-btn" href="${wa}">WhatsApp Kami</a>` : ""}</div></div><div class="ph-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPetCareHubCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#F97316");
  return `:root{--ph-c:${c};--ph-warm:#FFF7ED;--ph-ink:#431407;--ph-muted:#57534E}*{box-sizing:border-box}.ph-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--ph-ink);background:#fff;line-height:1.6;overflow-x:hidden}.ph-container{max-width:1160px;margin:0 auto;padding:0 24px}.ph-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:2px solid #FFEDD5}.ph-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:72px}.ph-brand{font-weight:800;font-size:1.2rem;color:var(--ph-c);text-decoration:none}.ph-nav{display:flex;gap:24px}.ph-nav a{color:var(--ph-ink);text-decoration:none;font-weight:600}.ph-nav a[aria-current="page"],.ph-nav a:hover{color:var(--ph-c)}.ph-menu{display:none;position:relative}.ph-menu summary{list-style:none;cursor:pointer;padding:8px;border:2px solid #FED7AA;border-radius:12px;display:flex}.ph-drawer{position:absolute;right:0;top:46px;background:#fff;border:2px solid #FED7AA;border-radius:14px;padding:12px;min-width:180px;display:flex;flex-direction:column;gap:8px}.ph-drawer a{color:var(--ph-ink);text-decoration:none;padding:6px}.ph-hero{padding:60px 0;background:var(--ph-warm)}.ph-hero-grid{display:grid;grid-template-columns:1fr 1.08fr;gap:40px;align-items:center}.ph-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#FFEDD5;color:#C2410C;font-weight:700;font-size:.82rem;margin-bottom:12px}.ph-hero h1{margin:0 0 14px;font-size:clamp(2rem,4vw,3rem);line-height:1.14}.ph-hero p{margin:0 0 24px;color:var(--ph-muted)}.ph-btn{display:inline-block;padding:12px 26px;border-radius:999px;background:var(--ph-c);color:#fff;text-decoration:none;font-weight:700}.ph-hero-img{border-radius:28px;overflow:hidden;aspect-ratio:16/10;border:4px solid #fff;box-shadow:0 16px 38px rgba(194,65,12,.14)}.ph-img{width:100%;height:100%;object-fit:cover;display:block}.ph-section{padding:72px 0}.ph-warm{background:var(--ph-warm)}.ph-head{max-width:650px;margin:0 auto 34px;text-align:center}.ph-head h2,.ph-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.ph-lead{margin:0;color:var(--ph-muted)}.ph-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.ph-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.ph-card{background:#fff;border:2px solid #FFEDD5;border-radius:22px;overflow:hidden}.ph-card-img{aspect-ratio:4/3}.ph-card-body{padding:22px}.ph-card-body h3{margin:0 0 6px}.ph-card-body p{margin:0;color:var(--ph-muted);font-size:.94rem}.ph-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.ph-about-img{border-radius:24px;overflow:hidden;aspect-ratio:4/3}.ph-tile{margin:0;border-radius:20px;overflow:hidden;aspect-ratio:4/3}.ph-quote{margin:0;background:#fff;border-radius:20px;padding:24px;border:2px solid #FED7AA}.ph-quote p{margin:0 0 10px}.ph-quote cite{font-style:normal;color:#C2410C;font-weight:700}.ph-footer{background:var(--ph-ink);color:#FFF7ED;padding:52px 0 24px}.ph-foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-bottom:28px;border-bottom:1px solid #7C2D12}.ph-foot-brand{font-size:1.25rem;font-weight:800;margin-bottom:8px}.ph-footer a{color:#FDBA74;text-decoration:none}.ph-footer .ph-btn{color:#fff}.ph-copy{text-align:center;font-size:.82rem;color:#FDBA74;padding-top:20px}.ph-fallback{display:flex;align-items:center;justify-content:center;background:#FFEDD5;color:#9A3412;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.ph-hero-grid,.ph-split,.ph-grid3,.ph-grid2{grid-template-columns:1fr}.ph-nav{display:none}.ph-menu{display:block}}`.trim();
}
