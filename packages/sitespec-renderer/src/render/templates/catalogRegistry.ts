/**
 * Dedicated renderer registry for all 42 GOSME catalog templates built across Batches 2-9.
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
import { buildWanderlustCss, renderWanderlustPageHtml } from "./wanderlust.js";
import { buildStayVistaCss, renderStayVistaPageHtml } from "./stayVista.js";
import { buildVillaSerenityCss, renderVillaSerenityPageHtml } from "./villaSerenity.js";
import { buildArchiFormCss, renderArchiFormPageHtml } from "./archiForm.js";
import { buildRumahImpianCss, renderRumahImpianPageHtml } from "./rumahImpian.js";
import { buildBuildCraftCss, renderBuildCraftPageHtml } from "./buildCraft.js";
import { buildAutohausCss, renderAutohausPageHtml } from "./autohaus.js";
import { buildAutoWorksProCss, renderAutoWorksProPageHtml } from "./autoworksPro.js";
import { buildRasaExpressCss, renderRasaExpressPageHtml } from "./rasaExpress.js";
import { buildMotorWorksCss, renderMotorWorksPageHtml } from "./motorworks.js";
import { buildDriveProCss, renderDriveProPageHtml } from "./drivepro.js";
import { buildPixelCraftCss, renderPixelCraftPageHtml } from "./pixelcraft.js";
import { buildCreativeDistrictCss, renderCreativeDistrictPageHtml } from "./creativeDistrict.js";
import { buildDigitalAtelierCss, renderDigitalAtelierPageHtml } from "./digitalAtelier.js";
import { buildFreshHarvestCss, renderFreshHarvestPageHtml } from "./freshHarvest.js";
import { buildAgroVistaCss, renderAgroVistaPageHtml } from "./agroVista.js";
import { buildGreenFieldsCss, renderGreenFieldsPageHtml } from "./greenFields.js";
import { buildNovaBusinessCss, renderNovaBusinessPageHtml } from "./novaBusiness.js";
import { buildElevateStudioCss, renderElevateStudioPageHtml } from "./elevateStudio.js";
import { buildSignatureWorksCss, renderSignatureWorksPageHtml } from "./signatureWorks.js";
import { buildPetCareHubCss, renderPetCareHubPageHtml } from "./petcareHub.js";
import { buildEventCraftCss, renderEventCraftPageHtml } from "./eventCraft.js";
import { buildSwiftLogisticsCss, renderSwiftLogisticsPageHtml } from "./swiftLogistics.js";
import { buildLaundryExpressCss, renderLaundryExpressPageHtml } from "./laundryExpress.js";
import { buildRentEquipCss, renderRentEquipPageHtml } from "./rentEquip.js";
import { buildProfessionalResumeCss, renderProfessionalResumePageHtml } from "./professionalResume.js";
import { buildPersonalPortfolioCss, renderPersonalPortfolioPageHtml } from "./personalPortfolio.js";
import { buildPersonalProfileCss, renderPersonalProfilePageHtml } from "./personalProfile.js";
import { buildFreelancerStudioCss, renderFreelancerStudioPageHtml } from "./freelancerStudio.js";
import { buildPersonalBlogCss, renderPersonalBlogPageHtml } from "./personalBlog.js";
import { buildPhotographyPortfolioCss, renderPhotographyPortfolioPageHtml } from "./photographyPortfolio.js";
import { buildCreativeArtistCss, renderCreativeArtistPageHtml } from "./creativeArtist.js";
import { buildPersonalBrandCss, renderPersonalBrandPageHtml } from "./personalBrand.js";
import { buildWeddingLifeStoryCss, renderWeddingLifeStoryPageHtml } from "./weddingLifeStory.js";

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
  // Batch 4 (6)
  "wanderlust": { renderPage: renderWanderlustPageHtml, buildCss: buildWanderlustCss },
  "stayvista": { renderPage: renderStayVistaPageHtml, buildCss: buildStayVistaCss },
  "villa-serenity": { renderPage: renderVillaSerenityPageHtml, buildCss: buildVillaSerenityCss },
  "archiform": { renderPage: renderArchiFormPageHtml, buildCss: buildArchiFormCss },
  "rumah-impian": { renderPage: renderRumahImpianPageHtml, buildCss: buildRumahImpianCss },
  "buildcraft": { renderPage: renderBuildCraftPageHtml, buildCss: buildBuildCraftCss },
  // Batch 5 (6)
  "autohaus": { renderPage: renderAutohausPageHtml, buildCss: buildAutohausCss },
  "autoworks-pro": { renderPage: renderAutoWorksProPageHtml, buildCss: buildAutoWorksProCss },
  "rasa-express": { renderPage: renderRasaExpressPageHtml, buildCss: buildRasaExpressCss },
  "motorworks": { renderPage: renderMotorWorksPageHtml, buildCss: buildMotorWorksCss },
  "drivepro": { renderPage: renderDriveProPageHtml, buildCss: buildDriveProCss },
  "pixelcraft": { renderPage: renderPixelCraftPageHtml, buildCss: buildPixelCraftCss },
  "creative-district": { renderPage: renderCreativeDistrictPageHtml, buildCss: buildCreativeDistrictCss },
  "digital-atelier": { renderPage: renderDigitalAtelierPageHtml, buildCss: buildDigitalAtelierCss },
  // Batch 6 (6)
  "freshharvest": { renderPage: renderFreshHarvestPageHtml, buildCss: buildFreshHarvestCss },
  "agrovista": { renderPage: renderAgroVistaPageHtml, buildCss: buildAgroVistaCss },
  "greenfields": { renderPage: renderGreenFieldsPageHtml, buildCss: buildGreenFieldsCss },
  "nova-business": { renderPage: renderNovaBusinessPageHtml, buildCss: buildNovaBusinessCss },
  "elevate-studio": { renderPage: renderElevateStudioPageHtml, buildCss: buildElevateStudioCss },
  "signature-works": { renderPage: renderSignatureWorksPageHtml, buildCss: buildSignatureWorksCss },
  // Batch 7 (5)
  "petcare-hub": { renderPage: renderPetCareHubPageHtml, buildCss: buildPetCareHubCss },
  "eventcraft": { renderPage: renderEventCraftPageHtml, buildCss: buildEventCraftCss },
  "swiftlogistics": { renderPage: renderSwiftLogisticsPageHtml, buildCss: buildSwiftLogisticsCss },
  "laundry-express": { renderPage: renderLaundryExpressPageHtml, buildCss: buildLaundryExpressCss },
  "rentequip": { renderPage: renderRentEquipPageHtml, buildCss: buildRentEquipCss },
  // Batch 8 (5)
  "professional-resume": { renderPage: renderProfessionalResumePageHtml, buildCss: buildProfessionalResumeCss },
  "personal-portfolio": { renderPage: renderPersonalPortfolioPageHtml, buildCss: buildPersonalPortfolioCss },
  "personal-profile": { renderPage: renderPersonalProfilePageHtml, buildCss: buildPersonalProfileCss },
  "freelancer-studio": { renderPage: renderFreelancerStudioPageHtml, buildCss: buildFreelancerStudioCss },
  "personal-blog": { renderPage: renderPersonalBlogPageHtml, buildCss: buildPersonalBlogCss },
  // Batch 9 (4)
  "photography-portfolio": { renderPage: renderPhotographyPortfolioPageHtml, buildCss: buildPhotographyPortfolioCss },
  "creative-artist": { renderPage: renderCreativeArtistPageHtml, buildCss: buildCreativeArtistCss },
  "personal-brand": { renderPage: renderPersonalBrandPageHtml, buildCss: buildPersonalBrandCss },
  "wedding-life-story": { renderPage: renderWeddingLifeStoryPageHtml, buildCss: buildWeddingLifeStoryCss },
};
