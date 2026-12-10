# RENDER-MVP-1 — Implementation record

| Field | Value |
|-------|--------|
| Run ID | `RENDER-MVP-1-IMPLEMENTATION-20261209` |
| Package | `packages/sitespec-renderer` @ `0.1.0` |
| Renderer version constant | `0.1.0` (`src/render/engine.ts`) |

## Starting baseline (verified)

| Item | Value |
|------|--------|
| Branch at start | `cursor/tmpl-assoc-1-2289` |
| HEAD at start | `b1ecc8598912138a2fbd34c75dd0552bfd12e5b0` |
| Audit reference SHA (`main`) | `713494f67ba242d71a0827a21d608633fcb79705` |
| Working tree | Untracked `docs/roadmap/`, `docs/operations/TMPL-ASSOC-1-…` preserved — renderer added under `packages/` and `docs/renderer/` |

SiteSpec schema on audit SHA unchanged: `laravel/resources/sitespec/canonical-sitespec-schema-v1.1.json`.

## Architecture

- **Library:** `packages/sitespec-renderer` (TypeScript, Node 22).
- **CLI:** `node dist/cli.js --spec … --profile … --out …`
- **Separation:** `contact/resolver.ts` (project profile) → `render/engine.ts` (orchestration) → `render/sections.ts` + `render/css.ts` + `templates/config.ts` (six adapters).
- **No DB** at render time; profile JSON supplied by caller (future Laravel publishes `ProjectContactProfile`).

### Output layout

```text
<out>/
  manifest.json
  pages/index.html          # slug home
  pages/<slug>.html         # additional pages
  assets/site.css
```

## Project contact resolver

### VERIFIED FACT — database gap (`main` @ `713494f67`)

`projects` table (`2026_12_01_100300_create_projects_table.php`) columns:

- `project_id`, `display_name`, `tenant_id`, `public_id`, `created_by_user_id`

**No** `primary_whatsapp`, `primary_email`, or `primary_phone` columns on baseline `main`.

### `contact_ref` → profile mapping (implementation)

| `contact_ref` | Profile field | Resolved output | Missing fallback |
|---------------|---------------|-----------------|------------------|
| `primary_whatsapp` | `project.primary_whatsapp` | `https://wa.me/<digits>` | Malay status text; no link |
| `primary_email` | `project.primary_email` | `mailto:…` | Malay status text |
| `primary_phone` | `project.primary_phone` | `tel:…` | Malay status text |

Display name: `business_name` ?? `display_name` ?? `project_id`.

### Proposed smallest DB change (not implemented — needs migration approval)

Add nullable contact columns on `projects` or a `project_profiles` 1:1 table with the three fields above. Laravel publish job loads row → JSON profile for renderer.

## Six template mapping

Source of truth: `laravel/app/Support/SiteSpec/ActiveTemplateCatalogue.php` — mirrored in `packages/sitespec-renderer/src/catalogue.ts`.

| Template ID | Config class | Hero style | Card style | Nav style |
|-------------|--------------|------------|------------|-----------|
| `minimal-clean` | `tpl-minimal-clean` | centered | flat | minimal |
| `premium-luxury` | `tpl-premium-luxury` | split | shadow | underline |
| `modern-commerce` | `tpl-modern-commerce` | bold | bordered | pill |
| `corporate-pro` | `tpl-corporate-pro` | corporate | bordered | underline |
| `food-restaurant` | `tpl-food-restaurant` | warm | rounded | minimal |
| `creative-tech` | `tpl-creative-tech` | gradient | shadow | pill |

Unknown template → error in `assertSiteSpecV11` / render engine.

## SiteSpec 1.1 field coverage matrix

See audit paths in `canonical-sitespec-schema-v1.1.json`. Renderer behaviour:

| Path | Renderer behaviour | Output | If missing |
|------|-------------------|--------|------------|
| `schema_version` | Must be `1.1` | — | Throw |
| `site.name` | Title suffix, footer | `<title>`, footer | Throw |
| `site.language` | `<html lang>` | `lang` attribute | Throw |
| `site.category` | Not shown (reserved) | — | — |
| `design.selected_template_id` | Template config + body class | CSS + `body.class` | Throw if unknown |
| `design.theme.primary_color` | CSS variable `--vw-primary` | `site.css` | Throw if invalid shape |
| `design.theme.font_token` | Font stack map | `site.css` | Throw if unknown token |
| `pages[].slug` | File name + nav | `pages/*.html` | Throw |
| `pages[].title` | Nav label, `<title>` | HTML | Throw |
| `sections[].type` | Section partial | `<section class="…">` | Throw if unknown |
| `sections[].id` | Fragment id | `id=""` | Throw |
| `sections[].heading` | `h1` (hero) or `h2` | HTML escaped | Throw |
| `sections[].description` | `<p>` | HTML escaped | Optional |
| `sections[].items[]` | Card grid | `.grid .card` | Optional |
| `sections[].image_ref` | Lookup `ctx.media` | `<img>` or missing message | Deterministic missing copy |
| `sections[].cta` | Internal link only | `.btn` | Optional; throw on bad href scheme |
| `sections[].contact_ref` | `resolveContactRef` | Link or fallback text | Optional field; fallback if profile incomplete |
| SEO (not in schema) | Derived from hero/page title | `<meta name="description">` | Best-effort |

## Golden fixtures

| File | Template | Pages | Contact test |
|------|----------|-------|----------------|
| `fixtures/sitespec/stg-e2e-1-sanitized.json` | `modern-commerce` | 1 | WhatsApp OK with profile |
| `fixtures/sitespec/golden-minimal-clean.json` | `minimal-clean` | 1 | Email |
| `fixtures/sitespec/golden-food-restaurant-two-page.json` | `food-restaurant` | 2 | Missing WhatsApp |

Provenance: `fixtures/PROVENANCE.md`.

Laravel structural + semantic: **PASS** on all three (automated in CI).

## CLI

```bash
cd packages/sitespec-renderer
npm ci && npm run build
node dist/cli.js --spec fixtures/sitespec/stg-e2e-1-sanitized.json \
  --profile fixtures/profiles/stg-e2e-1-profile.json \
  --out output/demo-stg
node dist/cli.js render-all-fixtures
```

## Tests

```bash
cd packages/sitespec-renderer && npm test
```

Covers: contact resolver, three golden renders, determinism, all six template IDs, schema version guard.

## CI

`.github/workflows/renderer-verify.yml` — renderer tests + golden render + Laravel fixture validation.

## Known limitations

- No `image_ref` asset copy pipeline (URLs via `media` map only).
- No Laravel Artisan integration yet.
- **Project contact columns not in DB** — profile must be passed explicitly until migration approved.
- Gallery section: minimal image + grid only.
- CTA external URLs rejected at SiteSpec semantic layer; renderer assumes same-site hrefs.
- Fixed footer year `2026` in HTML (deterministic; update deliberately when needed).

## Acceptance gates

| Gate | Status |
|------|--------|
| R1 Architecture & contract | **PASS** (with documented DB gap) |
| R2 Golden fixtures | **PASS** |
| R3 Core renderer | **PASS** |
| R4 Six templates | **PASS** (each ID tested) |
| R5 Regression & CI | **PASS** (workflow added; local tests green) |
| R6 Staging demonstration | **PASS** (static output under `packages/sitespec-renderer/output/fixtures-demo/`) |