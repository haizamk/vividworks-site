#!/usr/bin/env node
/**
 * Single-source-of-truth dual-registry template synchronizer (Schema v2.0 — scales to 50+ templates).
 *
 * Reads `shared/template-registry.json` and atomically updates:
 *   1. `packages/sitespec-renderer/src/catalogue.ts`
 *   2. `packages/sitespec-renderer/src/templates/config.ts`
 *   3. `laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php`
 *   4. `src/data/templates.ts`
 *   5. `public/templates/<id>-{desktop,mobile}.svg` (only for active/legacy entries with previewFormat="svg" and non-builtin previews)
 *
 * Dual-registry contract:
 *   - `status: "active"`           -> selectable by customers AND renderable by backend/renderer
 *   - `status: "legacy_preserved"` -> NOT selectable for new projects, still renderable & editable for existing projects
 *   - `status: "planned"`          -> internal roadmap metadata ONLY; NEVER exposed in customer UI, SELECTABLE_IDS, or renderable allowlists
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = path.join(rootDir, "shared", "template-registry.json");
const rawRegistry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

const STATUSES = new Set(["active", "staged", "legacy_preserved", "planned"]);
const PREVIEW_FORMATS = new Set(["svg", "png", "webp"]);

const OFFICIAL_ACTIVITY_CATEGORIES = [
  { id: "makanan-minuman", label: "Makanan & Minuman" },
  { id: "kedai-runcit", label: "Kedai & Runcit" },
  { id: "fesyen-kecantikan", label: "Fesyen & Kecantikan" },
  { id: "servis-profesional", label: "Servis Profesional" },
  { id: "kesihatan-kesejahteraan", label: "Kesihatan & Kesejahteraan" },
  { id: "pendidikan-latihan", label: "Pendidikan & Latihan" },
  { id: "pelancongan-penginapan", label: "Pelancongan & Penginapan" },
  { id: "rumah-pembinaan", label: "Rumah & Pembinaan" },
  { id: "automotif", label: "Automotif" },
  { id: "kreatif-digital", label: "Kreatif & Digital" },
  { id: "pertanian-makanan-segar", label: "Pertanian & Makanan Segar" },
  { id: "website-peribadi", label: "Website Peribadi" },
  { id: "lain-lain", label: "Lain-lain" },
];
const ACTIVITY_CATEGORY_IDS = new Set(OFFICIAL_ACTIVITY_CATEGORIES.map((c) => c.id));
const ACTIVITY_CATEGORY_LABEL_BY_ID = new Map(OFFICIAL_ACTIVITY_CATEGORIES.map((c) => [c.id, c.label]));

const ARCHETYPES = new Set([
  "legacy",
  "editorial-hero-overlay",
  "split-showcase-ribbon",
  "asymmetric-bento-studio",
  "lookbook-magazine-editorial",
  "commerce-catalog-rail",
  "authority-corporate-pillar",
  "clinical-trust-panel",
  "hospitality-gallery-stay",
  "high-contrast-performance",
  "warm-artisan-story",
  "modern-saas-modular",
  "portfolio-masonry-showcase",
]);

const HERO_STYLES = new Set([
  "centered",
  "split",
  "bold",
  "corporate",
  "warm",
  "gradient",
  "editorial",
  "spotlight",
]);
const CARD_STYLES = new Set([
  "flat",
  "shadow",
  "bordered",
  "rounded",
  "elevated-top-bar",
  "editorial-hairline",
]);
const NAV_STYLES = new Set([
  "minimal",
  "underline",
  "pill",
  "dark-bar",
  "centered-stack",
]);
const FONT_TOKENS = new Set(["sans-modern", "sans-classic", "serif-elegant"]);
const ID_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

if (!Array.isArray(rawRegistry.templates) || rawRegistry.templates.length < 1) {
  throw new Error("shared/template-registry.json must contain a non-empty `templates` array.");
}

const allEntries = rawRegistry.templates;
const seenIds = new Set();
const entryById = new Map();

for (const entry of allEntries) {
  if (!entry.id || !ID_PATTERN.test(entry.id)) {
    throw new Error(`Invalid template id in registry: ${JSON.stringify(entry.id)}`);
  }
  if (seenIds.has(entry.id)) {
    throw new Error(`Duplicate template id in registry: ${entry.id}`);
  }
  seenIds.add(entry.id);
  entryById.set(entry.id, entry);
}

for (const entry of allEntries) {
  const status = entry.status ?? "active";
  if (!STATUSES.has(status)) {
    throw new Error(`Template "${entry.id}" has invalid status: ${JSON.stringify(status)}`);
  }
  if (entry.activityCategoryId && !ACTIVITY_CATEGORY_IDS.has(entry.activityCategoryId)) {
    throw new Error(`Template "${entry.id}" has invalid activityCategoryId: ${entry.activityCategoryId}`);
  }
  const previewFormat = entry.previewFormat ?? "svg";
  if (!PREVIEW_FORMATS.has(previewFormat)) {
    throw new Error(`Template "${entry.id}" has invalid previewFormat: ${previewFormat}`);
  }
  if (entry.replacedBy !== undefined && entry.replacedBy !== null) {
    if (!entryById.has(entry.replacedBy)) {
      throw new Error(`Template "${entry.id}" references unknown replacedBy target "${entry.replacedBy}".`);
    }
  }
  if (!entry.name || !entry.category || !entry.sampleName || !entry.description) {
    throw new Error(`Template "${entry.id}" is missing required display fields.`);
  }
  if (!entry.ai || !HEX_PATTERN.test(entry.ai.defaultPrimaryColor) || !FONT_TOKENS.has(entry.ai.defaultFontToken)) {
    throw new Error(`Template "${entry.id}" has invalid AI theme defaults.`);
  }
  if (
    !entry.renderer ||
    !HERO_STYLES.has(entry.renderer.heroStyle) ||
    !CARD_STYLES.has(entry.renderer.cardStyle) ||
    !NAV_STYLES.has(entry.renderer.navStyle)
  ) {
    throw new Error(`Template "${entry.id}" has invalid renderer recipe values.`);
  }
  const archetype = entry.renderer.archetype ?? (entry.isLegacy ? "legacy" : "modern-saas-modular");
  if (!ARCHETYPES.has(archetype)) {
    throw new Error(`Template "${entry.id}" has invalid renderer archetype: ${archetype}`);
  }
}

const selectableEntries = allEntries.filter((t) => (t.status ?? "active") === "active");
const stagedEntries = allEntries.filter((t) => t.status === "staged");
const legacyEntries = allEntries.filter((t) => Boolean(t.isLegacy) || t.status === "legacy_preserved");
const renderableEntries = allEntries.filter((t) => {
  const s = t.status ?? "active";
  return s === "active" || s === "staged" || s === "legacy_preserved";
});
const plannedEntries = allEntries.filter((t) => t.status === "planned");

if (selectableEntries.length < 1) {
  throw new Error("At least 1 template must have status=\"active\" so Wizard/Gallery are never empty.");
}

const legacyReplacementEntries = allEntries
  .filter((t) => (Boolean(t.isLegacy) || t.status === "legacy_preserved") && t.replacedBy)
  .map((t) => [t.id, t.replacedBy]);

function previewExtFor(t) {
  return t.previewFormat ?? "svg";
}

function previewPathsFor(t) {
  const ext = previewExtFor(t);
  return {
    desktop: `/templates/${t.id}-desktop.${ext}`,
    mobile: `/templates/${t.id}-mobile.${ext}`,
  };
}

/* --------------------------------------------------------------------------
 * 1. Generate `packages/sitespec-renderer/src/catalogue.ts`
 * -------------------------------------------------------------------------- */
const rendererCatalogueTs = `/**
 * AUTO-GENERATED by \`scripts/sync-templates.mjs\` from \`shared/template-registry.json\`.
 * Mirrors \`laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php\`.
 *
 * Dual-registry contract:
 * - ACTIVE_TEMPLATE_IDS (alias RENDERABLE_TEMPLATE_IDS): all renderable IDs (active + legacy_preserved; excludes planned).
 * - SELECTABLE_TEMPLATE_IDS: approved active IDs offered to customers for new projects.
 * - LEGACY_TEMPLATE_IDS: preserved legacy IDs kept renderable for existing customer projects.
 */
export const ACTIVE_TEMPLATE_IDS = [
${renderableEntries.map((t) => `  ${JSON.stringify(t.id)},`).join("\n")}
] as const;

export const RENDERABLE_TEMPLATE_IDS = ACTIVE_TEMPLATE_IDS;

export const SELECTABLE_TEMPLATE_IDS = [
${selectableEntries.map((t) => `  ${JSON.stringify(t.id)},`).join("\n")}
] as const;

export const LEGACY_TEMPLATE_IDS = [
${legacyEntries.map((t) => `  ${JSON.stringify(t.id)},`).join("\n")}
] as const;

export const LEGACY_REPLACEMENT_MAP: Readonly<Record<string, string>> = {
${legacyReplacementEntries.map(([oldId, newId]) => `  ${JSON.stringify(oldId)}: ${JSON.stringify(newId)},`).join("\n")}
};

export type ActiveTemplateId = (typeof ACTIVE_TEMPLATE_IDS)[number];
export type RenderableTemplateId = ActiveTemplateId;
export type SelectableTemplateId = (typeof SELECTABLE_TEMPLATE_IDS)[number];

export function isActiveTemplateId(id: string): id is ActiveTemplateId {
  return (ACTIVE_TEMPLATE_IDS as readonly string[]).includes(id);
}

export function isRenderableTemplateId(id: string): id is RenderableTemplateId {
  return isActiveTemplateId(id);
}

export function isSelectableTemplateId(id: string): id is SelectableTemplateId {
  return (SELECTABLE_TEMPLATE_IDS as readonly string[]).includes(id);
}

export function isLegacyTemplateId(id: string): boolean {
  return (LEGACY_TEMPLATE_IDS as readonly string[]).includes(id);
}
`;

fs.writeFileSync(
  path.join(rootDir, "packages", "sitespec-renderer", "src", "catalogue.ts"),
  rendererCatalogueTs,
  "utf8",
);

/* --------------------------------------------------------------------------
 * 2. Generate `packages/sitespec-renderer/src/templates/config.ts`
 * -------------------------------------------------------------------------- */
const rendererConfigEntries = renderableEntries
  .map((t) => {
    const r = t.renderer;
    const status = t.status ?? "active";
    const isLegacy = Boolean(t.isLegacy) || status === "legacy_preserved";
    const archetype = r.archetype ?? (isLegacy ? "legacy" : "modern-saas-modular");
    const version = String(t.version || "1.0");
    const fontPairingBlock = r.fontPairing
      ? `\n    fontPairing: {
      display: ${JSON.stringify(r.fontPairing.display)},
      body: ${JSON.stringify(r.fontPairing.body)},${r.fontPairing.googleFontsUrl ? `\n      googleFontsUrl: ${JSON.stringify(r.fontPairing.googleFontsUrl)},` : ""}
    },`
      : "";
    return `  ${JSON.stringify(t.id)}: {
    id: ${JSON.stringify(t.id)},
    version: ${JSON.stringify(version)},
    label: ${JSON.stringify(t.name)},
    layoutClass: ${JSON.stringify(`tpl-${t.id}`)},
    status: ${JSON.stringify(status)},
    isLegacy: ${isLegacy ? "true" : "false"},
    replacedBy: ${t.replacedBy ? JSON.stringify(t.replacedBy) : "null"},
    activityCategoryId: ${t.activityCategoryId ? JSON.stringify(t.activityCategoryId) : "null"},
    flagship: ${t.flagship ? "true" : "false"},
    archetype: ${JSON.stringify(archetype)},
    heroStyle: ${JSON.stringify(r.heroStyle)},
    cardStyle: ${JSON.stringify(r.cardStyle)},
    navStyle: ${JSON.stringify(r.navStyle)},
    bg: ${JSON.stringify(r.bg ?? "#FFFFFF")},
    surface: ${JSON.stringify(r.surface ?? "#FFFFFF")},
    headerBg: ${JSON.stringify(r.headerBg ?? "#FFFFFF")},
    headerInk: ${JSON.stringify(r.headerInk ?? "#0F172A")},
    ink: ${JSON.stringify(r.ink ?? "#0F172A")},
    muted: ${JSON.stringify(r.muted ?? "#475569")},
    border: ${JSON.stringify(r.border ?? "#E2E8F0")},
    accent: ${JSON.stringify(r.accent ?? t.ai.defaultPrimaryColor)},
    radius: ${JSON.stringify(r.radius ?? "0.75rem")},${r.sectionRhythm ? `\n    sectionRhythm: ${JSON.stringify(r.sectionRhythm)},` : ""}${fontPairingBlock}
  },`;
  })
  .join("\n");

const rendererConfigTs = `/**
 * AUTO-GENERATED by \`scripts/sync-templates.mjs\` from \`shared/template-registry.json\`.
 */
import type { ActiveTemplateId } from "../catalogue.js";

export type TemplateRegistryStatus = "active" | "staged" | "legacy_preserved" | "planned";

export type TemplateArchetype =
  | "legacy"
  | "editorial-hero-overlay"
  | "split-showcase-ribbon"
  | "asymmetric-bento-studio"
  | "lookbook-magazine-editorial"
  | "commerce-catalog-rail"
  | "authority-corporate-pillar"
  | "clinical-trust-panel"
  | "hospitality-gallery-stay"
  | "high-contrast-performance"
  | "warm-artisan-story"
  | "modern-saas-modular"
  | "portfolio-masonry-showcase";

export interface TemplateFontPairing {
  display: string;
  body: string;
  googleFontsUrl?: string;
}

export interface TemplateConfig {
  id: ActiveTemplateId;
  version: string;
  label: string;
  layoutClass: string;
  status: TemplateRegistryStatus;
  isLegacy: boolean;
  replacedBy: string | null;
  activityCategoryId: string | null;
  flagship: boolean;
  archetype: TemplateArchetype;
  heroStyle:
    | "centered"
    | "split"
    | "bold"
    | "corporate"
    | "warm"
    | "gradient"
    | "editorial"
    | "spotlight";
  cardStyle:
    | "flat"
    | "shadow"
    | "bordered"
    | "rounded"
    | "elevated-top-bar"
    | "editorial-hairline";
  navStyle: "minimal" | "underline" | "pill" | "dark-bar" | "centered-stack";
  bg?: string;
  surface?: string;
  headerBg?: string;
  headerInk?: string;
  ink?: string;
  muted?: string;
  border?: string;
  accent?: string;
  radius?: string;
  sectionRhythm?: string;
  fontPairing?: TemplateFontPairing;
}

export const TEMPLATE_CONFIGS: Record<ActiveTemplateId, TemplateConfig> = {
${rendererConfigEntries}
};

export function getTemplateConfig(id: ActiveTemplateId): TemplateConfig {
  return TEMPLATE_CONFIGS[id];
}
`;

fs.writeFileSync(
  path.join(rootDir, "packages", "sitespec-renderer", "src", "templates", "config.ts"),
  rendererConfigTs,
  "utf8",
);

/* --------------------------------------------------------------------------
 * 3. Generate `laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php`
 * -------------------------------------------------------------------------- */
function phpString(val) {
  return `'${String(val).replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

const phpIds = renderableEntries.map((t) => `        ${phpString(t.id)},`).join("\n");
const phpSelectableIds = selectableEntries.map((t) => `        ${phpString(t.id)},`).join("\n");
const phpLegacyIds = legacyEntries.map((t) => `        ${phpString(t.id)},`).join("\n");
const phpLegacyReplacements = legacyReplacementEntries
  .map(([oldId, newId]) => `        ${phpString(oldId)} => ${phpString(newId)},`)
  .join("\n");

const phpProfiles = renderableEntries
  .map((t) => {
    const status = t.status ?? "active";
    const isLegacy = Boolean(t.isLegacy) || status === "legacy_preserved";
    const archetype = t.renderer.archetype ?? (isLegacy ? "legacy" : "modern-saas-modular");
    const version = String(t.version || "1.0");
    return `        ${phpString(t.id)} => [
            'id' => ${phpString(t.id)},
            'version' => ${phpString(version)},
            'name' => ${phpString(t.name)},
            'category' => ${phpString(t.category)},
            'activity_category_id' => ${t.activityCategoryId ? phpString(t.activityCategoryId) : "null"},
            'business_category' => ${phpString(t.businessCategorySlug || "general_business")},
            'status' => ${phpString(status)},
            'is_legacy' => ${isLegacy ? "true" : "false"},
            'replaced_by' => ${t.replacedBy ? phpString(t.replacedBy) : "null"},
            'flagship' => ${t.flagship ? "true" : "false"},
            'archetype' => ${phpString(archetype)},
            'default_primary_color' => ${phpString(t.ai.defaultPrimaryColor)},
            'default_font_token' => ${phpString(t.ai.defaultFontToken)},
            'style_hint' => ${phpString(t.ai.styleHint || t.description)},
        ],`;
  })
  .join("\n");

const laravelCataloguePhp = `<?php

namespace App\\Support\\SiteSpec;

/**
 * Official dual-registry template catalogue (AUTO-GENERATED by \`scripts/sync-templates.mjs\` from \`shared/template-registry.json\`).
 *
 * - IDS / ids() / isRenderable(): all renderable templates (active + legacy_preserved; excludes planned).
 * - SELECTABLE_IDS / selectableIds() / isSelectable(): approved active templates offered for new projects.
 * - LEGACY_IDS / LEGACY_REPLACEMENTS: preserved legacy IDs kept renderable for existing customer projects.
 */
final class ActiveTemplateCatalogue
{
    /**
     * All renderable template IDs (active + legacy_preserved; planned IDs are excluded).
     *
     * @var list<string>
     */
    public const IDS = [
${phpIds}
    ];

    /**
     * Approved active template IDs selectable for new customer projects.
     *
     * @var list<string>
     */
    public const SELECTABLE_IDS = [
${phpSelectableIds}
    ];

    /**
     * Preserved legacy template IDs kept renderable for existing customer projects.
     *
     * @var list<string>
     */
    public const LEGACY_IDS = [
${phpLegacyIds}
    ];

    /**
     * @var array<string, string>
     */
    public const LEGACY_REPLACEMENTS = [
${phpLegacyReplacements}
    ];

    /**
     * @var array<string, array{
     *   id: string,
     *   version: string,
     *   name: string,
     *   category: string,
     *   activity_category_id: string|null,
     *   business_category: string,
     *   status: string,
     *   is_legacy: bool,
     *   replaced_by: string|null,
     *   flagship: bool,
     *   archetype: string,
     *   default_primary_color: string,
     *   default_font_token: string,
     *   style_hint: string
     * }>
     */
    private const PROFILES = [
${phpProfiles}
    ];

    /**
     * @return list<string>
     */
    public static function ids(): array
    {
        return self::IDS;
    }

    /**
     * @return list<string>
     */
    public static function renderableIds(): array
    {
        return self::IDS;
    }

    /**
     * @return list<string>
     */
    public static function selectableIds(): array
    {
        return self::SELECTABLE_IDS;
    }

    /**
     * @return list<string>
     */
    public static function legacyIds(): array
    {
        return self::LEGACY_IDS;
    }

    public static function contains(string $id): bool
    {
        return in_array($id, self::IDS, true);
    }

    public static function isRenderable(string $id): bool
    {
        return in_array($id, self::IDS, true);
    }

    public static function isSelectable(string $id): bool
    {
        return in_array($id, self::SELECTABLE_IDS, true);
    }

    public static function isLegacy(string $id): bool
    {
        return in_array($id, self::LEGACY_IDS, true);
    }

    public static function replacedBy(string $id): ?string
    {
        return self::LEGACY_REPLACEMENTS[$id] ?? null;
    }

    public static function version(string $id): ?string
    {
        return self::PROFILES[$id]['version'] ?? null;
    }

    /**
     * @return array{
     *   id: string,
     *   version: string,
     *   name: string,
     *   category: string,
     *   activity_category_id: string|null,
     *   business_category: string,
     *   status: string,
     *   is_legacy: bool,
     *   replaced_by: string|null,
     *   flagship: bool,
     *   archetype: string,
     *   default_primary_color: string,
     *   default_font_token: string,
     *   style_hint: string
     * }|null
     */
    public static function profile(string $id): ?array
    {
        return self::PROFILES[$id] ?? null;
    }

    /**
     * @return array<string, array{
     *   id: string,
     *   version: string,
     *   name: string,
     *   category: string,
     *   activity_category_id: string|null,
     *   business_category: string,
     *   status: string,
     *   is_legacy: bool,
     *   replaced_by: string|null,
     *   flagship: bool,
     *   archetype: string,
     *   default_primary_color: string,
     *   default_font_token: string,
     *   style_hint: string
     * }>
     */
    public static function profiles(): array
    {
        return self::PROFILES;
    }
}
`;

fs.writeFileSync(
  path.join(rootDir, "laravel", "app", "Support", "SiteSpec", "ActiveTemplateCatalogue.php"),
  laravelCataloguePhp,
  "utf8",
);

/* --------------------------------------------------------------------------
 * 4. Generate `src/data/templates.ts`
 * -------------------------------------------------------------------------- */
function formatFrontendEntry(t) {
  const status = t.status ?? "active";
  const isLegacy = Boolean(t.isLegacy) || status === "legacy_preserved";
  const archetype = t.renderer.archetype ?? (isLegacy ? "legacy" : "modern-saas-modular");
  const { desktop, mobile } = previewPathsFor(t);
  const alt = t.alt || `Pratonton reka bentuk ${t.name} untuk contoh ${t.sampleName} pada desktop.`;
  const mobileAlt =
    t.mobileAlt || `Pratonton reka bentuk ${t.name} untuk contoh ${t.sampleName} pada telefon.`;
  const version = String(t.version || "1.0");
  return `  {
    id: ${JSON.stringify(t.id)},
    version: ${JSON.stringify(version)},
    name: ${JSON.stringify(t.name)},
    category: ${JSON.stringify(t.category)},
    activityCategoryId: ${t.activityCategoryId ? JSON.stringify(t.activityCategoryId) : "null"},
    businessCategorySlug: ${JSON.stringify(t.businessCategorySlug || "general_business")},
    status: ${JSON.stringify(status)},
    isLegacy: ${isLegacy ? "true" : "false"},
    replacedBy: ${t.replacedBy ? JSON.stringify(t.replacedBy) : "null"},
    flagship: ${t.flagship ? "true" : "false"},
    archetype: ${JSON.stringify(archetype)},
    sampleName: ${JSON.stringify(t.sampleName)},
    description: ${JSON.stringify(t.description)},
    image: ${JSON.stringify(desktop)},
    mobileImage: ${JSON.stringify(mobile)},
    alt: ${JSON.stringify(alt)},
    mobileAlt: ${JSON.stringify(mobileAlt)},
    defaultPrimaryColor: ${JSON.stringify(t.ai.defaultPrimaryColor)},
    defaultFontToken: ${JSON.stringify(t.ai.defaultFontToken)},
    styleHint: ${JSON.stringify(t.ai.styleHint || t.description)},
  },`;
}

// Keep category filter pills ordered cleanly (official 12 categories first when present, then any remaining legacy labels)
const presentCategories = new Set(selectableEntries.map((t) => t.category));
const orderedOfficialCategories = OFFICIAL_ACTIVITY_CATEGORIES.map((c) => c.label).filter((lbl) =>
  presentCategories.has(lbl),
);
const extraLegacyCategories = Array.from(presentCategories).filter(
  (lbl) => !orderedOfficialCategories.includes(lbl),
);
const finalCategoryList = ["Semua", ...orderedOfficialCategories, ...extraLegacyCategories];

const frontendTemplatesTs = `/**
 * AUTO-GENERATED by \`scripts/sync-templates.mjs\` from \`shared/template-registry.json\`.
 *
 * - \`templates\`: customer-selectable \`active\` templates only (NEVER includes \`planned\` or \`legacy_preserved\`).
 * - \`legacyTemplates\`: preserved legacy metadata so existing projects render/display properly.
 * - \`resolveTemplateById(id)\`: resolves both active and legacy templates for Studio/Editor.
 */
export type TemplateRegistryStatus = "active" | "staged" | "legacy_preserved" | "planned";

export type TemplateItem = {
  id: string;
  version: string;
  name: string;
  category: string;
  activityCategoryId: string | null;
  businessCategorySlug: string;
  status: TemplateRegistryStatus;
  isLegacy: boolean;
  replacedBy: string | null;
  flagship: boolean;
  archetype: string;
  sampleName: string;
  description: string;
  image: string;
  mobileImage: string;
  alt: string;
  mobileAlt: string;
  defaultPrimaryColor: string;
  defaultFontToken: "sans-modern" | "sans-classic" | "serif-elegant";
  styleHint: string;
};

export const OFFICIAL_ACTIVITY_CATEGORIES = [
${OFFICIAL_ACTIVITY_CATEGORIES.map((c) => `  { id: ${JSON.stringify(c.id)}, label: ${JSON.stringify(c.label)} },`).join("\n")}
] as const;

export const templates: TemplateItem[] = [
${selectableEntries.map(formatFrontendEntry).join("\n")}
];

export const legacyTemplates: TemplateItem[] = [
${legacyEntries.map(formatFrontendEntry).join("\n")}
];

export const allRenderableTemplates: TemplateItem[] = [
${renderableEntries.map(formatFrontendEntry).join("\n")}
];

export const LEGACY_REPLACEMENT_MAP: Readonly<Record<string, string>> = {
${legacyReplacementEntries.map(([oldId, newId]) => `  ${JSON.stringify(oldId)}: ${JSON.stringify(newId)},`).join("\n")}
};

export const PLANNED_TEMPLATE_COUNT = ${plannedEntries.length};
export const STAGED_TEMPLATE_COUNT = ${stagedEntries.length};

export const templateCategories = [
${finalCategoryList.map((lbl) => `  ${JSON.stringify(lbl)},`).join("\n")}
] as const;

export function templateById(id: string | null | undefined): TemplateItem | undefined {
  return templates.find((item) => item.id === id);
}

export function resolveTemplateById(id: string | null | undefined): TemplateItem | undefined {
  if (!id) return undefined;
  return allRenderableTemplates.find((item) => item.id === id);
}

export function resolveActivityCategoryLabel(id: string | null | undefined): string | undefined {
  if (!id) return undefined;
  return OFFICIAL_ACTIVITY_CATEGORIES.find((item) => item.id === id)?.label;
}
`;

fs.writeFileSync(path.join(rootDir, "src", "data", "templates.ts"), frontendTemplatesTs, "utf8");

/* --------------------------------------------------------------------------
 * 5. Generate fallback SVG Previews ONLY for non-builtin SVG renderable templates
 * -------------------------------------------------------------------------- */
const svgFont = "Plus Jakarta Sans, ui-sans-serif, system-ui, -apple-system, sans-serif";

function escSvg(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function buildPreviewModel(entry) {
  if (entry.preview && !entry.preview.builtin) {
    return entry.preview;
  }
  const isDarkNav =
    entry.renderer.headerBg &&
    entry.renderer.headerBg.toLowerCase() !== "#ffffff" &&
    entry.renderer.headerBg.toLowerCase() !== (entry.renderer.bg ?? "#ffffff").toLowerCase();
  return {
    initial: entry.sampleName.trim().slice(0, 1).toUpperCase() || "G",
    tag: entry.category.toUpperCase().slice(0, 18),
    headline1: entry.name,
    headline2: "profesional & pantas.",
    subline: entry.description.slice(0, 74),
    cta: "Hubungi Kami",
    visualLabel: entry.sampleName,
    cards: ["Perkhidmatan Utama", "Pakej & Tawaran", "Lokasi & Hubungi"],
    cardNote: "Maklumat perniagaan",
    bg: entry.renderer.bg ?? "#F8FAFC",
    navBg: entry.renderer.headerBg ?? "#FFFFFF",
    navInk: entry.renderer.headerInk ?? "#0F172A",
    navMuted: isDarkNav ? "#CBD5E1" : (entry.renderer.muted ?? "#475569"),
    cardBg: entry.renderer.surface ?? "#FFFFFF",
    ink: entry.renderer.ink ?? "#0F172A",
    muted: entry.renderer.muted ?? "#475569",
    accent: entry.ai.defaultPrimaryColor,
    soft: "#EEF2F6",
    line: entry.renderer.border ?? "#E2E8F0",
  };
}

function makeDesktopSvg(entry, p) {
  const cards = p.cards
    .map((label, i) => {
      const x = 56 + i * 286;
      return `<rect x="${x}" y="444" width="270" height="106" rx="16" fill="${p.cardBg}" stroke="${p.line}"/>
<rect x="${x + 20}" y="466" width="32" height="6" rx="3" fill="${p.accent}"/>
<text x="${x + 20}" y="502" fill="${p.ink}" font-family="${svgFont}" font-size="16" font-weight="700">${escSvg(label)}</text>
<text x="${x + 20}" y="526" fill="${p.muted}" font-family="${svgFont}" font-size="12" font-weight="500">${escSvg(p.cardNote)}</text>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img">
  <rect width="960" height="600" fill="${p.bg}"/>
  <rect x="0" y="0" width="960" height="82" fill="${p.navBg}"/>
  <rect x="0" y="82" width="960" height="1" fill="${p.line}"/>
  <rect x="44" y="24" width="34" height="34" rx="10" fill="${p.accent}"/>
  <text x="61" y="47" fill="#FFFFFF" font-family="${svgFont}" font-size="16" font-weight="800" text-anchor="middle">${escSvg(p.initial)}</text>
  <text x="90" y="47" fill="${p.navInk}" font-family="${svgFont}" font-size="18" font-weight="700">${escSvg(entry.sampleName)}</text>
  <rect x="844" y="25" width="76" height="32" rx="16" fill="${p.accent}"/>
  <text x="882" y="45" fill="#FFFFFF" font-family="${svgFont}" font-size="12" font-weight="700" text-anchor="middle">Hubungi</text>
  <rect x="56" y="114" width="160" height="26" rx="13" fill="${p.soft}"/>
  <text x="136" y="131" fill="${p.accent}" font-family="${svgFont}" font-size="11" font-weight="700" text-anchor="middle" letter-spacing="1.2">${escSvg(p.tag)}</text>
  <text x="56" y="198" fill="${p.ink}" font-family="${svgFont}" font-size="42" font-weight="800" letter-spacing="-1">${escSvg(p.headline1)}</text>
  <text x="56" y="250" fill="${p.accent}" font-family="${svgFont}" font-size="42" font-weight="800" letter-spacing="-1">${escSvg(p.headline2)}</text>
  <text x="56" y="294" fill="${p.muted}" font-family="${svgFont}" font-size="16" font-weight="500">${escSvg(p.subline)}</text>
  <rect x="56" y="330" width="184" height="48" rx="24" fill="${p.accent}"/>
  <text x="148" y="360" fill="#FFFFFF" font-family="${svgFont}" font-size="14" font-weight="700" text-anchor="middle">${escSvg(p.cta)}</text>
  <rect x="612" y="122" width="292" height="278" rx="22" fill="${p.soft}" stroke="${p.line}"/>
  <text x="758" y="268" fill="${p.ink}" font-family="${svgFont}" font-size="15" font-weight="700" text-anchor="middle">${escSvg(p.visualLabel)}</text>
  ${cards}
</svg>
`;
}

function makeMobileSvg(entry, p) {
  const cards = p.cards
    .slice(0, 2)
    .map((label, i) => {
      const y = 516 + i * 116;
      return `<rect x="24" y="${y}" width="342" height="98" rx="16" fill="${p.cardBg}" stroke="${p.line}"/>
<rect x="44" y="${y + 22}" width="28" height="5" rx="2.5" fill="${p.accent}"/>
<text x="44" y="${y + 54}" fill="${p.ink}" font-family="${svgFont}" font-size="16" font-weight="700">${escSvg(label)}</text>
<text x="44" y="${y + 76}" fill="${p.muted}" font-family="${svgFont}" font-size="13">${escSvg(p.cardNote)}</text>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844" role="img">
  <rect width="390" height="844" fill="${p.bg}"/>
  <rect x="0" y="0" width="390" height="72" fill="${p.navBg}"/>
  <rect x="0" y="72" width="390" height="1" fill="${p.line}"/>
  <rect x="24" y="20" width="32" height="32" rx="9" fill="${p.accent}"/>
  <text x="40" y="42" fill="#FFFFFF" font-family="${svgFont}" font-size="15" font-weight="800" text-anchor="middle">${escSvg(p.initial)}</text>
  <text x="68" y="42" fill="${p.navInk}" font-family="${svgFont}" font-size="16" font-weight="700">${escSvg(entry.sampleName)}</text>
  <text x="24" y="170" fill="${p.ink}" font-family="${svgFont}" font-size="30" font-weight="800">${escSvg(p.headline1)}</text>
  <text x="24" y="208" fill="${p.accent}" font-family="${svgFont}" font-size="30" font-weight="800">${escSvg(p.headline2)}</text>
  <rect x="24" y="280" width="176" height="46" rx="23" fill="${p.accent}"/>
  <text x="112" y="308" fill="#FFFFFF" font-family="${svgFont}" font-size="14" font-weight="700" text-anchor="middle">${escSvg(p.cta)}</text>
  <rect x="24" y="352" width="342" height="140" rx="18" fill="${p.soft}" stroke="${p.line}"/>
  <text x="195" y="428" fill="${p.ink}" font-family="${svgFont}" font-size="15" font-weight="700" text-anchor="middle">${escSvg(p.visualLabel)}</text>
  ${cards}
</svg>
`;
}

const previewsOutDir = path.join(rootDir, "public", "templates");
fs.mkdirSync(previewsOutDir, { recursive: true });
let generatedSvgCount = 0;

for (const entry of renderableEntries) {
  if (entry.preview?.builtin) continue;
  if (previewExtFor(entry) !== "svg") continue;
  const desktopPath = path.join(previewsOutDir, `${entry.id}-desktop.svg`);
  const mobilePath = path.join(previewsOutDir, `${entry.id}-mobile.svg`);
  if (fs.existsSync(desktopPath) && fs.existsSync(mobilePath)) continue;
  const model = buildPreviewModel(entry);
  fs.writeFileSync(desktopPath, makeDesktopSvg(entry, model), "utf8");
  fs.writeFileSync(mobilePath, makeMobileSvg(entry, model), "utf8");
  generatedSvgCount += 2;
}

console.log(
  `Synced dual registry v2.0: ${selectableEntries.length} selectable, ${stagedEntries.length} staged (review-only), ${legacyEntries.length} legacy (preserved), ${renderableEntries.length} renderable, ${plannedEntries.length} planned (hidden), ${generatedSvgCount} fallback SVGs.`,
);
