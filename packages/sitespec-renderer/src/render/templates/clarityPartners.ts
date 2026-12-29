/**
 * Dedicated renderer for GOSME Catalog Template #12 — Clarity Partners (`clarity-partners`).
 * Palette: Slate #334155 | Sage #5B7A67 | Cream #F8F7F2 | Approachable process-timeline advisory.
 */
import { resolveContactRef } from "../../contact/resolver.js";
import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import {
  ICON_MENU_SVG,
  brandName,
  buildStandardNav,
  escapeExternalHref,
  escapeLinkHref,
  renderImgOrFallback,
  resolvePrimaryCta,
  safeHex,
} from "./sharedHelpers.js";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Lora:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

export function renderClarityPartnersPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssHref: string,
): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Proses", items: "Bidang", about: "Kami", contact: "Hubungi" });
  const navHtml = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const cta = resolvePrimaryCta(ctx, "Berbincang");
  const fontUrl = template.fontPairing?.googleFontsUrl ?? FONT_URL;

  const renderSection = (sec: SiteSpecSection): string => {
    if (sec.type === "hero") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="hero" class="cp-hero" data-section="hero">
  <div class="cp-container">
    <div class="cp-hero-top">
      <span class="cp-eyebrow">${escapeHtml(spec.site.category)}</span>
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="cp-btn" href="${escapeLinkHref(sec.cta?.href ?? "#servis")}">${escapeHtml(sec.cta?.label ?? "Ketahui Pendekatan Kami")}</a>
    </div>
    <div class="cp-hero-img-box">${renderImgOrFallback(src, sec.heading, "cp-img", "cp-fallback")}</div>
  </div>
</section>`;
    }
    if (sec.type === "services") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="servis" class="cp-section cp-white" data-section="services"><div class="cp-container"><div class="cp-head"><h2>${escapeHtml(sec.heading)}</h2></div><ol class="cp-timeline">${items.map((it, i) => `<li class="cp-step"><span class="cp-step-num">${i + 1}</span><div><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></li>`).join("")}</ol></div></section>`;
    }
    if (sec.type === "products") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="produk" class="cp-section" data-section="products"><div class="cp-container"><div class="cp-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="cp-grid2">${items.map((it) => {
        const src = it.image_ref ? ctx.media[it.image_ref] : undefined;
        return `<article class="cp-card"><div class="cp-card-media">${renderImgOrFallback(src, it.heading, "cp-img", "cp-fallback")}</div><div class="cp-card-body"><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`;
      }).join("")}</div></div></section>`;
    }
    if (sec.type === "about") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="about" class="cp-section cp-white" data-section="about"><div class="cp-container cp-split"><div><h2>${escapeHtml(sec.heading)}</h2>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}</div><div class="cp-about-media">${renderImgOrFallback(src, sec.heading, "cp-img", "cp-fallback")}</div></div></section>`;
    }
    if (sec.type === "gallery") {
      const tiles = (sec.items ?? []).map((it) => (it.image_ref && ctx.media[it.image_ref] ? `<figure class="cp-tile">${renderImgOrFallback(ctx.media[it.image_ref], it.heading, "cp-img", "cp-fallback")}</figure>` : "")).filter(Boolean).join("");
      return tiles ? `<section id="gallery" class="cp-section" data-section="gallery"><div class="cp-container"><div class="cp-grid2">${tiles}</div></div></section>` : "";
    }
    if (sec.type === "testimonials") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="testimonials" class="cp-section cp-sage-band" data-section="testimonials"><div class="cp-container"><div class="cp-grid2">${items.map((it) => `<blockquote class="cp-quote"><p>"${escapeHtml(it.description ?? "")}"</p><cite>${escapeHtml(it.heading)}</cite></blockquote>`).join("")}</div></div></section>`;
    }
    return "";
  };

  const contactSec = page.sections.find((s) => s.type === "contact");
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const phone = resolveContactRef("primary_phone", ctx.project);
  const addr = ctx.project.business_address?.trim() ?? "";
  const hrs = ctx.project.operating_hours?.trim() ?? "";
  const body = page.sections.filter((s) => s.type !== "contact").map(renderSection).join("\n");

  return `<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(page.title)} — ${escapeHtml(brand)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${escapeHtml(fontUrl)}" />
  <link rel="stylesheet" href="${escapeHtml(cssHref)}" />
</head>
<body class="tpl-clarity-partners">
<header class="cp-header" data-section="header">
  <div class="cp-container cp-head-in">
    <a class="cp-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">${escapeHtml(brand)}</a>
    <nav class="cp-nav" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="cp-act">
      <a class="cp-btn cp-btn-sm" href="${escapeLinkHref(cta.href)}"${/^https?:\/\//i.test(cta.href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(cta.label)}</a>
      <details class="cp-mob"><summary aria-label="Buka menu">${ICON_MENU_SVG}</summary><div class="cp-drawer">${navHtml}</div></details>
    </div>
  </div>
</header>
<main>${body}</main>
<footer class="cp-footer"${contactSec ? ' id="contact" data-section="contact"' : ' data-section="footer"'}>
  <div class="cp-container cp-foot-in">
    <div><div class="cp-foot-brand">${escapeHtml(brand)}</div>${addr ? `<p>${escapeHtml(addr)}</p>` : ""}${hrs ? `<p>${escapeHtml(hrs)}</p>` : ""}</div>
    <div>${phone.status === "ok" ? `<p><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}${wa.status === "ok" ? `<a class="cp-btn cp-btn-sage" href="${escapeExternalHref(wa.href)}">WhatsApp Kami</a>` : ""}</div>
  </div>
  <div class="cp-copy">&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</div>
</footer>
</body>
</html>`;
}

export function buildClarityPartnersCss(template: TemplateConfig, primaryColor: string): string {
  const slate = "#334155";
  const sage = safeHex(primaryColor, "#5B7A67");
  const cream = "#F8F7F2";
  const display = template.fontPairing?.display ?? "'Lora', Georgia, serif";
  const body = template.fontPairing?.body ?? "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";
  return `:root{--cp-slate:${slate};--cp-sage:${sage};--cp-cream:${cream};--cp-muted:#5B6570;--cp-line:#E2DFD5}
*,*::before,*::after{box-sizing:border-box}
body.tpl-clarity-partners{margin:0;background:var(--cp-cream);color:var(--cp-slate);font-family:${body};line-height:1.6}
.cp-container{width:min(1080px,100% - 2rem);margin:0 auto}
.cp-header{background:var(--cp-cream);border-bottom:1px solid var(--cp-line);position:sticky;top:0;z-index:30}
.cp-head-in{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:66px}
.cp-brand{font-family:${display};font-size:1.25rem;font-weight:700;color:var(--cp-slate);text-decoration:none}
.cp-nav{display:flex;gap:1.5rem}
.cp-nav a{color:var(--cp-slate);text-decoration:none;font-size:.88rem;font-weight:500}
.cp-nav a[aria-current="page"],.cp-nav a:hover{color:var(--cp-sage)}
.cp-act{display:flex;align-items:center;gap:.6rem}
.cp-btn{display:inline-flex;align-items:center;padding:.7rem 1.4rem;border-radius:10px;background:var(--cp-slate);color:#fff;text-decoration:none;font-weight:600;font-size:.88rem}
.cp-btn-sm{padding:.48rem 1rem;font-size:.8rem}
.cp-btn-sage{background:var(--cp-sage);color:#fff}
.cp-mob{display:none;position:relative}
.cp-mob summary{list-style:none;cursor:pointer;display:inline-flex;padding:.3rem}
.cp-mob summary::-webkit-details-marker{display:none}
.cp-drawer{position:absolute;right:0;top:120%;background:#fff;border:1px solid var(--cp-line);border-radius:10px;padding:1rem;min-width:190px;display:flex;flex-direction:column;gap:.7rem;box-shadow:0 12px 28px rgba(51,65,85,.12)}
.cp-drawer a{color:var(--cp-slate);text-decoration:none}
.cp-hero{padding:3.25rem 0 2.5rem}
.cp-hero-top{text-align:center;max-width:680px;margin:0 auto 2rem}
.cp-eyebrow{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--cp-sage);margin-bottom:.6rem}
.cp-hero h1{margin:0 0 .8rem;font-family:${display};font-size:clamp(2.1rem,4.5vw,3.1rem);line-height:1.12;color:var(--cp-slate)}
.cp-hero p{margin:0 auto 1.4rem;color:var(--cp-muted);max-width:52ch}
.cp-hero-img-box{border-radius:16px;overflow:hidden;border:1px solid var(--cp-line);aspect-ratio:16/7.5;box-shadow:0 12px 30px rgba(51,65,85,.08)}
.cp-img{width:100%;height:100%;object-fit:cover;display:block}
.cp-section{padding:3.75rem 0}
.cp-white{background:#fff}
.cp-head{margin-bottom:2rem}
.cp-head h2{margin:0;font-family:${display};font-size:1.95rem}
.cp-timeline{list-style:none;margin:0;padding:0;display:grid;gap:1.1rem}
.cp-step{display:flex;gap:1.2rem;align-items:flex-start;padding:1.15rem 1.3rem;border:1px solid var(--cp-line);border-left:4px solid var(--cp-sage);border-radius:10px;background:var(--cp-cream)}
.cp-step-num{width:30px;height:30px;border-radius:999px;background:var(--cp-sage);color:#fff;font-weight:700;font-size:.86rem;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.cp-step h3{margin:0 0 .25rem;font-size:1rem}
.cp-step p{margin:0;color:var(--cp-muted);font-size:.88rem}
.cp-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5rem}
.cp-card{background:#fff;border:1px solid var(--cp-line);border-radius:14px;overflow:hidden}
.cp-card-media{aspect-ratio:4/3;overflow:hidden}
.cp-card-body{padding:1.2rem}
.cp-card-body h3{margin:0 0 .3rem;font-family:${display};font-size:1.2rem}
.cp-card-body p{margin:0;color:var(--cp-muted);font-size:.88rem}
.cp-split{display:grid;grid-template-columns:1fr 1fr;gap:2.5rem;align-items:center}
.cp-about-media{border-radius:14px;overflow:hidden;aspect-ratio:4/3}
.cp-sage-band{background:#EBF0EC}
.cp-quote{background:#fff;border:1px solid var(--cp-line);border-radius:12px;padding:1.25rem;margin:0}
.cp-tile{margin:0;border-radius:12px;overflow:hidden;aspect-ratio:4/3}
.cp-footer{background:var(--cp-slate);color:rgba(255,255,255,.88);padding:2.6rem 0 1.4rem}
.cp-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem;padding-bottom:1.4rem;border-bottom:1px solid rgba(255,255,255,.15)}
.cp-foot-brand{font-family:${display};font-size:1.35rem;color:#fff;margin-bottom:.35rem}
.cp-footer p{margin:0 0 .3rem;font-size:.85rem}
.cp-footer a{color:#fff;text-decoration:none}
.cp-copy{width:min(1080px,100% - 2rem);margin:1.1rem auto 0;text-align:center;font-size:.76rem;color:rgba(255,255,255,.65)}
.cp-fallback{display:flex;align-items:center;justify-content:center;background:#EAE8E0;color:var(--cp-muted);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:780px){.cp-nav,.cp-act>.cp-btn{display:none}.cp-mob{display:inline-block}.cp-grid2,.cp-split{grid-template-columns:1fr}.cp-hero-img-box{aspect-ratio:16/10}.cp-section{padding:2.75rem 0}}
`;
}
