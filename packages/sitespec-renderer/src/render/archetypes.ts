/**
 * Structural layout & CSS foundation definitions for all 12 official GOSME archetypes.
 *
 * NOTE: These provide clean, semantic, responsive architectural foundations only.
 * They are NOT finished template mockups — each template's approved visual mockup
 * (e.g. `templates/sajianSignature.ts`) remains the authoritative visual design.
 */
import type { TemplateArchetype, TemplateConfig } from "../templates/config.js";

export interface ArchetypeSpec {
  id: TemplateArchetype;
  label: string;
  baseCss: string;
}

const BASE_SHARED_FOUNDATION = `
.arch-hero-inner{display:grid;gap:2rem;align-items:center}
.arch-hero-copy{min-width:0}
.arch-hero-media{min-width:0}
.arch-hero-media img{width:100%;height:auto;display:block;object-fit:cover;border-radius:var(--vw-radius)}
.arch-section-header{margin-bottom:1.5rem}
.arch-card{display:flex;flex-direction:column;overflow:hidden;border-radius:var(--vw-radius);border:1px solid var(--vw-border);background:var(--vw-surface)}
.arch-card-media img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
.arch-card-body{padding:1.25rem;display:flex;flex-direction:column;gap:.5rem;flex:1}
.arch-card-body h3{margin:0;color:var(--vw-ink);font-family:var(--vw-font-display,var(--vw-font))}
.arch-card-body p{margin:0;color:var(--vw-muted);font-size:.95rem}
.arch-img-fallback{padding:1rem;background:color-mix(in srgb,var(--vw-accent,var(--vw-primary)) 6%,var(--vw-bg));color:var(--vw-muted);font-size:.875rem;border:1px dashed var(--vw-border);border-radius:calc(var(--vw-radius) * .75)}
.arch-ledger{display:flex;flex-direction:column;border-top:1px solid var(--vw-border)}
.arch-ledger-row{display:grid;gap:.5rem 1.25rem;padding:1rem 0;border-bottom:1px solid var(--vw-border);align-items:baseline}
@media(min-width:48rem){.arch-ledger-row{grid-template-columns:1fr 2fr}}
@media(max-width:47.99rem){.arch-hero-inner{grid-template-columns:1fr !important}}
`;

export const ARCHETYPE_CSS_FOUNDATIONS: Record<Exclude<TemplateArchetype, "legacy">, string> = {
  "editorial-hero-overlay": `
.hero{position:relative;overflow:hidden;padding:4rem 2rem;border-radius:var(--vw-radius);background:var(--vw-surface)}
.arch-hero-inner{grid-template-columns:1.1fr .9fr}
.section-header{text-align:center;max-width:44rem;margin:0 auto 2rem}
`,
  "split-showcase-ribbon": `
.hero{padding:3.25rem 2rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:var(--vw-radius)}
.arch-hero-inner{grid-template-columns:1.08fr .92fr}
.arch-ribbon{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:1rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:var(--vw-radius);padding:1.25rem}
`,
  "asymmetric-bento-studio": `
.arch-hero-inner{grid-template-columns:1.2fr .8fr}
.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))}
@media(min-width:60rem){.grid>.arch-card:first-child{grid-column:span 2}}
`,
  "lookbook-magazine-editorial": `
.hero{text-align:center;padding:4.5rem 2rem;border-top:1px solid var(--vw-border);border-bottom:1px solid var(--vw-border)}
.arch-hero-inner{grid-template-columns:1fr;justify-items:center}
.arch-card-media img{aspect-ratio:3/4}
`,
  "commerce-catalog-rail": `
.hero{padding:2.75rem 2rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:var(--vw-radius)}
.arch-hero-inner{grid-template-columns:1fr 1fr}
.grid{display:grid;gap:1.25rem;grid-template-columns:repeat(auto-fit,minmax(13.5rem,1fr))}
.arch-card-media img{aspect-ratio:4/5}
`,
  "authority-corporate-pillar": `
.hero{padding:3.5rem 2.25rem;border-left:5px solid var(--vw-accent,var(--vw-primary));background:var(--vw-surface)}
.arch-hero-inner{grid-template-columns:1.15fr .85fr}
.arch-card{border-radius:.375rem}
`,
  "clinical-trust-panel": `
.hero{padding:3rem 2rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:var(--vw-radius)}
.arch-hero-inner{grid-template-columns:1.1fr .9fr}
.arch-card{border-top:4px solid var(--vw-primary)}
`,
  "hospitality-gallery-stay": `
.hero{padding:3.5rem 2rem;background:var(--vw-surface);border-radius:calc(var(--vw-radius) * 1.25)}
.arch-hero-inner{grid-template-columns:1fr 1fr}
.section-gallery .grid{grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:.85rem}
`,
  "high-contrast-performance": `
.hero{padding:3.75rem 2.25rem;background:var(--vw-header-bg,#0E1318);color:#fff;border-radius:var(--vw-radius)}
.hero h1{color:#fff}
.hero p{color:rgba(255,255,255,.86)}
.arch-hero-inner{grid-template-columns:1.1fr .9fr}
`,
  "warm-artisan-story": `
.hero{padding:3.5rem 2rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:calc(var(--vw-radius) * 1.2)}
.arch-hero-inner{grid-template-columns:1fr 1fr}
.arch-card-media img{aspect-ratio:4/3}
`,
  "modern-saas-modular": `
.hero{padding:3.5rem 2rem;background:var(--vw-surface);border:1px solid var(--vw-border);border-radius:var(--vw-radius)}
.arch-hero-inner{grid-template-columns:1.1fr .9fr}
.grid{display:grid;gap:1.15rem;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr))}
`,
  "portfolio-masonry-showcase": `
.hero{padding:3.5rem 2rem;text-align:center}
.arch-hero-inner{grid-template-columns:1fr}
.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(17rem,1fr))}
.arch-card-media img{aspect-ratio:4/3}
`,
};

export function buildArchetypeFoundationCss(template: TemplateConfig): string {
  if (template.archetype === "legacy") {
    return "";
  }
  const importLine = template.fontPairing?.googleFontsUrl
    ? `@import url('${template.fontPairing.googleFontsUrl}');\n`
    : "";
  const specific = ARCHETYPE_CSS_FOUNDATIONS[template.archetype] ?? "";
  return `${importLine}${BASE_SHARED_FOUNDATION}${specific}`;
}

export function archetypeFontImportCss(template: TemplateConfig): string {
  if (!template.fontPairing?.googleFontsUrl) {
    return "";
  }
  return `@import url('${template.fontPairing.googleFontsUrl}');\n`;
}

export function allNonLegacyArchetypes(): Array<Exclude<TemplateArchetype, "legacy">> {
  return Object.keys(ARCHETYPE_CSS_FOUNDATIONS) as Array<Exclude<TemplateArchetype, "legacy">>;
}
