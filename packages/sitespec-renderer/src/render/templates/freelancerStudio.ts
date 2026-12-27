import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="fs-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Tempah Projek");
    return `<section id="hero" class="fs-hero" data-section="hero"><div class="fs-container fs-hero-grid"><div><span class="fs-tag">Freelancer &amp; Konsultan</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="fs-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="fs-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "fs-img", "fs-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="fs-card">${it.image_ref ? `<div class="fs-card-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "fs-img", "fs-fallback")}</div>` : ""}<div class="fs-card-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="fs-section${sec.type === "products" ? " fs-warm" : ""}" data-section="${sec.type}"><div class="fs-container"><div class="fs-head">${h}${d}</div><div class="fs-grid3">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="fs-section fs-warm" data-section="about"><div class="fs-container fs-split"><div>${h}${paras}</div><div class="fs-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "fs-img", "fs-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="fs-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "fs-img", "fs-fallback")}</figure>`).join("");
    return `<section id="gallery" class="fs-section" data-section="gallery"><div class="fs-container"><div class="fs-head">${h}</div><div class="fs-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="fs-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="fs-section fs-warm" data-section="testimonials"><div class="fs-container"><div class="fs-head">${h}</div><div class="fs-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderFreelancerStudioPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Servis", items: "Karya", about: "Saya", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="fs-body">
<header class="fs-header" data-section="header"><div class="fs-container fs-nav-in"><a class="fs-brand" href="#hero">${escapeHtml(brand)}</a><nav class="fs-nav">${navLinks}</nav><details class="fs-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="fs-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="fs-footer" id="contact" data-section="contact"><div class="fs-container fs-foot-in"><div><div class="fs-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="fs-btn" href="${wa}">WhatsApp Saya</a>` : ""}</div></div><div class="fs-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildFreelancerStudioCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#EA580C");
  return `:root{--fs-c:${c};--fs-warm:#FFFBEB;--fs-ink:#1C1917;--fs-muted:#57534E}*{box-sizing:border-box}.fs-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--fs-ink);background:#fff;line-height:1.6;overflow-x:hidden}.fs-container{max-width:1120px;margin:0 auto;padding:0 24px}.fs-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:1px solid #FDE68A}.fs-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.fs-brand{font-weight:800;font-size:1.15rem;color:var(--fs-ink);text-decoration:none}.fs-nav{display:flex;gap:24px}.fs-nav a{color:var(--fs-ink);text-decoration:none;font-weight:600}.fs-nav a[aria-current="page"],.fs-nav a:hover{color:var(--fs-c)}.fs-menu{display:none;position:relative}.fs-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #FCD34D;border-radius:8px;display:flex}.fs-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #FDE68A;border-radius:10px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.fs-drawer a{color:var(--fs-ink);text-decoration:none;padding:6px}.fs-hero{padding:64px 0;background:var(--fs-warm)}.fs-hero-grid{display:grid;grid-template-columns:1fr 1.08fr;gap:40px;align-items:center}.fs-tag{display:inline-block;padding:5px 12px;border-radius:6px;background:#FED7AA;color:#9A3412;font-weight:700;font-size:.8rem;margin-bottom:12px}.fs-hero h1{margin:0 0 14px;font-size:clamp(2rem,4.2vw,3.1rem);line-height:1.12}.fs-hero p{margin:0 0 24px;color:var(--fs-muted)}.fs-btn{display:inline-block;padding:12px 24px;background:var(--fs-c);color:#fff;text-decoration:none;font-weight:700;border-radius:10px}.fs-hero-img{border-radius:18px;overflow:hidden;aspect-ratio:16/10}.fs-img{width:100%;height:100%;object-fit:cover;display:block}.fs-section{padding:72px 0}.fs-warm{background:var(--fs-warm)}.fs-head{max-width:650px;margin-bottom:32px}.fs-head h2,.fs-split h2{margin:0 0 8px;font-size:clamp(1.65rem,3vw,2.2rem)}.fs-lead{margin:0;color:var(--fs-muted)}.fs-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.fs-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:24px}.fs-card{background:#fff;border:1px solid #FDE68A;border-radius:16px;overflow:hidden}.fs-card-img{aspect-ratio:4/3}.fs-card-body{padding:20px}.fs-card-body h3{margin:0 0 6px}.fs-card-body p{margin:0;color:var(--fs-muted);font-size:.94rem}.fs-split{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}.fs-about-img{border-radius:18px;overflow:hidden;aspect-ratio:4/3}.fs-tile{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:4/3}.fs-quote{margin:0;background:#fff;border-left:4px solid var(--fs-c);border-radius:12px;padding:24px}.fs-quote p{margin:0 0 10px}.fs-quote cite{font-style:normal;color:var(--fs-c);font-weight:700}.fs-footer{background:var(--fs-ink);color:#FFFBEB;padding:48px 0 22px}.fs-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid #44403C}.fs-foot-brand{font-size:1.2rem;font-weight:800;color:#fff;margin-bottom:6px}.fs-footer a{color:#FDBA74;text-decoration:none}.fs-footer .fs-btn{color:#fff}.fs-copy{text-align:center;font-size:.82rem;color:#A8A29E;padding-top:18px}.fs-fallback{display:flex;align-items:center;justify-content:center;background:#FFEDD5;color:#9A3412;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:900px){.fs-hero-grid,.fs-split,.fs-grid3,.fs-grid2{grid-template-columns:1fr}.fs-nav{display:none}.fs-menu{display:block}}`.trim();
}
