import type { FontToken } from "../types.js";
import type { TemplateConfig } from "../templates/config.js";

const FONT_STACKS: Record<FontToken, string> = {
  "sans-modern": "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
  "sans-classic": "'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
  "serif-elegant": "Georgia, 'Times New Roman', 'Noto Serif', serif",
};

export function buildSiteCss(
  template: TemplateConfig,
  primaryColor: string,
  fontToken: FontToken,
): string {
  const font = FONT_STACKS[fontToken];
  const lines = [
    `html{--vw-primary:${primaryColor};--vw-font:${font};}`,
    `*{box-sizing:border-box}`,
    `body{margin:0;font-family:var(--vw-font);color:#0f172a;background:#fff;line-height:1.55}`,
    `.site-header{padding:1rem 1.25rem;border-bottom:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem}`,
    `.site-brand{font-weight:700;font-size:1.1rem;color:#0f172a;text-decoration:none}`,
    `.site-nav{display:flex;flex-wrap:wrap;gap:.5rem 1rem;list-style:none;margin:0;padding:0}`,
    `.site-nav a{color:#334155;text-decoration:none;font-size:.95rem}`,
    `.site-nav a:hover,.site-nav a:focus{color:var(--vw-primary)}`,
    `.site-main{max-width:72rem;margin:0 auto;padding:1.25rem}`,
    `.section{padding:2rem 0;border-bottom:1px solid #f1f5f9}`,
    `.section:last-child{border-bottom:none}`,
    `.section h2{margin:0 0 .75rem;font-size:1.75rem;line-height:1.25}`,
    `.section p{margin:0 0 1rem;color:#475569}`,
    `.cta-row{margin-top:1rem}`,
    `.btn{display:inline-block;padding:.65rem 1.1rem;border-radius:.5rem;background:var(--vw-primary);color:#fff;text-decoration:none;font-weight:600;font-size:.95rem}`,
    `.btn:hover,.btn:focus{filter:brightness(.95)}`,
    `.btn-secondary{background:#fff;color:var(--vw-primary);border:2px solid var(--vw-primary)}`,
    `.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr))}`,
    `.card{padding:1rem;border-radius:.75rem;border:1px solid #e2e8f0;background:#fff}`,
    `.card h3{margin:0 0 .5rem;font-size:1.05rem}`,
    `.card p{margin:0;color:#64748b;font-size:.95rem}`,
    `.contact-missing{color:#b45309;font-size:.95rem;margin:.5rem 0}`,
    `.contact-link{display:inline-block;margin-top:.5rem;font-weight:600;color:var(--vw-primary)}`,
    `.section-img{max-width:100%;height:auto;border-radius:.5rem;margin:.75rem 0}`,
    `.site-footer{margin-top:2rem;padding:1.5rem 1.25rem;border-top:1px solid #e2e8f0;color:#64748b;font-size:.9rem;text-align:center}`,
    `.hero{padding:2.5rem 0}`,
    `.hero h1{font-size:clamp(1.75rem,4vw,2.5rem);margin:0 0 1rem;line-height:1.2}`,
    tplHeroCss(template.heroStyle),
    tplCardCss(template.cardStyle),
    tplNavCss(template.navStyle),
    tplLayoutCss(template.layoutClass),
  ];
  return `${lines.join("")}\n`;
}

function tplHeroCss(style: TemplateConfig["heroStyle"]): string {
  switch (style) {
    case "centered":
      return `.hero{text-align:center}.hero .cta-row{justify-content:center;display:flex;flex-wrap:wrap;gap:.5rem}`;
    case "split":
      return `.hero{display:grid;gap:1.5rem;align-items:center}@media(min-width:48rem){.hero{grid-template-columns:1.2fr .8fr}}`;
    case "bold":
      return `.hero h1{font-weight:800}.hero{background:linear-gradient(180deg,#f8fafc,transparent);border-radius:1rem;padding:2rem}`;
    case "corporate":
      return `.hero{border-left:4px solid var(--vw-primary);padding-left:1.25rem}`;
    case "warm":
      return `.hero{background:#fff7ed;border-radius:1rem;padding:2rem}`;
    case "gradient":
      return `.hero{background:linear-gradient(135deg,color-mix(in srgb,var(--vw-primary) 12%,#fff),#fff);border-radius:1rem;padding:2rem}`;
    default:
      return "";
  }
}

function tplCardCss(style: TemplateConfig["cardStyle"]): string {
  switch (style) {
    case "flat":
      return `.card{box-shadow:none}`;
    case "shadow":
      return `.card{box-shadow:0 8px 24px rgba(15,23,42,.08);border:none}`;
    case "bordered":
      return `.card{border-width:2px}`;
    case "rounded":
      return `.card{border-radius:1.25rem}`;
    default:
      return "";
  }
}

function tplNavCss(style: TemplateConfig["navStyle"]): string {
  switch (style) {
    case "minimal":
      return `.site-nav a{font-weight:500}`;
    case "underline":
      return `.site-nav a{border-bottom:2px solid transparent}.site-nav a:hover{border-bottom-color:var(--vw-primary)}`;
    case "pill":
      return `.site-nav a{padding:.35rem .75rem;border-radius:999px;background:#f1f5f9}.site-nav a:hover{background:color-mix(in srgb,var(--vw-primary) 15%,#f1f5f9)}`;
    default:
      return "";
  }
}

function tplLayoutCss(layoutClass: string): string {
  return `body.${layoutClass} .section h2{color:color-mix(in srgb,var(--vw-primary) 80%,#0f172a)}`;
}