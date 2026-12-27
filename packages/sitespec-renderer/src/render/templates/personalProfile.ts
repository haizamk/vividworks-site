import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import { ICON_MENU_SVG, brandName, buildStandardNav, escapeExternalHref, escapeLinkHref, renderImgOrFallback, resolvePrimaryCta, safeHex } from "./sharedHelpers.js";

function renderSection(sec: SiteSpecSection, ctx: RenderContext, brand: string): string {
  const h = sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : "";
  const d = sec.description ? `<p class="pf-lead">${escapeHtml(sec.description)}</p>` : "";
  if (sec.type === "hero") {
    const cta = resolvePrimaryCta(ctx, "Berhubung");
    return `<section id="hero" class="pf-hero" data-section="hero"><div class="pf-container pf-hero-center"><div class="pf-avatar">${renderImgOrFallback(sec.image_ref ? ctx.media[sec.image_ref] : undefined, sec.heading || brand, "pf-img", "pf-fallback")}</div><span class="pf-eyebrow">Profil Digital</span><h1>${escapeHtml(sec.heading || brand)}</h1>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}<a class="pf-btn" href="${escapeLinkHref(cta.href)}">${escapeHtml(cta.label)}</a></div></section>`;
  }
  if (sec.type === "services" || sec.type === "products") {
    const cards = (sec.items ?? []).map((it) => `<article class="pf-card"><h3>${escapeHtml(it.heading || "")}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</article>`).join("");
    return `<section id="${sec.type === "services" ? "servis" : "produk"}" class="pf-section" data-section="${sec.type}"><div class="pf-container"><div class="pf-head">${h}${d}</div><div class="pf-stack">${cards}</div></div></section>`;
  }
  if (sec.type === "about") {
    const paras = (sec.description || "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    return `<section id="about" class="pf-section pf-soft" data-section="about"><div class="pf-container">${h}${paras}</div></section>`;
  }
  if (sec.type === "gallery") {
    const tiles = (sec.items ?? []).map((it) => `<figure class="pf-tile">${renderImgOrFallback(it.image_ref ? ctx.media[it.image_ref] : undefined, it.heading || brand, "pf-img", "pf-fallback")}</figure>`).join("");
    return `<section id="gallery" class="pf-section" data-section="gallery"><div class="pf-container"><div class="pf-head">${h}</div><div class="pf-grid2">${tiles}</div></div></section>`;
  }
  if (sec.type === "testimonials") {
    const quotes = (sec.items ?? []).map((it) => `<blockquote class="pf-quote"><p>"${escapeHtml(it.description || "")}"</p><cite>${escapeHtml(it.heading || "")}</cite></blockquote>`).join("");
    return `<section id="testimonials" class="pf-section pf-soft" data-section="testimonials"><div class="pf-container"><div class="pf-head">${h}</div><div class="pf-stack">${quotes}</div></div></section>`;
  }
  return "";
}

export function renderPersonalProfilePageHtml(spec: SiteSpecV11, page: SiteSpecPage, ctx: RenderContext, _t: TemplateConfig, cssHref: string): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Pautan", items: "Sorotan", about: "Bio", contact: "Hubungi" });
  const navLinks = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const wa = ctx.project.primary_whatsapp ? escapeExternalHref(`https://wa.me/${String(ctx.project.primary_whatsapp).replace(/\D/g, "")}`) : "";
  const tel = ctx.project.primary_phone ? escapeExternalHref(`tel:${String(ctx.project.primary_phone).replace(/[^\d+]/g, "")}`) : "";
  return `<!doctype html><html lang="${escapeHtml(spec.site.language || "ms")}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title><link rel="stylesheet" href="${escapeHtml(cssHref)}" /></head><body class="pf-body">
<header class="pf-header" data-section="header"><div class="pf-container pf-nav-in"><a class="pf-brand" href="#hero">${escapeHtml(brand)}</a><nav class="pf-nav">${navLinks}</nav><details class="pf-menu"><summary aria-label="Menu">${ICON_MENU_SVG}</summary><div class="pf-drawer">${navLinks}</div></details></div></header>
<main>${page.sections.map((s) => renderSection(s, ctx, brand)).join("\n")}</main>
<footer class="pf-footer" id="contact" data-section="contact"><div class="pf-container pf-foot-in"><div><div class="pf-foot-brand">${escapeHtml(brand)}</div>${tel ? `<p><a href="${tel}">${escapeHtml(String(ctx.project.primary_phone || ""))}</a></p>` : ""}</div>${wa ? `<a class="pf-btn" href="${wa}">WhatsApp</a>` : ""}</div><div class="pf-copy">&copy; 2026 ${escapeHtml(brand)}.</div></footer>
</body></html>`;
}

export function buildPersonalProfileCss(_t: TemplateConfig, primaryColor: string): string {
  const p = safeHex(primaryColor, "#6366F1");
  return `:root{--pf-p:${p};--pf-soft:#F5F3FF;--pf-ink:#1E1B4B;--pf-muted:#4B5563}*{box-sizing:border-box}.pf-body{margin:0;font-family:"Inter",system-ui,sans-serif;color:var(--pf-ink);background:#fff;line-height:1.65;overflow-x:hidden}.pf-container{max-width:760px;margin:0 auto;padding:0 24px}.pf-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:1px solid #EDE9FE}.pf-nav-in{display:flex;align-items:center;justify-content:space-between;min-height:66px}.pf-brand{font-weight:800;font-size:1.08rem;color:var(--pf-ink);text-decoration:none}.pf-nav{display:flex;gap:18px}.pf-nav a{color:var(--pf-muted);text-decoration:none;font-weight:600;font-size:.9rem}.pf-nav a[aria-current="page"],.pf-nav a:hover{color:var(--pf-p)}.pf-menu{display:none;position:relative}.pf-menu summary{list-style:none;cursor:pointer;padding:8px;border:1px solid #DDD6FE;border-radius:8px;display:flex}.pf-drawer{position:absolute;right:0;top:46px;background:#fff;border:1px solid #EDE9FE;border-radius:10px;padding:12px;min-width:160px;display:flex;flex-direction:column;gap:8px}.pf-drawer a{color:var(--pf-ink);text-decoration:none;padding:6px}.pf-hero{padding:64px 0 48px;background:linear-gradient(180deg,#F5F3FF 0%,#FFFFFF 100%);text-align:center}.pf-avatar{width:132px;height:132px;border-radius:999px;overflow:hidden;margin:0 auto 20px;border:4px solid #fff;box-shadow:0 12px 28px rgba(99,102,241,.2)}.pf-img{width:100%;height:100%;object-fit:cover;display:block}.pf-eyebrow{display:inline-block;text-transform:uppercase;letter-spacing:.12em;font-size:.74rem;color:var(--pf-p);font-weight:700;margin-bottom:8px}.pf-hero h1{margin:0 0 12px;font-size:clamp(2rem,4vw,2.75rem);line-height:1.15}.pf-hero p{margin:0 auto 22px;max-width:520px;color:var(--pf-muted)}.pf-btn{display:inline-block;padding:12px 28px;border-radius:999px;background:var(--pf-p);color:#fff;text-decoration:none;font-weight:700}.pf-section{padding:52px 0}.pf-soft{background:var(--pf-soft)}.pf-head{margin-bottom:24px;text-align:center}.pf-head h2,.pf-soft h2{margin:0 0 8px;font-size:1.6rem}.pf-lead{margin:0;color:var(--pf-muted)}.pf-stack{display:flex;flex-direction:column;gap:14px}.pf-card{background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:20px 24px;text-align:center}.pf-card h3{margin:0 0 4px;font-size:1.08rem}.pf-card p{margin:0;color:var(--pf-muted);font-size:.93rem}.pf-grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}.pf-tile{margin:0;border-radius:14px;overflow:hidden;aspect-ratio:4/3}.pf-quote{margin:0;background:#fff;border-radius:14px;padding:20px;border:1px solid #EDE9FE}.pf-quote p{margin:0 0 8px}.pf-quote cite{font-style:normal;color:var(--pf-p);font-weight:700}.pf-footer{background:var(--pf-ink);color:#EDE9FE;padding:40px 0 22px;text-align:center}.pf-foot-in{display:flex;flex-direction:column;align-items:center;gap:12px;padding-bottom:20px;border-bottom:1px solid #312E81}.pf-foot-brand{font-size:1.15rem;font-weight:800}.pf-footer a{color:#C7D2FE;text-decoration:none}.pf-footer .pf-btn{color:#fff}.pf-copy{font-size:.82rem;color:#A5B4FC;padding-top:16px}.pf-fallback{display:flex;align-items:center;justify-content:center;background:#EDE9FE;color:#4338CA;font-size:.78rem;font-weight:600;text-align:center;padding:8px}@media(max-width:720px){.pf-grid2{grid-template-columns:1fr}.pf-nav{display:none}.pf-menu{display:block}}`.trim();
}
