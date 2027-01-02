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

export interface SiteSpecSeo {
  title?: string;
  description?: string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  robots?: string;
  keywords?: string[];
}

export interface SiteSpecItem {
  heading: string;
  description?: string;
  image_ref?: string;
  alt?: string;
  cta_label?: string;
  cta_href?: string;
  category?: string;
  badge?: string;
  price?: string;
}

export interface SiteSpecSection {
  id: string;
  type: SectionType;
  heading: string;
  description?: string;
  contact_ref?: ContactRef;
  image_ref?: string;
  image_alt?: string;
  cta?: SiteSpecCta;
  secondary_cta?: SiteSpecCta;
  items?: SiteSpecItem[];
}

export interface SiteSpecPage {
  title: string;
  slug: string;
  sections: SiteSpecSection[];
  seo?: SiteSpecSeo;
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
  seo?: SiteSpecSeo;
}

export interface ProjectSocialLinks {
  facebook?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
}

/**
 * Caller-supplied project profile (loaded from Laravel `projects` / `project_profiles` row).
 * All new fields are optional for 100% backward compatibility with existing profiles and SiteSpec v1.1.
 */
export interface ProjectContactProfile {
  project_id: string;
  display_name: string;
  business_name?: string | null;
  business_category?: string | null;
  business_address?: string | null;
  operating_hours?: string | null;
  logo_url?: string | null;
  tagline?: string | null;
  primary_whatsapp?: string | null;
  primary_email?: string | null;
  primary_phone?: string | null;
  public_url?: string | null;
  price_range?: string | null;
  geo_lat?: number | null;
  geo_lng?: number | null;
  social_links?: ProjectSocialLinks | null;
  pickup_enabled?: boolean | null;
  delivery_enabled?: boolean | null;
  minimum_order?: number | null;
  delivery_charge?: number | null;
  google_maps_url?: string | null;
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