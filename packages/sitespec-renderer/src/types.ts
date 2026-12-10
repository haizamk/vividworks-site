import type { ActiveTemplateId } from "./catalogue.js";

export type SiteLanguage = "ms" | "en";

export type SectionType =
  | "hero"
  | "about"
  | "services"
  | "products"
  | "gallery"
  | "testimonials"
  | "contact";

export type ContactRef = "primary_whatsapp" | "primary_email" | "primary_phone";

export type FontToken = "sans-modern" | "sans-classic" | "serif-elegant";

export interface SiteSpecCta {
  label: string;
  href: string;
}

export interface SiteSpecItem {
  heading: string;
  description?: string;
  image_ref?: string;
}

export interface SiteSpecSection {
  id: string;
  type: SectionType;
  heading: string;
  description?: string;
  contact_ref?: ContactRef;
  image_ref?: string;
  cta?: SiteSpecCta;
  items?: SiteSpecItem[];
}

export interface SiteSpecPage {
  title: string;
  slug: string;
  sections: SiteSpecSection[];
}

export interface SiteSpecDesign {
  recommended_template_id: string;
  selected_template_id: string;
  selection_source: "ai" | "customer";
  theme_source: "ai" | "customer";
  theme: {
    primary_color: string;
    font_token: FontToken;
  };
}

export interface SiteSpecV11 {
  schema_version: "1.1";
  site: {
    name: string;
    language: SiteLanguage;
    category: string;
  };
  design: SiteSpecDesign;
  pages: SiteSpecPage[];
}

/**
 * Caller-supplied project profile (future: loaded from Laravel `projects` / profile row).
 * On main @ 713494f only `display_name` exists on `projects`; optional contact fields
 * are defined here for resolver + CLI without duplicating SiteSpec schema.
 */
export interface ProjectContactProfile {
  project_id: string;
  display_name: string;
  business_name?: string | null;
  business_category?: string | null;
  primary_whatsapp?: string | null;
  primary_email?: string | null;
  primary_phone?: string | null;
}

export interface MediaAssetMap {
  [imageRef: string]: string;
}

export interface RenderContext {
  project: ProjectContactProfile;
  media: MediaAssetMap;
}

export interface RenderOptions {
  /** Omit for deterministic hashes in tests */
  rendererVersion?: string;
}

export interface RenderOutput {
  outputDir: string;
  manifest: SiteManifest;
}

export interface SiteManifest {
  renderer_version: string;
  schema_version: "1.1";
  template_id: ActiveTemplateId;
  project_id: string;
  sitespec_sha256: string;
  output_sha256: string;
  files: Array<{ path: string; sha256: string }>;
}