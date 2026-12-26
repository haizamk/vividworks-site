import { isRenderableTemplateId } from "./catalogue.js";
import type { SiteSpecV11 } from "./types.js";

const SECTION_TYPES = new Set([
  "hero",
  "about",
  "services",
  "products",
  "gallery",
  "testimonials",
  "contact",
]);

export function assertSiteSpecV11(input: unknown): SiteSpecV11 {
  if (!input || typeof input !== "object") {
    throw new Error("SiteSpec must be a JSON object.");
  }
  const spec = input as SiteSpecV11;
  if (spec.schema_version !== "1.1") {
    throw new Error(`Unsupported schema_version: ${String(spec.schema_version)}`);
  }
  if (!spec.site?.name || !spec.site.language || !spec.site.category) {
    throw new Error("site.name, site.language and site.category are required.");
  }
  if (!spec.design?.selected_template_id) {
    throw new Error("design.selected_template_id is required.");
  }
  if (!isRenderableTemplateId(spec.design.selected_template_id)) {
    throw new Error(
      `Unknown template id "${spec.design.selected_template_id}". Expected one of the ActiveTemplateCatalogue IDs.`,
    );
  }
  if (!Array.isArray(spec.pages) || spec.pages.length < 1) {
    throw new Error("pages must be a non-empty array.");
  }
  for (const page of spec.pages) {
    if (!page.slug || !page.title || !Array.isArray(page.sections)) {
      throw new Error("Each page requires title, slug and sections.");
    }
    for (const section of page.sections) {
      if (!SECTION_TYPES.has(section.type)) {
        throw new Error(`Unsupported section type: ${section.type}`);
      }
      if (!section.id || !section.heading) {
        throw new Error("Each section requires id and heading.");
      }
    }
  }
  return spec;
}