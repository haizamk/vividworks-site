import type { FontToken } from "../types.js";
import type { TemplateConfig } from "../templates/config.js";
import { buildArchetypeFoundationCss } from "./archetypes.js";
import { buildSajianSignatureCss } from "./templates/sajianSignature.js";
import { buildRetailAvenueCss } from "./templates/retailAvenue.js";
import { buildMaisonEleganceCss } from "./templates/maisonElegance.js";
import { buildPrestigeAdvisoryCss } from "./templates/prestigeAdvisory.js";
import { buildUrbanBistroCss } from "./templates/urbanBistro.js";
import { buildRasaArtisanCss } from "./templates/rasaArtisan.js";
import { buildUrbanMartCss } from "./templates/urbanMart.js";
import { buildDailyEssentialsCss } from "./templates/dailyEssentials.js";
import { CATALOG_TEMPLATE_RENDERERS } from "./templates/catalogRegistry.js";

const FONT_STACKS: Record<FontToken, string> = {
  "sans-modern": "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
  "sans-classic": "'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
  "serif-elegant": "Georgia, 'Iowan Old Style', 'Times New Roman', 'Noto Serif', serif",
};

export function buildSiteCss(
  template: TemplateConfig,
  primaryColor: string,
  fontToken: FontToken,
): string {
  // Dedicated Master Mockup stylesheet for Flagship Template #1
  if (template.id === "sajian-signature") {
    return buildSajianSignatureCss(template, primaryColor);
  }
  if (template.id === "retail-avenue") {
    return buildRetailAvenueCss(template, primaryColor);
  }
  if (template.id === "maison-elegance") {
    return buildMaisonEleganceCss(template, primaryColor);
  }
  if (template.id === "prestige-advisory") {
    return buildPrestigeAdvisoryCss(template, primaryColor);
  }
  if (template.id === "urban-bistro") {
    return buildUrbanBistroCss(template, primaryColor);
  }
  if (template.id === "rasa-artisan") {
    return buildRasaArtisanCss(template, primaryColor);
  }
  if (template.id === "urban-mart") {
    return buildUrbanMartCss(template, primaryColor);
  }
  if (template.id === "daily-essentials") {
    return buildDailyEssentialsCss(template, primaryColor);
  }
  const catalogRenderer = CATALOG_TEMPLATE_RENDERERS[template.id];
  if (catalogRenderer) {
    return catalogRenderer.buildCss(template, primaryColor);
  }

  const font = FONT_STACKS[fontToken];
  const bg = template.bg ?? "#ffffff";
  const surface = template.surface ?? "#ffffff";
  const headerBg = template.headerBg ?? "#ffffff";
  const headerInk = template.headerInk ?? "#0f172a";
  const ink = template.ink ?? "#0f172a";
  const muted = template.muted ?? "#475569";
  const border = template.border ?? "#e2e8f0";
  const accent = template.accent ?? primaryColor;
  const radius = template.radius ?? "0.75rem";
  const isDarkHeader = headerBg.toLowerCase() !== "#ffffff" && headerBg.toLowerCase() !== bg.toLowerCase();
  const displayFont = template.fontPairing?.display ?? font;
  const bodyFont = template.fontPairing?.body ?? font;

  const archetypeCss = buildArchetypeFoundationCss(template);

  const lines = [
    archetypeCss,
    `html{--vw-primary:${primaryColor};--vw-accent:${accent};--vw-font:${bodyFont};--vw-font-display:${displayFont};--vw-font-body:${bodyFont};--vw-bg:${bg};--vw-surface:${surface};--vw-header-bg:${headerBg};--vw-header-ink:${headerInk};--vw-ink:${ink};--vw-muted:${muted};--vw-border:${border};--vw-radius:${radius};scroll-behavior:smooth}`,
    `*{box-sizing:border-box}`,
    `body{margin:0;font-family:var(--vw-font);color:var(--vw-ink);background:var(--vw-bg);line-height:1.6;-webkit-font-smoothing:antialiased}`,
    `.site-header{padding:1.1rem 1.5rem;background:var(--vw-header-bg);color:var(--vw-header-ink);border-bottom:1px solid ${isDarkHeader ? "rgba(255,255,255,.12)" : "var(--vw-border)"};display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.85rem;position:sticky;top:0;z-index:20}`,
    `.site-brand{font-weight:800;font-size:1.15rem;letter-spacing:-.02em;color:var(--vw-header-ink);text-decoration:none}`,
    `.site-nav{display:flex;flex-wrap:wrap;gap:.5rem 1.15rem;list-style:none;margin:0;padding:0;align-items:center}`,
    `.site-nav a{color:${isDarkHeader ? "rgba(255,255,255,.84)" : "var(--vw-muted)"};text-decoration:none;font-size:.95rem;transition:color .15s ease,background .15s ease,border-color .15s ease}`,
    `.site-nav a:hover,.site-nav a:focus,.site-nav a[aria-current="page"]{color:${isDarkHeader ? "#ffffff" : "var(--vw-primary)"}}`,
    `.site-main{max-width:72rem;margin:0 auto;padding:1.5rem 1.25rem 3rem}`,
    `.section{padding:2.75rem 0;border-bottom:1px solid color-mix(in srgb,var(--vw-border) 70%,transparent)}`,
    `.section:last-child{border-bottom:none}`,
    `.section h2{margin:0 0 .85rem;font-size:clamp(1.45rem,2.6vw,1.95rem);line-height:1.22;letter-spacing:-.02em}`,
    `.section p{margin:0 0 1.1rem;color:var(--vw-muted);max-width:65ch}`,
    `.cta-row{margin-top:1.35rem;display:flex;flex-wrap:wrap;gap:.75rem;align-items:center}`,
    `.btn{display:inline-block;padding:.75rem 1.35rem;border-radius:calc(var(--vw-radius) * .85);background:var(--vw-primary);color:#fff;text-decoration:none;font-weight:700;font-size:.95rem;box-shadow:0 4px 14px color-mix(in srgb,var(--vw-primary) 26%,transparent);transition:transform .15s ease,filter .15s ease}`,
    `.btn:hover,.btn:focus{filter:brightness(.94);transform:translateY(-1px)}`,
    `.btn-secondary{background:var(--vw-surface);color:var(--vw-primary);border:2px solid var(--vw-primary);box-shadow:none}`,
    `.grid{display:grid;gap:1.25rem;grid-template-columns:repeat(auto-fit,minmax(15.5rem,1fr));margin-top:1.25rem}`,
    `.card{padding:1.35rem;border-radius:var(--vw-radius);border:1px solid var(--vw-border);background:var(--vw-surface);transition:transform .18s ease,box-shadow .18s ease}`,
    `.card h3{margin:0 0 .5rem;font-size:1.1rem;line-height:1.3;color:var(--vw-ink)}`,
    `.card p{margin:0;color:var(--vw-muted);font-size:.94rem;line-height:1.55}`,
    `.section-testimonials .card{font-style:italic;background:color-mix(in srgb,var(--vw-primary) 4%,var(--vw-surface))}`,
    `.section-testimonials .card h3{font-style:normal}`,
    `.section-contact{background:color-mix(in srgb,var(--vw-primary) 5%,var(--vw-surface));padding:2.25rem 1.75rem;border-radius:calc(var(--vw-radius) * 1.15);border:1px solid var(--vw-border);margin-top:1rem}`,
    `.contact-missing{color:#b45309;font-size:.95rem;margin:.5rem 0}`,
    `.contact-link{display:inline-flex;align-items:center;gap:.4rem;margin-top:.5rem;padding:.55rem 1rem;border-radius:999px;background:color-mix(in srgb,var(--vw-primary) 12%,var(--vw-surface));font-weight:700;color:var(--vw-primary);text-decoration:none}`,
    `.contact-link:hover,.contact-link:focus{background:color-mix(in srgb,var(--vw-primary) 20%,var(--vw-surface))}`,
    `.section-img{max-width:100%;height:auto;border-radius:calc(var(--vw-radius) * .85);margin:.85rem 0;display:block}`,
    `.site-footer{margin-top:2.5rem;padding:2rem 1.25rem;border-top:1px solid var(--vw-border);background:color-mix(in srgb,var(--vw-ink) 3%,var(--vw-bg));color:var(--vw-muted);font-size:.9rem;text-align:center}`,
    `.hero{padding:3.25rem 0 2.75rem}`,
    `.hero h1{font-size:clamp(1.95rem,4.4vw,2.85rem);margin:0 0 1rem;line-height:1.14;letter-spacing:-.025em}`,
    `.hero p{font-size:clamp(1rem,1.5vw,1.125rem);line-height:1.65}`,
    tplHeroCss(template.heroStyle),
    tplCardCss(template.cardStyle),
    tplNavCss(template.navStyle, isDarkHeader),
    tplLayoutCss(template.layoutClass),
  ];
  return `${lines.join("")}\n`;
}

function tplHeroCss(style: TemplateConfig["heroStyle"]): string {
  switch (style) {
    case "centered":
      return `.hero{text-align:center}.hero p{margin-left:auto;margin-right:auto}.hero .cta-row{justify-content:center}`;
    case "split":
      return `.hero{display:grid;gap:1.75rem;align-items:center;background:var(--vw-surface);padding:2.5rem 2rem;border-radius:calc(var(--vw-radius) * 1.25);border:1px solid var(--vw-border)}@media(min-width:48rem){.hero{grid-template-columns:1.2fr .8fr}}`;
    case "bold":
      return `.hero h1{font-weight:800}.hero{background:linear-gradient(180deg,color-mix(in srgb,var(--vw-primary) 9%,var(--vw-surface)),var(--vw-surface));border:1px solid var(--vw-border);border-radius:calc(var(--vw-radius) * 1.25);padding:2.75rem 2rem}`;
    case "corporate":
      return `.hero{border-left:5px solid var(--vw-primary);padding:2rem 1.75rem;background:var(--vw-surface);border-radius:0 var(--vw-radius) var(--vw-radius) 0;box-shadow:0 4px 20px rgba(15,23,42,.04)}`;
    case "warm":
      return `.hero{background:linear-gradient(135deg,color-mix(in srgb,var(--vw-primary) 10%,#fff7ed),var(--vw-surface));border:1px solid var(--vw-border);border-radius:calc(var(--vw-radius) * 1.3);padding:2.75rem 2rem}`;
    case "gradient":
      return `.hero{background:linear-gradient(135deg,color-mix(in srgb,var(--vw-primary) 14%,var(--vw-surface)),var(--vw-surface));border:1px solid var(--vw-border);border-radius:calc(var(--vw-radius) * 1.25);padding:2.75rem 2rem}`;
    case "editorial":
      return `.hero{text-align:center;padding:3.5rem 2rem;background:var(--vw-surface);border-top:2px solid var(--vw-primary);border-bottom:1px solid var(--vw-border)}.hero p{margin-left:auto;margin-right:auto}.hero .cta-row{justify-content:center}.hero .btn{border-radius:999px;padding:.75rem 1.65rem}`;
    case "spotlight":
      return `.hero{background:linear-gradient(135deg,var(--vw-header-bg),color-mix(in srgb,var(--vw-primary) 35%,#111827));color:#fff;border-radius:calc(var(--vw-radius) * 1.35);padding:3rem 2.25rem}.hero h1{color:#fff;font-weight:800}.hero p{color:rgba(255,255,255,.84)}`;
    default:
      return "";
  }
}

function tplCardCss(style: TemplateConfig["cardStyle"]): string {
  switch (style) {
    case "flat":
      return `.card{box-shadow:none}`;
    case "shadow":
      return `.card{box-shadow:0 10px 28px rgba(15,23,42,.07);border-color:transparent}.card:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(15,23,42,.1)}`;
    case "bordered":
      return `.card{border-width:2px}.card:hover{border-color:var(--vw-primary)}`;
    case "rounded":
      return `.card{border-radius:1.35rem;box-shadow:0 6px 18px rgba(15,23,42,.04)}`;
    case "elevated-top-bar":
      return `.card{border-top:4px solid var(--vw-primary);box-shadow:0 8px 22px rgba(15,23,42,.06)}.card:hover{transform:translateY(-2px)}`;
    case "editorial-hairline":
      return `.card{border-radius:.35rem;border:1px solid var(--vw-border);box-shadow:none;padding:1.5rem}.card h3{letter-spacing:-.01em}`;
    default:
      return "";
  }
}

function tplNavCss(style: TemplateConfig["navStyle"], isDarkHeader: boolean): string {
  switch (style) {
    case "minimal":
      return `.site-nav a{font-weight:500}`;
    case "underline":
      return `.site-nav a{font-weight:600;padding-bottom:.2rem;border-bottom:2px solid transparent}.site-nav a:hover,.site-nav a[aria-current="page"]{border-bottom-color:var(--vw-primary)}`;
    case "pill":
      return `.site-nav a{font-weight:600;padding:.38rem .85rem;border-radius:999px;background:${isDarkHeader ? "rgba(255,255,255,.1)" : "color-mix(in srgb,var(--vw-primary) 7%,var(--vw-bg))"}}.site-nav a:hover,.site-nav a[aria-current="page"]{background:color-mix(in srgb,var(--vw-primary) 18%,var(--vw-surface))}`;
    case "dark-bar":
      return `.site-nav a{font-weight:600;padding:.35rem .7rem;border-radius:.45rem}.site-nav a:hover,.site-nav a[aria-current="page"]{background:rgba(255,255,255,.12);color:#fff}`;
    case "centered-stack":
      return `.site-header{flex-direction:column;justify-content:center;text-align:center;padding:1.25rem 1.5rem}.site-brand{font-size:1.3rem;letter-spacing:.04em;text-transform:uppercase}`;
    default:
      return "";
  }
}

function tplLayoutCss(layoutClass: string): string {
  return `body.${layoutClass} .section h2{color:color-mix(in srgb,var(--vw-primary) 78%,var(--vw-ink))}`;
}
