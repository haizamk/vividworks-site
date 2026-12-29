/**
 * Dedicated renderer for GOSME Catalog Template #11 — Apex Consulting (`apex-consulting`).
 * Palette: Midnight Navy #0B1B36 | Electric Blue #2563EB | White #FFFFFF | Data-led geometric grid.
 */
import { resolveContactRef } from "../../contact/resolver.js";
import { escapeHtml } from "../../escape.js";
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection, SiteSpecV11 } from "../../types.js";
import {
  ICON_ARROW_SVG,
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
  "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap";

export function renderApexConsultingPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssHref: string,
): string {
  const brand = brandName(ctx);
  const nav = buildStandardNav(page, spec, { home: "Utama", services: "Keupayaan", items: "Kajian", about: "Firma", contact: "Hubungi" });
  const navHtml = nav.map((n) => `<a href="${escapeLinkHref(n.href)}"${n.current ? ' aria-current="page"' : ""}>${escapeHtml(n.label)}</a>`).join("");
  const cta = resolvePrimaryCta(ctx, "Konsultasi");
  const fontUrl = template.fontPairing?.googleFontsUrl ?? FONT_URL;

  const renderSection = (sec: SiteSpecSection): string => {
    if (sec.type === "hero") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="hero" class="ac-hero" data-section="hero">
  <div class="ac-container ac-hero-grid">
    <div class="ac-hero-copy">
      <span class="ac-tag">${escapeHtml(spec.site.category)}</span>
      <h1>${escapeHtml(sec.heading)}</h1>
      ${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}
      <a class="ac-btn" href="${escapeLinkHref(sec.cta?.href ?? "#servis")}"><span>${escapeHtml(sec.cta?.label ?? "Terokai Keupayaan")}</span>${ICON_ARROW_SVG}</a>
    </div>
    <div class="ac-hero-media">${renderImgOrFallback(src, sec.heading, "ac-img", "ac-fallback")}</div>
  </div>
</section>`;
    }
    if (sec.type === "services") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="servis" class="ac-section ac-caps" data-section="services"><div class="ac-container"><div class="ac-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="ac-grid3">${items.map((it, i) => `<article class="ac-cap"><span class="ac-num">0${i + 1}</span><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</article>`).join("")}</div></div></section>`;
    }
    if (sec.type === "products") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="produk" class="ac-section" data-section="products"><div class="ac-container"><div class="ac-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="ac-grid2">${items.map((it) => {
        const src = it.image_ref ? ctx.media[it.image_ref] : undefined;
        return `<article class="ac-case"><div class="ac-case-media">${renderImgOrFallback(src, it.heading, "ac-img", "ac-fallback")}</div><div class="ac-case-body"><h3>${escapeHtml(it.heading)}</h3>${it.description ? `<p>${escapeHtml(it.description)}</p>` : ""}</div></article>`;
      }).join("")}</div></div></section>`;
    }
    if (sec.type === "about") {
      const src = sec.image_ref ? ctx.media[sec.image_ref] : undefined;
      return `<section id="about" class="ac-section ac-about" data-section="about"><div class="ac-container ac-split"><div class="ac-about-media">${renderImgOrFallback(src, sec.heading, "ac-img", "ac-fallback")}</div><div><span class="ac-tag">Profil Firma</span><h2>${escapeHtml(sec.heading)}</h2>${sec.description ? `<p>${escapeHtml(sec.description)}</p>` : ""}</div></div></section>`;
    }
    if (sec.type === "gallery") {
      const tiles = (sec.items ?? []).map((it) => (it.image_ref && ctx.media[it.image_ref] ? `<figure class="ac-tile">${renderImgOrFallback(ctx.media[it.image_ref], it.heading, "ac-img", "ac-fallback")}</figure>` : "")).filter(Boolean).join("");
      return tiles ? `<section id="gallery" class="ac-section" data-section="gallery"><div class="ac-container"><div class="ac-head"><h2>${escapeHtml(sec.heading)}</h2></div><div class="ac-grid2">${tiles}</div></div></section>` : "";
    }
    if (sec.type === "testimonials") {
      const items = sec.items ?? [];
      if (!items.length) return "";
      return `<section id="testimonials" class="ac-section ac-caps" data-section="testimonials"><div class="ac-container"><div class="ac-grid2">${items.map((it) => `<blockquote class="ac-cap"><p>"${escapeHtml(it.description ?? "")}"</p><cite>${escapeHtml(it.heading)}</cite></blockquote>`).join("")}</div></div></section>`;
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
<body class="tpl-apex-consulting">
<header class="ac-header" data-section="header">
  <div class="ac-container ac-head-in">
    <a class="ac-brand" href="${page.slug === "home" ? "#hero" : "index.html"}">${escapeHtml(brand.toUpperCase())}</a>
    <nav class="ac-nav" aria-label="Navigasi utama">${navHtml}</nav>
    <div class="ac-act">
      <a class="ac-btn ac-btn-sm" href="${escapeLinkHref(cta.href)}"${/^https?:\/\//i.test(cta.href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(cta.label)}</a>
      <details class="ac-mob"><summary aria-label="Buka menu">${ICON_MENU_SVG}</summary><div class="ac-drawer">${navHtml}</div></details>
    </div>
  </div>
</header>
<main>${body}</main>
<footer class="ac-footer"${contactSec ? ' id="contact" data-section="contact"' : ' data-section="footer"'}>
  <div class="ac-container ac-foot-in">
    <div><div class="ac-foot-brand">${escapeHtml(brand.toUpperCase())}</div>${addr ? `<p>${escapeHtml(addr)}</p>` : ""}${hrs ? `<p>${escapeHtml(hrs)}</p>` : ""}</div>
    <div>${phone.status === "ok" ? `<p><a href="${escapeExternalHref(phone.href)}">${escapeHtml(ctx.project.primary_phone ?? phone.label)}</a></p>` : ""}${wa.status === "ok" ? `<a class="ac-btn" href="${escapeExternalHref(wa.href)}">Jadual Sesi</a>` : ""}</div>
  </div>
  <div class="ac-copy">&copy; ${new Date().getFullYear()} ${escapeHtml(brand)}. Hak Cipta Terpelihara.</div>
</footer>
</body>
</html>`;
}

export function buildApexConsultingCss(template: TemplateConfig, primaryColor: string): string {
  const navy = "#0B1B36";
  const blue = safeHex(primaryColor, "#2563EB");
  const display = template.fontPairing?.display ?? "'Space Grotesk', sans-serif";
  const body = template.fontPairing?.body ?? "'Inter', ui-sans-serif, system-ui, sans-serif";
  return `:root{--ac-navy:${navy};--ac-blue:${blue};--ac-ink:#0F172A;--ac-muted:#475569;--ac-line:#CBD5E1}
*,*::before,*::after{box-sizing:border-box}
body.tpl-apex-consulting{margin:0;background:#fff;color:var(--ac-ink);font-family:${body};line-height:1.58}
.ac-container{width:min(1140px,100% - 2rem);margin:0 auto}
.ac-header{background:var(--ac-navy);color:#fff;position:sticky;top:0;z-index:30;border-bottom:1px solid rgba(255,255,255,.1)}
.ac-head-in{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:66px}
.ac-brand{font-family:${display};font-size:1rem;font-weight:700;letter-spacing:.08em;color:#fff;text-decoration:none}
.ac-nav{display:flex;gap:1.5rem}
.ac-nav a{color:rgba(255,255,255,.8);text-decoration:none;font-size:.88rem;font-weight:500}
.ac-nav a[aria-current="page"],.ac-nav a:hover{color:#fff}
.ac-act{display:flex;align-items:center;gap:.6rem}
.ac-btn{display:inline-flex;align-items:center;gap:.45rem;padding:.72rem 1.35rem;border-radius:6px;background:var(--ac-blue);color:#fff;text-decoration:none;font-weight:600;font-size:.88rem}
.ac-btn-sm{padding:.48rem 1rem;font-size:.8rem}
.ac-mob{display:none;position:relative}
.ac-mob summary{list-style:none;cursor:pointer;color:#fff;display:inline-flex;padding:.3rem}
.ac-mob summary::-webkit-details-marker{display:none}
.ac-drawer{position:absolute;right:0;top:120%;background:var(--ac-navy);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:1rem;min-width:190px;display:flex;flex-direction:column;gap:.7rem}
.ac-drawer a{color:#fff;text-decoration:none}
.ac-hero{background:var(--ac-navy);color:#fff;padding:4rem 0}
.ac-hero-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.75rem;align-items:center}
.ac-tag{display:inline-block;font-size:.7rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#60A5FA;margin-bottom:.65rem}
.ac-hero h1{margin:0 0 .9rem;font-family:${display};font-size:clamp(2.1rem,4.4vw,3.2rem);line-height:1.08;color:#fff}
.ac-hero p{margin:0 0 1.6rem;color:rgba(255,255,255,.8);max-width:44ch}
.ac-hero-media{border-radius:8px;overflow:hidden;border:1px solid rgba(255,255,255,.18);aspect-ratio:16/10}
.ac-img{width:100%;height:100%;object-fit:cover;display:block}
.ac-section{padding:3.75rem 0}
.ac-caps{background:#F1F5F9}
.ac-head{margin-bottom:2rem}
.ac-head h2{margin:0;font-family:${display};font-size:1.95rem;color:var(--ac-navy)}
.ac-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem}
.ac-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5rem}
.ac-cap{background:#fff;border:1px solid var(--ac-line);border-top:3px solid var(--ac-blue);border-radius:6px;padding:1.4rem;margin:0}
.ac-num{font-family:${display};font-size:.82rem;font-weight:700;color:var(--ac-blue)}
.ac-cap h3{margin:.35rem 0 .4rem;font-size:1.05rem;color:var(--ac-navy)}
.ac-cap p{margin:0;color:var(--ac-muted);font-size:.88rem}
.ac-case{border:1px solid var(--ac-line);border-radius:8px;overflow:hidden;background:#fff}
.ac-case-media{aspect-ratio:4/3;overflow:hidden}
.ac-case-body{padding:1.2rem}
.ac-case-body h3{margin:0 0 .35rem;color:var(--ac-navy)}
.ac-case-body p{margin:0;color:var(--ac-muted);font-size:.88rem}
.ac-about{background:#F8FAFC;border-top:1px solid var(--ac-line)}
.ac-split{display:grid;grid-template-columns:1fr 1fr;gap:2.5rem;align-items:center}
.ac-about-media{border-radius:8px;overflow:hidden;aspect-ratio:4/3}
.ac-about h2{margin:.35rem 0 .7rem;font-family:${display};font-size:1.9rem;color:var(--ac-navy)}
.ac-about p{margin:0;color:var(--ac-muted)}
.ac-tile{margin:0;border-radius:8px;overflow:hidden;aspect-ratio:4/3}
.ac-footer{background:var(--ac-navy);color:rgba(255,255,255,.85);padding:2.75rem 0 1.4rem}
.ac-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem;padding-bottom:1.4rem;border-bottom:1px solid rgba(255,255,255,.14)}
.ac-foot-brand{font-family:${display};font-size:1.1rem;font-weight:700;letter-spacing:.08em;color:#fff;margin-bottom:.4rem}
.ac-footer p{margin:0 0 .3rem;font-size:.85rem}
.ac-footer a{color:#fff;text-decoration:none}
.ac-copy{width:min(1140px,100% - 2rem);margin:1.1rem auto 0;text-align:center;font-size:.76rem;color:rgba(255,255,255,.62)}
.ac-fallback{display:flex;align-items:center;justify-content:center;background:#1E293B;color:rgba(255,255,255,.7);font-size:.8rem;padding:1rem;text-align:center}
@media(max-width:780px){.ac-nav,.ac-act>.ac-btn{display:none}.ac-mob{display:inline-block}.ac-hero-grid,.ac-grid3,.ac-grid2,.ac-split{grid-template-columns:1fr}.ac-hero{padding:2.5rem 0}.ac-section{padding:2.75rem 0}}
`;
}
