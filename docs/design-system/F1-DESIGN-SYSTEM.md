# VividWorks / GOSME — F1 Design System & Token Mapping

**Phase:** F1 (Foundational Design System)  
**Branch:** `cursor/antigravity-redesign-f1-011b`  
**Stack:** React 19 + Vite + Tailwind CSS v4 (`@theme` in `src/styles/index.css`)  
**Source of Truth:** `src/styles/index.css` & `src/data/brand.ts` (enforced by `scripts/check-tokens.mjs`)

---

## 1. Audit Summary (Before F1)

| Finding | Impact | F1 Resolution |
|---------|--------|---------------|
| Fragmented dual palette (`brand`/`navy` vs unconnected `fp-indigo`/`fp-violet`) | VividWorks corporate pages and GOSME Studio/frontpage looked like two unrelated products | Unified shared warm-editorial neutrals with distinct **VividWorks Corporate** (Midnight Navy + Cobalt) and **GOSME SaaS** (Botanical Jade + Kiln Terracotta) brand tiers |
| Missing `--color-fp-surface` definition | `bg-fp-surface` was used in 14 files (including `StudioShell`, `DashboardPage`, `WizardPage`, `SettingsPage`, `EditorPage`, `AiPage`) and silently rendered transparent | Defined `--color-fp-surface: #f3f2ee` synced with `--color-surface` |
| Input accessibility defects in `Fields.tsx` | `outline-none` stripped `:focus-visible` rings; `border-line` (`#E5EBF3`) failed WCAG 1.4.11 3:1 UI contrast (~1.2:1); placeholder `#8b98aa` failed 4.5:1 text contrast (~2.9:1); error states lacked non-colour indicators; `text-sm` risked iOS Safari focus zoom | Added visible focus rings (`ring-3`), `--color-border-strong` (`4.29:1`), `--color-subtle` placeholders (`5.47:1`), `AlertCircle` icon on errors, `text-base sm:text-sm`, and `min-h-11` (44px) touch targets |
| Missing core primitives | No shared `Card`, `Badge`, or `Alert` components in `src/components/ui/` | Added composable `Card`, `Badge`, `Alert`, and barrel `src/components/ui/index.ts`; upgraded `Button`, `Modal`, and `Accordion` |
| Cross-platform build bug in `scripts/generate-template-previews.mjs` | `output.pathname` broke `npm run build` on Windows (`C:\C:\Users\...`) | Replaced with `fileURLToPath(new URL(..., import.meta.url))` |

---

## 2. Brand Colour Architecture & WCAG Contrast

Both brands share a **warm architectural neutral scale** so transitions between `vividworks.my` (corporate) and `gosme.my` (SaaS Studio) feel intentional and cohesive.

### 2.1 Shared Neutrals

| Token | Hex | Role | Verified Contrast |
|-------|-----|------|-------------------|
| `--color-canvas` | `#FAFAF8` | Default warm-paper page background | — |
| `--color-white` | `#FFFFFF` | Cards, sheets, inputs, modals | — |
| `--color-surface` | `#F3F2EE` | Secondary surface, Studio backdrop, inset panels | — |
| `--color-surface-subtle` | `#EAE8E1` | Pressed/subtle fill | — |
| `--color-ink` | `#141923` | Primary body & UI copy | `17.60:1` on white · `16.84:1` on canvas · `15.71:1` on surface (AAA) |
| `--color-muted` | `#4E5663` | Secondary descriptions & labels | `7.41:1` on white (AAA) · `6.61:1` on surface (AA+) |
| `--color-subtle` | `#616A78` | Placeholders, captions, metadata | `5.47:1` on white · `4.88:1` on surface (AA) |
| `--color-line` | `#DCD9D0` | Structural card & section dividers | Decorative hairline |
| `--color-border-strong` | `#7D7A72` | Interactive form control boundaries | `4.29:1` on white (WCAG 1.4.11 >= 3:1) |

### 2.2 VividWorks Corporate (`vividworks.my`)

| Token | Hex | Role | Verified Contrast |
|-------|-----|------|-------------------|
| `--color-vivid-navy` | `#0D1B2A` | Corporate display headings, dark anchors | `17.39:1` on white (AAA) |
| `--color-vivid-blue` | `#1B4FD8` | Corporate primary CTA & interactive links | `6.65:1` with white text (AA+) |
| `--color-vivid-blue-dark` | `#153EB0` | Hover/active cobalt & text on soft tint | `8.94:1` on white · `7.98:1` on `vivid-blue-soft` (AAA) |
| `--color-vivid-blue-soft` | `#EDF2FE` | Soft corporate pill/highlight surface | — |

### 2.3 GOSME SaaS Product (`gosme.my`)

| Token | Hex | Role | Verified Contrast |
|-------|-----|------|-------------------|
| `--color-gosme` | `#0F6B54` | Primary GOSME SaaS CTA, active Studio nav | `6.46:1` with white text · `5.79:1` on `gosme-soft` (AA+) |
| `--color-gosme-dark` | `#0B5542` | Hover/active GOSME jade & pill text | `8.78:1` on white · `7.87:1` on `gosme-soft` (AAA) |
| `--color-gosme-soft` | `#EAF5F0` | Active nav tint, soft Studio badges & highlights | — |
| `--color-gosme-accent` | `#B34D24` | Warm terracotta AI / creative highlight | `5.25:1` on white · `4.74:1` on `gosme-accent-soft` (AA) |
| `--color-gosme-accent-soft` | `#FDF1EB` | Soft AI / creative tint | — |

### 2.4 Semantic Status Palette

| Status | Foreground | Soft Background | Border | Verified Contrast |
|--------|------------|-----------------|--------|-------------------|
| **Success** | `--color-success` (`#166534`) | `--color-success-soft` (`#EDF7F0`) | `--color-success-border` (`#B7E1C4`) | `6.51:1` (AA+) |
| **Warning** | `--color-warning` (`#92400E`) | `--color-warning-soft` (`#FEF7E6`) | `--color-warning-border` (`#F5D48A`) | `6.64:1` (AA+) |
| **Danger** | `--color-danger` (`#9F1D35`) | `--color-danger-soft` (`#FDF1F3`) | `--color-danger-border` (`#F2BCC6`) | `7.05:1` (AAA) |
| **Info** | `--color-info` (`#1E4E8C`) | `--color-info-soft` (`#EEF4FC`) | `--color-info-border` (`#C2D8F5`) | `7.52:1` (AAA) |

---

## 3. Old-to-New Token Mapping

All legacy tokens remain defined in `src/styles/index.css` and `src/data/brand.ts` during F1 so existing marketing, Studio, and auth screens continue to work cleanly while adopting the unified palette immediately. F2–F4 will progressively replace legacy class names with canonical tokens.

| Legacy Token (`Before F1`) | Old Value | New Alias Value (`F1`) | Canonical Replacement (`Use in F2–F4`) |
|----------------------------|-----------|------------------------|----------------------------------------|
| `--color-navy` | `#0a1730` | `#0d1b2a` | `--color-vivid-navy` |
| `--color-ink` | `#102033` | `#141923` | `--color-ink` (canonical) |
| `--color-brand` | `#1554e0` | `#1b4fd8` | `--color-vivid-blue` |
| `--color-brand-dark` | `#1146be` | `#153eb0` | `--color-vivid-blue-dark` |
| `--color-ai` | `#6558e0` | `#b34d24` | `--color-gosme-accent` |
| `--color-surface` | `#f4f7fb` | `#f3f2ee` | `--color-surface` (canonical) |
| `--color-muted` | `#46566c` | `#4e5663` | `--color-muted` (canonical) |
| `--color-line` | `#e5ebf3` | `#dcd9d0` | `--color-line` (canonical) |
| `--color-fp-indigo` | `#4f46e5` | `#0f6b54` | `--color-gosme` |
| `--color-fp-indigo-dark` | `#4338ca` | `#0b5542` | `--color-gosme-dark` |
| `--color-fp-indigo-soft` | `#eef2ff` | `#eaf5f0` | `--color-gosme-soft` |
| `--color-fp-surface` | *(undefined)* | `#f3f2ee` | `--color-surface` |
| `--color-fp-ink` | `#0f172a` | `#141923` | `--color-ink` |
| `--color-fp-muted` | `#475569` | `#4e5663` | `--color-muted` |
| `--color-fp-line` | `#e2e8f0` | `#dcd9d0` | `--color-line` |
| `--color-fp-violet` | `#7c3aed` | `#b34d24` | `--color-gosme-accent` |
| Hardcoded `#9f1239` (in `Fields.tsx`) | `#9f1239` | — | `--color-danger` (`#9f1d35`) |
| Hardcoded `#8b98aa` (placeholder) | `#8b98aa` | — | `--color-subtle` (`#616a78`) |

### Button Variant Mapping

| Legacy Variant | Canonical Equivalent | Notes |
|----------------|----------------------|-------|
| `indigo` | `gosme` | Both render GOSME primary jade |
| `indigoSecondary` | `gosmeSecondary` | Both render GOSME outlined white button |
| `indigoGhost` | `gosmeGhost` | Both render GOSME ghost button |
| `onIndigo` | `onGosme` | High-contrast white button on GOSME surfaces |

---

## 4. Typography, Spacing, Radii, Shadows & Breakpoints

### 4.1 Typography
- **Primary Sans:** `"Plus Jakarta Sans Variable", ui-sans-serif, system-ui, -apple-system, sans-serif` (maintained per brand requirements; full Latin & Malay glyph legibility).
- **Monospace:** `--font-mono` for tenant slugs, project IDs, and URLs.
- **Scale Tokens (`@theme`):**
  - `--text-display`: `3.25rem` (`52px`) / line-height `1.08` / tracking `-0.03em`
  - `--text-h1`: `2.25rem` (`36px`) / line-height `1.15` / tracking `-0.025em`
  - `--text-h2`: `1.75rem` (`28px`) / line-height `1.22` / tracking `-0.02em`
  - `--text-h3`: `1.25rem` (`20px`) / line-height `1.32` / tracking `-0.015em`
  - `--text-body-lg`: `1.0625rem` (`17px`) / line-height `1.65`
  - `--text-body`: `0.9375rem` (`15px`) / line-height `1.6`
  - `--text-caption`: `0.8125rem` (`13px`) / line-height `1.45`
  - `--text-overline`: `0.75rem` (`12px`) / line-height `1.3` / tracking `0.06em`
- **Utility:** `.vw-tabular-nums` for pricing, quota counters, and analytics metrics.

### 4.2 Spacing & Mobile-First Touch Rhythm
- `--spacing-touch`: `2.75rem` (`44px` minimum interactive target height)
- `--spacing-topbar`: `4rem` (`64px`)
- `--spacing-sidebar`: `17.5rem` (`280px` Studio navigation rail)
- `--spacing-section-sm` / `-md` / `-lg`: `3.5rem` / `5rem` / `6.5rem`

### 4.3 Border Radius
- `--radius-control`: `0.75rem` (`12px` — inputs, buttons, compact controls)
- `--radius-card`: `1rem` (`16px` — standard cards, alerts, modals)
- `--radius-panel`: `1.25rem` (`20px` — featured panels)
- `--radius-sheet`: `1.5rem` (`24px` — hero preview frames & major surfaces)

### 4.4 Shadows (Warm Ink Tinted)
- `--shadow-xs`: subtle control lift (`rgb(13 27 42 / 0.05)`)
- `--shadow-card`: default card depth
- `--shadow-elevated`: interactive hover / dropdown / sticky floating element
- `--shadow-modal`: dialog elevation over blurred backdrop

### 4.5 Responsive Breakpoints (Mobile-First)
- `xs`: `390px` (`--breakpoint-xs: 24.375rem`, standard Malaysian mobile viewport)
- `sm`: `640px` · `md`: `768px` · `lg`: `1024px` · `xl`: `1280px` · `2xl`: `1536px`

---

## 5. Foundational UI Components (`src/components/ui/`)

All foundational primitives are exported from `src/components/ui/index.ts`:

| Component | File | Key Capabilities |
|-----------|------|------------------|
| `Button` | `src/components/ui/Button.tsx` | VividWorks (`primary`, `secondary`, `ghost`, `light`, `outlineLight`), GOSME (`gosme`, `gosmeSecondary`, `gosmeGhost`, `onGosme`), `danger`/`dangerGhost`, legacy `indigo*` aliases; sizes `sm`/`md`/`lg`; `loading`, `fullWidth`, `shape`, `href` (Router/external/hash), visible focus rings |
| `TextField`, `AreaField`, `SelectField` | `src/components/ui/Fields.tsx` | Mobile-safe `text-base sm:text-sm`, `min-h-11`, `tone="vivid" \| "gosme"`, accessible focus ring, high-contrast border & placeholder, `required` indicator, `AlertCircle` icon + `role="alert"` error messaging, clean native `<select>` affordance |
| `Card` (+ `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) | `src/components/ui/Card.tsx` | Variants `default`, `elevated`, `surface`, `outlined`, `interactive`, `vivid`, `gosme`; padding `none`/`sm`/`md`/`lg`; semantic element via `as` prop |
| `Badge` | `src/components/ui/Badge.tsx` | Tones `neutral`, `vivid`, `gosme`, `accent`, `success`, `warning`, `danger`, `info`; optional `dot`; sizes `sm`/`md` |
| `Alert` | `src/components/ui/Alert.tsx` | Tones `info`, `success`, `warning`, `danger`, `gosme`; semantic `role="status"` / `role="alert"`; icon, title, body, optional `action` slot |
| `Modal` | `src/components/ui/Modal.tsx` | Focus trap, ESC close, body scroll lock, portal rendering, backdrop blur, `size="sm" \| "md" \| "lg" \| "xl"` |
| `Accordion` | `src/components/ui/Accordion.tsx` | Keyboard navigation (`ArrowUp`/`ArrowDown`/`Home`/`End`), `tone="vivid" \| "gosme"`, smooth grid-row collapse, visible focus styling |
