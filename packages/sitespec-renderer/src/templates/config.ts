import type { ActiveTemplateId } from "../catalogue.js";

export interface TemplateConfig {
  id: ActiveTemplateId;
  label: string;
  layoutClass: string;
  heroStyle: "centered" | "split" | "bold" | "corporate" | "warm" | "gradient";
  cardStyle: "flat" | "shadow" | "bordered" | "rounded";
  navStyle: "minimal" | "underline" | "pill";
}

export const TEMPLATE_CONFIGS: Record<ActiveTemplateId, TemplateConfig> = {
  "minimal-clean": {
    id: "minimal-clean",
    label: "Minimal Clean",
    layoutClass: "tpl-minimal-clean",
    heroStyle: "centered",
    cardStyle: "flat",
    navStyle: "minimal",
  },
  "premium-luxury": {
    id: "premium-luxury",
    label: "Premium Luxury",
    layoutClass: "tpl-premium-luxury",
    heroStyle: "split",
    cardStyle: "shadow",
    navStyle: "underline",
  },
  "modern-commerce": {
    id: "modern-commerce",
    label: "Modern Commerce",
    layoutClass: "tpl-modern-commerce",
    heroStyle: "bold",
    cardStyle: "bordered",
    navStyle: "pill",
  },
  "corporate-pro": {
    id: "corporate-pro",
    label: "Corporate Pro",
    layoutClass: "tpl-corporate-pro",
    heroStyle: "corporate",
    cardStyle: "bordered",
    navStyle: "underline",
  },
  "food-restaurant": {
    id: "food-restaurant",
    label: "Food Restaurant",
    layoutClass: "tpl-food-restaurant",
    heroStyle: "warm",
    cardStyle: "rounded",
    navStyle: "minimal",
  },
  "creative-tech": {
    id: "creative-tech",
    label: "Creative Tech",
    layoutClass: "tpl-creative-tech",
    heroStyle: "gradient",
    cardStyle: "shadow",
    navStyle: "pill",
  },
};

export function getTemplateConfig(id: ActiveTemplateId): TemplateConfig {
  return TEMPLATE_CONFIGS[id];
}