export { ACTIVE_TEMPLATE_IDS, isActiveTemplateId } from "./catalogue.js";
export { resolveContactRef, businessDisplayName } from "./contact/resolver.js";
export { RENDERER_VERSION, renderSiteToDirectory } from "./render/engine.js";
export {
  AUTOWORKS_PRO_FONTS_URL,
  AUTOWORKS_PRO_KEYWORD_MAP,
  buildAutoWorksProCss,
  buildAutoWorksProRobotsTxt,
  buildAutoWorksProSitemapXml,
  renderAutoWorksProPageHtml,
} from "./render/templates/autoworksPro.js";
export {
  RASA_EXPRESS_FONTS_URL,
  RASA_EXPRESS_KEYWORD_MAP,
  buildRasaExpressCss,
  buildRasaExpressRobotsTxt,
  buildRasaExpressSitemapXml,
  renderRasaExpressPageHtml,
} from "./render/templates/rasaExpress.js";
export { assertSiteSpecV11 } from "./validate.js";
export type {
  ProjectContactProfile,
  RenderContext,
  SiteManifest,
  SiteSpecSeo,
  SiteSpecV11,
} from "./types.js";