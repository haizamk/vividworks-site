import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pb-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Baca Artikel");
    return `<section id="hero" class="pb-hero" data-section="hero"><div class="pb-container pb-hero-center"><span class="pb-eyebrow">Jurnal &amp; Penulisan</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pb-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a><div class="pb-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pb-img", "pb-fallback")}</div></div></section>`;
  }
  if (sec.type === "products" || sec.type === "services") {
    const cards = (sec.items ?? []).map((it) => `<article class="pb-post">${it.image_ref ? `<div class="pb-post-img">${renderImgOrFallback(ctx.media[it.image_ref], it.heading || brand, "pb-img", "pb-fallback")}</div>` : ""}<div class="pb-post-body"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pb-section" data-section="${sec.type}"><div class="pb-container"><div class="pb-head">${h}${d}</div><div class="pb-posts">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pb-section pb-cream" data-section="about"><div class="pb-container pb-split"><div class="pb-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pb-img", "pb-fallback")}</div><div>${h}${paras}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pb-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pb-img", "pb-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pb-section" data-section="gallery"><div class="pb-container"><div class="pb-head">${h}</div><div class="pb-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pb-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pb-section pb-cream" data-section="testimonials"><div class="pb-container"><div class="pb-head">${h}</div><div class="pb-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPersonalBlogPageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", items: "Artikel", services: "Topik", about: "Penulis", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pb-body">
<header class="pb-header" data-section="header"><div class="pb-container pb-nav-in"><a class="pb-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pb-nav">${navLinks}</nav><details class="pb-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pb-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pb-footer" id="contact" data-section="contact"><div class="pb-container pb-foot-in"><div><div class="pb-foot-brand">${escapeHtml(brand)}</div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="pb-btn" href="${wa}">Hubungi Penulis</a>` : ""}</div><div class="pb-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPersonalBlogCss(_t: TemplateConfig, primaryColor: string): string {
  const c = safeHex(primaryColor, "#78350F");
  return `:root{--pb-c:${c};--pb-cream:#FAF7F2;--pb-ink:#292524;--pb-muted:#57534E}*{box-sizing:border-box}.pb-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pb-ink);background:#fff;line-height:1.7;overflow-x:hidden}.pb-body h1,.pb-body h2,.pb-brand,.pb-foot-brand,.pb-post h3{font-family:Georgia,serif}.pb-container{max-width:860px;margin:0 auto;padding:0 24px}.pb-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:1px solid #E7E5E4}.pb-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:70px}.pb-brand{font-size:1.3rem;font-weight:700;color:var(--pb-ink);text-decoration:none}.pb-nav{display:flex;gap:22px}.pb-nav a{color:var(--pb-muted);text-decoration:none;font-size:.94rem}.pb-nav a[aria-current="page"],.pb-nav a:hover{color:var(--pb-c)}.pb-menu{display:none;position:relative}.pb-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #D6D3D1;border-radius:8px;display:flex}.pb-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E7E5E4;border-radius:10px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.pb-drawer a{color:var(--pb-ink);text-decoration:none;padding:6px}.pb-hero{padding:64px 0 40px;text-align:center}.pb-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.14em;font-size:.76rem;color:var(--pb-c);font-weight:700;margin-bottom:10px}.pb-hero h1{margin:0 auto 14px;max-width:680px;font-size:clamp(2rem,4.4vw,3rem);line-height:1.18}.pb-hero p{margin:0 auto 22px;max-width:560px;color:var(--pb-muted)}.pb-btn{display:inline-block;padding:11px 24px;background:var(--pb-c);color:#fff;text-decoration:none;font-weight:600;border-radius:6px}.pb-hero-img{margin-top:32px;border-radius:12px;overflow:hidden;aspect-ratio:16/9}.pb-img{width:100%;height:100%;object-fit:cover;display:block}.pb-section{padding:64px 0}.pb-cream{background:var(--pb-cream)}.pb-head{margin-bottom:28px}.pb-head h2,.pb-split h2{margin:0 0 8px;font-size:1.8rem}.pb-lead{margin:0;color:var(--pb-muted)}.pb-posts{display:flex;flex-direction:column;gap:28px}.pb-post{display:grid;grid-template-columns:240px 1fr;gap:24px;align-items:center;border-bottom:1px solid #E7E5E4;padding-bottom:28px}.pb-post-img{border-radius:10px;overflow:hidden;aspect-ratio:4/3}.pb-post-body h3{margin:0 0 8px;font-size:1.3rem}.pb-post-body p{margin:0;color:var(--pb-muted)}.pb-split{display:grid;grid-template-columns:1fr 1.2fr;gap:36px;align-items:center}.pb-about-img{border-radius:12px;overflow:hidden;aspect-ratio:4/3}.pb-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.pb-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}.pb-tile{margin:0;border-radius:10px;overflow:hidden;aspect-ratio:4/3}.pb-quote{margin:0;background:#fff;border-left:3px solid var(--pb-c);padding:20px}.pb-quote p{margin:0 0 8px;font-family:Georgia,serif}.pb-quote cite{font-style:normal;color:var(--pb-c);font-weight:700}.pb-footer{background:var(--pb-ink);color:#FAF7F2;padding:44px 0 22px;text-align:center}.pb-foot-in{display:flex;flex-direction:column;align-items:center;gap:12px;padding-bottom:20px;border-bottom:1px solid #44403C}.pb-foot-brand{font-size:1.25rem}.pb-footer a{color:#FDE68A;text-decoration:none}.pb-footer .pb-btn{color:#fff}.pb-copy{font-size:.82rem;color:#A8A29E;padding-top:16px}.pb-fallback{display:flex;align-items:center;justify-content:center;background:#E7E5E4;color:#57534E;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:760px){.pb-post,.pb-split,.pb-grid3,.pb-grid2{grid-template-columns:1fr}.pb-nav{display:none}.pb-menu{display:block}}`.trim();
}
