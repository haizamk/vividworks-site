import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { businessDisplayName, resolveContactRef } from "../contact/resolver.js";
import { sha256Hex, stableJsonStringify } from "../hash.js";
import { isRenderableTemplateId } from "../catalogue.js";
import { getTemplateConfig, type TemplateConfig } from "../templates/config.js";
import type {
  RenderContext,
  RenderOptions,
  RenderOutput,
  SiteManifest,
  SiteSpecPage,
  SiteSpecV11,
} from "../types.js";
import { buildSiteCss } from "./css.js";
import { renderSectionHtml } from "./sections.js";
import { renderSajianSignaturePageHtml } from "./templates/sajianSignature.js";
import { renderRetailAvenuePageHtml } from "./templates/retailAvenue.js";
import { renderMaisonElegancePageHtml } from "./templates/maisonElegance.js";
import { renderPrestigeAdvisoryPageHtml } from "./templates/prestigeAdvisory.js";
import { renderUrbanBistroPageHtml } from "./templates/urbanBistro.js";
import { renderRasaArtisanPageHtml } from "./templates/rasaArtisan.js";
import { renderUrbanMartPageHtml } from "./templates/urbanMart.js";
import { renderDailyEssentialsPageHtml } from "./templates/dailyEssentials.js";
import { CATALOG_TEMPLATE_RENDERERS } from "./templates/catalogRegistry.js";
import { escapeHtml } from "../escape.js";

export const RENDERER_VERSION = "0.2.0";

export function renderSiteToDirectory(
  spec: SiteSpecV11,
  ctx: RenderContext,
  outputDir: string,
  options: RenderOptions = {},
): RenderOutput {
  const templateId = spec.design.selected_template_id;
  if (!isRenderableTemplateId(templateId)) {
    throw new Error(`Unknown template id: ${templateId}`);
  }
  const template = getTemplateConfig(templateId);
  const rendererVersion = options.rendererVersion ?? RENDERER_VERSION;

  const pagesDir = join(outputDir, "pages");
  const assetsDir = join(outputDir, "assets");
  mkdirSync(pagesDir, { recursive: true });
  mkdirSync(assetsDir, { recursive: true });

  const css = buildSiteCss(
    template,
    spec.design.theme.primary_color,
    spec.design.theme.font_token,
  );
  const cssHash = sha256Hex(css).slice(0, 12);
  const cssFileName = `site.${cssHash}.css`;
  const cssRel = `assets/${cssFileName}`;
  const cssPath = join(assetsDir, cssFileName);
  writeFileSync(cssPath, css, "utf8");

  const files: SiteManifest["files"] = [];
  const fileBodies: Array<{ rel: string; body: string }> = [
    { rel: cssRel, body: css },
  ];

  for (const page of spec.pages) {
    const fileName = page.slug === "home" ? "index.html" : `${page.slug}.html`;
    const rawHtml =
      template.id === "sajian-signature"
        ? renderSajianSignaturePageHtml(spec, page, ctx, template, `../${cssRel}`)
        : template.id === "retail-avenue"
          ? renderRetailAvenuePageHtml(spec, page, ctx, template, `../${cssRel}`)
          : template.id === "maison-elegance"
            ? renderMaisonElegancePageHtml(spec, page, ctx, template, `../${cssRel}`)
            : template.id === "prestige-advisory"
              ? renderPrestigeAdvisoryPageHtml(spec, page, ctx, template, `../${cssRel}`)
              : template.id === "urban-bistro"
                ? renderUrbanBistroPageHtml(spec, page, ctx, template, `../${cssRel}`)
                : template.id === "rasa-artisan"
                  ? renderRasaArtisanPageHtml(spec, page, ctx, template, `../${cssRel}`)
                  : template.id === "urban-mart"
                    ? renderUrbanMartPageHtml(spec, page, ctx, template, `../${cssRel}`)
                    : template.id === "daily-essentials"
                      ? renderDailyEssentialsPageHtml(spec, page, ctx, template, `../${cssRel}`)
                      : CATALOG_TEMPLATE_RENDERERS[template.id]
                        ? CATALOG_TEMPLATE_RENDERERS[template.id]!.renderPage(spec, page, ctx, template, `../${cssRel}`)
                        : renderPageHtml(spec, page, ctx, template, `../${cssRel}`);
    const html = normalizePageCtaAndAnchors(rawHtml, page, ctx);
    const rel = `pages/${fileName}`;
    const abs = join(pagesDir, fileName);
    writeFileSync(abs, html, "utf8");
    fileBodies.push({ rel, body: html });
  }

  for (const entry of fileBodies.sort((a, b) => a.rel.localeCompare(b.rel))) {
    files.push({ path: entry.rel, sha256: sha256Hex(entry.body) });
  }

  const sitespecSha = sha256Hex(stableJsonStringify(spec));
  const outputSha = sha256Hex(files.map((f) => `${f.path}:${f.sha256}`).join("\n"));

  const manifest: SiteManifest = {
    renderer_version: rendererVersion,
    schema_version: "1.1",
    template_id: templateId,
    project_id: ctx.project.project_id,
    sitespec_sha256: sitespecSha,
    output_sha256: outputSha,
    files,
  };

  const manifestBody = `${JSON.stringify(manifest, null, 2)}\n`;
  writeFileSync(join(outputDir, "manifest.json"), manifestBody, "utf8");

  return { outputDir, manifest };
}

function renderPageHtml(
  spec: SiteSpecV11,
  page: SiteSpecPage,
  ctx: RenderContext,
  template: TemplateConfig,
  cssRel: string,
): string {
  const lang = spec.site.language;
  const title = escapeHtml(page.title);
  const siteName = escapeHtml(spec.site.name);
  const description = pageMetaDescription(page);
  const nav = renderNav(spec.pages, page.slug);
  const sections = page.sections.map((s) => renderSectionHtml(s, page, ctx, template)).join("\n");
  const brand = escapeHtml(businessDisplayName(ctx.project));
  const year = "2026";
  const fontLink =
    template.archetype !== "legacy" && template.fontPairing?.googleFontsUrl
      ? `<link rel="stylesheet" href="${escapeHtml(template.fontPairing.googleFontsUrl)}" />\n`
      : "";
  const archetypeAttr = template.archetype !== "legacy" ? ` data-archetype="${escapeHtml(template.archetype)}"` : "";

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} — ${siteName}</title>
<meta name="description" content="${escapeHtml(description)}" />
${fontLink}<link rel="stylesheet" href="${escapeHtml(cssRel)}" />
</head>
<body class="${escapeHtml(template.layoutClass)}"${archetypeAttr}>
<header class="site-header">
<a class="site-brand" href="${page.slug === "home" ? "index.html" : "index.html"}">${brand}</a>
<nav aria-label="Utama">${nav}</nav>
</header>
<main class="site-main">
${sections}
</main>
<footer class="site-footer">
<p>© ${year} ${siteName}</p>
</footer>
</body>
</html>
`;
}

function renderNav(pages: SiteSpecPage[], currentSlug: string): string {
  const links = pages.map((p) => {
    const href = p.slug === "home" ? "index.html" : `${p.slug}.html`;
    const label = escapeHtml(p.title);
    const current = p.slug === currentSlug ? ' aria-current="page"' : "";
    return `<li><a href="${href}"${current}>${label}</a></li>`;
  });
  return `<ul class="site-nav">${links.join("")}</ul>`;
}

function pageMetaDescription(page: SiteSpecPage): string {
  const hero = page.sections.find((s) => s.type === "hero");
  const text = hero?.description?.trim() || hero?.heading?.trim() || page.title;
  return text.slice(0, 160);
}

const SECTION_TYPE_ID_CANDIDATES: Record<string, readonly string[]> = {
  contact: ["contact", "hubungi"],
  hero: ["hero"],
  about: ["about", "tentang"],
  products: ["promosi", "menu", "produk", "koleksi", "katalog"],
  menu: ["promosi", "menu", "produk", "koleksi", "katalog"],
  services: ["servis", "perkhidmatan"],
  gallery: ["tawaran", "galeri", "gallery"],
  testimonials: ["testimonials", "testimoni"],
  faq: ["faq"],
};

function normalizePageCtaAndAnchors(
  html: string,
  page: SiteSpecPage,
  ctx: RenderContext,
): string {
  const existingIds = new Set<string>();
  const idPattern = /\bid="([^"]+)"/gi;
  let idMatch: RegExpExecArray | null;
  while ((idMatch = idPattern.exec(html)) !== null) {
    if (idMatch[1]) existingIds.add(idMatch[1]);
  }

  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  const brand = businessDisplayName(ctx.project);
  const waPrefilledHref =
    wa.status === "ok"
      ? `${wa.href}?text=${encodeURIComponent(`Halo ${brand}, saya berminat untuk membuat tempahan.`)}`
      : null;

  return html.replace(
    /<a\b([^>]*?)\bhref="#([^"]*)"([^>]*)>([\s\S]*?)<\/a>/gi,
    (fullMatch, beforeAttrs: string, fragment: string, afterAttrs: string, innerHtml: string) => {
      const visibleText = innerHtml.replace(/<[^>]*>/g, " ").trim();

      if (waPrefilledHref && /whatsapp/i.test(visibleText)) {
        const mergedAttrs = `${beforeAttrs}${afterAttrs}`;
        const targetAttr = /\btarget=/i.test(mergedAttrs)
          ? ""
          : ' target="_blank" rel="noopener noreferrer"';
        return `<a${beforeAttrs}href="${escapeHtml(waPrefilledHref)}"${afterAttrs}${targetAttr}>${innerHtml}</a>`;
      }

      if (fragment === "" || existingIds.has(fragment)) {
        return fullMatch;
      }

      const sec = page.sections.find((s) => s.id === fragment);
      if (!sec) {
        return fullMatch;
      }

      const candidates = SECTION_TYPE_ID_CANDIDATES[sec.type] ?? [];
      const resolvedId = candidates.find((candidate) => existingIds.has(candidate));
      if (resolvedId) {
        return `<a${beforeAttrs}href="#${escapeHtml(resolvedId)}"${afterAttrs}>${innerHtml}</a>`;
      }

      if (sec.type === "contact" && wa.status === "ok") {
        const mergedAttrs = `${beforeAttrs}${afterAttrs}`;
        const targetAttr = /\btarget=/i.test(mergedAttrs)
          ? ""
          : ' target="_blank" rel="noopener noreferrer"';
        return `<a${beforeAttrs}href="${escapeHtml(wa.href)}"${afterAttrs}${targetAttr}>${innerHtml}</a>`;
      }

      return fullMatch;
    },
  );
}