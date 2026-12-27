import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pr-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Hubungi Saya");
    return `<section id="hero" class="pr-hero" data-section="hero"><div class="pr-container pr-hero-grid"><div><span class="pr-eyebrow">Profil &amp; Resume Profesional</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pr-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div><div class="pr-hero-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pr-img", "pr-fallback")}</div></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const rows = (sec.items ?? []).map((it) => `<div class="pr-row"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pr-section${sec.type === "products" ? " pr-paper" : ""}" data-section="${sec.type}"><div class="pr-container"><div class="pr-head">${h}${d}</div><div class="pr-rows">${rows}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pr-section pr-paper" data-section="about"><div class="pr-container pr-split"><div>${h}${paras}</div><div class="pr-about-img">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pr-img", "pr-fallback")}</div></div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pr-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pr-img", "pr-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pr-section" data-section="gallery"><div class="pr-container"><div class="pr-head">${h}</div><div class="pr-grid3">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pr-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pr-section pr-paper" data-section="testimonials"><div class="pr-container"><div class="pr-head">${h}</div><div class="pr-grid2">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderProfessionalResumePageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Profil", services: "Pengalaman", items: "Kemahiran", about: "Tentang", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pr-body">
<header class="pr-header" data-section="header"><div class="pr-container pr-nav-in"><a class="pr-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pr-nav">${navLinks}</nav><details class="pr-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pr-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pr-footer" id="contact" data-section="contact"><div class="pr-container pr-foot-in"><div><div class="pr-foot-brand">${escapeHtml(brand)}</div>${ctx.project.business_address ? `<p>${escapeHtml(ctx.project.business_address)}</p>` : ""}</div><div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}${wa ? `<a class="pr-btn" href="${wa}">WhatsApp Saya</a>` : ""}</div></div><div class="pr-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildProfessionalResumeCss(_t: TemplateConfig, primaryColor: string): string {
  const s = safeHex(primaryColor, "#1E40AF");
  return `:root{--pr-accent:${s};--pr-ink:#0F172A;--pr-paper:#F8FAFC;--pr-muted:#475569}*{box-sizing:border-box}.pr-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pr-ink);background:#fff;line-height:1.65;overflow-x:hidden}.pr-container{max-width:980px;margin:0 auto;padding:0 24px}.pr-header{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid #E2E8F0}.pr-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:68px}.pr-brand{font-weight:800;font-size:1.1rem;color:var(--pr-ink);text-decoration:none}.pr-nav{display:flex;gap:22px}.pr-nav a{color:var(--pr-muted);text-decoration:none;font-weight:600;font-size:.92rem}.pr-nav a[aria-current="page"],.pr-nav a:hover{color:var(--pr-accent)}.pr-menu{display:none;position:relative}.pr-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #CBD5E1;border-radius:8px;display:flex}.pr-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:12px;min-width:170px;display:flex;flex-direction:column;gap:8px}.pr-drawer a{color:var(--pr-ink);text-decoration:none;padding:6px}.pr-hero{padding:64px 0;border-bottom:1px solid #E2E8F0}.pr-hero-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:40px;align-items:center}.pr-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.12em;font-size:.76rem;color:var(--pr-accent);font-weight:700;margin-bottom:10px}.pr-hero h1{margin:0 0 12px;font-size:clamp(2rem,4vw,2.9rem);line-height:1.12}.pr-hero p{margin:0 0 22px;color:var(--pr-muted)}.pr-btn{display:inline-block;padding:11px 22px;background:var(--pr-accent);color:#fff;text-decoration:none;font-weight:700;border-radius:8px;font-size:.92rem}.pr-hero-img{border-radius:18px;overflow:hidden;aspect-ratio:4/4.3;background:var(--pr-paper)}.pr-img{width:100%;height:100%;object-fit:cover;display:block}.pr-section{padding:64px 0}.pr-paper{background:var(--pr-paper)}.pr-head{max-width:650px;margin-bottom:28px}.pr-head h2,.pr-split h2{margin:0 0 8px;font-size:1.75rem}.pr-lead{margin:0;color:var(--pr-muted)}.pr-rows{border-top:1px solid #E2E8F0}.pr-row{padding:20px 0;border-bottom:1px solid #E2E8F0}.pr-row h3{margin:0 0 6px;font-size:1.1rem}.pr-row p{margin:0;color:var(--pr-muted)}.pr-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.pr-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}.pr-split{display:grid;grid-template-columns:1.1fr .9fr;gap:36px;align-items:center}.pr-about-img{border-radius:14px;overflow:hidden;aspect-ratio:4/3}.pr-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}.pr-quote{margin:0;background:#fff;border-left:3px solid var(--pr-accent);padding:20px}.pr-quote p{margin:0 0 8px}.pr-quote cite{font-style:normal;color:var(--pr-accent);font-weight:700;font-size:.9rem}.pr-footer{background:var(--pr-ink);color:#E2E8F0;padding:44px 0 22px}.pr-foot-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:22px;border-bottom:1px solid #1E293B}.pr-foot-brand{font-size:1.15rem;font-weight:800;color:#fff;margin-bottom:6px}.pr-footer a{color:#93C5FD;text-decoration:none}.pr-footer .pr-btn{color:#fff}.pr-copy{text-align:center;font-size:.82rem;color:#94A3B8;padding-top:16px}.pr-fallback{display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:.85rem;font-weight:600;text-align:center;padding:12px}@media(max-width:860px){.pr-hero-grid,.pr-split,.pr-grid3,.pr-grid2{grid-template-columns:1fr}.pr-nav{display:none}.pr-menu{display:block}}`.trim();
}
