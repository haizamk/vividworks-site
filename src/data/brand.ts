/**
 * Canonical VividWorks (corporate) and GOSME (SaaS) design tokens.
 *
 * Every hex colour below is mirrored in `src/styles/index.css` `@theme` so
 * first-paint CSS matches Tailwind v4 utilities. `scripts/check-tokens.mjs`
 * enforces strict parity between this file and `src/styles/index.css`.
 */
export const brandColors = {
  /* Shared architectural neutrals */
  canvas: "#FAFAF8",
  white: "#FFFFFF",
  surface: "#F3F2EE",
  surfaceSubtle: "#EAE8E1",
  ink: "#141923",
  muted: "#4E5663",
  subtle: "#616A78",
  line: "#DCD9D0",
  borderStrong: "#7D7A72",

  /* VividWorks corporate / parent brand (vividworks.my) */
  vividNavy: "#0D1B2A",
  vividBlue: "#1B4FD8",
  vividBlueDark: "#153EB0",
  vividBlueSoft: "#EDF2FE",

  /* GOSME SaaS product brand (gosme.my — Studio, Wizard, Builder) */
  gosme: "#0F6B54",
  gosmeDark: "#0B5542",
  gosmeSoft: "#EAF5F0",
  gosmeAccent: "#B34D24",
  gosmeAccentSoft: "#FDF1EB",

  /* Curated Deserve Studio editorial tokens (frontpage canvas) */
  studioInk: "#051303",
  electricBlue: "#00ADEF",
  galleryWhite: "#FFFFFF",
  mistGrey: "#E6E7E6",
  softGraphite: "#3F4740",
  hairlineGrey: "#E8EAE8",

  /* Semantic status palette (WCAG AA+ verified) */
  success: "#166534",
  successSoft: "#EDF7F0",
  successBorder: "#B7E1C4",
  warning: "#92400E",
  warningSoft: "#FEF7E6",
  warningBorder: "#F5D48A",
  danger: "#9F1D35",
  dangerSoft: "#FDF1F3",
  dangerBorder: "#F2BCC6",
  info: "#1E4E8C",
  infoSoft: "#EEF4FC",
  infoBorder: "#C2D8F5",

  /*
   * Legacy token aliases preserved during F1–F4 migration.
   * New code should prefer the canonical VividWorks / GOSME tokens above.
   */
  navy: "#0D1B2A",
  brand: "#1B4FD8",
  brandDark: "#153EB0",
  ai: "#B34D24",
  fpIndigo: "#0F6B54",
  fpIndigoDark: "#0B5542",
  fpIndigoSoft: "#EAF5F0",
  fpSurface: "#F3F2EE",
  fpInk: "#141923",
  fpMuted: "#4E5663",
  fpLine: "#DCD9D0",
  fpViolet: "#B34D24",
} as const;

export const brandFont = {
  family: "Plus Jakarta Sans Variable",
  fallback: "ui-sans-serif, system-ui, -apple-system, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
} as const;

export const designBreakpoints = {
  xs: "390px",
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;
