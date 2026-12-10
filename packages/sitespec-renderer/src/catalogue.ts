/** Mirrors `laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php` */
export const ACTIVE_TEMPLATE_IDS = [
  "minimal-clean",
  "premium-luxury",
  "modern-commerce",
  "corporate-pro",
  "food-restaurant",
  "creative-tech",
] as const;

export type ActiveTemplateId = (typeof ACTIVE_TEMPLATE_IDS)[number];

export function isActiveTemplateId(id: string): id is ActiveTemplateId {
  return (ACTIVE_TEMPLATE_IDS as readonly string[]).includes(id);
}