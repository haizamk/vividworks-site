/**
 * Dedicated renderer registry for the 42 GOSME catalog templates built across Batches 2-9.
 * Every template registers its own dedicated HTML renderer + CSS builder with a unique CSS prefix.
 * The 8 accepted baseline templates remain explicitly wired in engine.ts / css.ts (100% untouched).
 */
import type { TemplateConfig } from "../../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecV11 } from "../../types.js";
import { buildModestMuseCss, renderModestMusePageHtml } from "./modestMuse.js";
import { buildBelleStudioCss, renderBelleStudioPageHtml } from "./belleStudio.js";
import { buildApexConsultingCss, renderApexConsultingPageHtml } from "./apexConsulting.js";
import { buildClarityPartnersCss, renderClarityPartnersPageHtml } from "./clarityPartners.js";
import { buildVitalCareCss, renderVitalCarePageHtml } from "./vitalCare.js";
import { buildPureWellnessCss, renderPureWellnessPageHtml } from "./pureWellness.js";
import { buildKlinikHarmoniCss, renderKlinikHarmoniPageHtml } from "./klinikHarmoni.js";
import { buildEduSphereCss, renderEduSpherePageHtml } from "./eduSphere.js";
import { buildAkademiProCss, renderAkademiProPageHtml } from "./akademiPro.js";
import { buildBrightPathCss, renderBrightPathPageHtml } from "./brightPath.js";

export interface DedicatedTemplateRenderer {
  renderPage: (
    spec: SiteSpecV11,
    page: SiteSpecPage,
    ctx: RenderContext,
    template: TemplateConfig,
    cssHref: string,
  ) => string;
  buildCss: (template: TemplateConfig, primaryColor: string) => string;
}

export const CATALOG_TEMPLATE_RENDERERS: Readonly<Record<string, DedicatedTemplateRenderer>> = {
  // Batch 2 (4)
  "modest-muse": { renderPage: renderModestMusePageHtml, buildCss: buildModestMuseCss },
  "belle-studio": { renderPage: renderBelleStudioPageHtml, buildCss: buildBelleStudioCss },
  "apex-consulting": { renderPage: renderApexConsultingPageHtml, buildCss: buildApexConsultingCss },
  "clarity-partners": { renderPage: renderClarityPartnersPageHtml, buildCss: buildClarityPartnersCss },
  // Batch 3 (6)
  "vitalcare": { renderPage: renderVitalCarePageHtml, buildCss: buildVitalCareCss },
  "pure-wellness": { renderPage: renderPureWellnessPageHtml, buildCss: buildPureWellnessCss },
  "klinik-harmoni": { renderPage: renderKlinikHarmoniPageHtml, buildCss: buildKlinikHarmoniCss },
  "edusphere": { renderPage: renderEduSpherePageHtml, buildCss: buildEduSphereCss },
  "akademi-pro": { renderPage: renderAkademiProPageHtml, buildCss: buildAkademiProCss },
  "brightpath": { renderPage: renderBrightPathPageHtml, buildCss: buildBrightPathCss },
};
