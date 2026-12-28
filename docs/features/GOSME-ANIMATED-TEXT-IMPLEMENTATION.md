# GOSME Animated Text Feature — Implementation Documentation

**Branch:** `feat/gosme-animated-text` (based on `main` @ `9360294`)  
**Status:** Local implementation & automated checks complete — **not pushed, merged, or deployed** (awaiting owner review & approval).

---

## 1. Phase 1 — Technical Inspection Summary

1. **Homepage Hero:** [src/frontpage/HeroSection.tsx](../../src/frontpage/HeroSection.tsx) (`id="utama"`) styled by `.gosme-hero*` in [src/styles/index.css](../../src/styles/index.css). Exact placement requested: between `<p>Untuk Perniagaan Anda</p>` (line 19) and the descriptive paragraph below it (line 20).
2. **GrapesJS Integration:** [src/components/editor/GrapesSpikeCanvas.tsx](../../src/components/editor/GrapesSpikeCanvas.tsx) initializes GrapesJS `0.22.16` with external containers (`blocksContainer`, `layersContainer`, `selectorsContainer`, `stylesContainer`, `traitsContainer`), `registerGosmeBlocks()`, and custom component types (`editor.Components.addType`).
3. **Save / Reload / Export / Publish Pipeline:**
   - **Save draft:** `PUT /api/generations/{id}/grapes-draft` ([StoreGenerationGrapesDraftController.php](../../laravel/app/Http/Controllers/Api/StoreGenerationGrapesDraftController.php)) persists `{ html, css, saved_at, source: 'grapesjs' }` and calls `GrapesDraftRenderOverlay::applyToRenderedOutput()`.
   - **Preview & Published HTML:** `GrapesDraftRenderOverlay` builds the HTML document through [GrapesDraftDocument.php](../../laravel/app/Support/GrapesEditor/GrapesDraftDocument.php) (`entryHtml`), which feeds both preview output and published customer sites (`SiteReleasePublisher` → `*.gosme.my`).
   - **Download / Export HTML:** `downloadFullHtml()` inside [EditorPage.tsx](../../src/stitch/studio/EditorPage.tsx).
4. **Tests:** `npm test` runs Node's built-in `node --test` against `shared/*.test.mjs` (Node 22 natively imports `.ts`). Laravel PHPUnit tests reside under `laravel/tests/Feature/GrapesEditor/`.

---

## 2. Files Added & Modified

| File | Action | Purpose |
|---|---|---|
| `src/lib/animatedTextRuntime.ts` | Added | Shared zero-dependency runtime, config parser/sanitizer, Unicode-safe highlight slicer, static fallback HTML builder, `WeakMap`-tracked DOM mounter, standalone CSS/JS payload, and `injectAnimatedTextRuntimeIntoHtml()`. |
| `src/frontpage/AnimatedHeroText.tsx` | Added | React 19 Hero Section component rendering the two approved messages with Typewriter + Word Highlight, CSS-Grid zero-CLS sizer, `prefers-reduced-motion`, and WCAG 2.2.2 pause/play toggle. |
| `src/frontpage/HeroSection.tsx` | Modified | Placed `<AnimatedHeroText />` strictly between `"Untuk Perniagaan Anda"` and the descriptive paragraph. No other layout/CTA/image changes. |
| `src/styles/index.css` | Modified | Scoped `.gosme-hero-animated-*`, `.gosme-at-*`, responsive mobile rules, and `@media (prefers-reduced-motion: no-preference)` blink/glow keyframes. |
| `src/components/editor/registerAnimatedTextComponent.ts` | Added | Registers GrapesJS custom trait `gosme-messages-editor` (add/edit/remove messages), component type `gosme-animated-text`, and block `"Animated Text"` under category `"Asas"`. |
| `src/components/editor/GrapesSpikeCanvas.tsx` | Modified | Wires `registerAnimatedTextComponent(editor)`, teardown cleanup, and `selectedIsAnimatedText` state flag. |
| `src/stitch/studio/EditorPage.tsx` | Modified | Wraps exported `.html` with `injectAnimatedTextRuntimeIntoHtml()` and auto-opens **Tetapan** (`traits`) tab when an `Animated Text` component is selected. |
| `laravel/app/Support/GrapesEditor/AnimatedTextRuntimeInjector.php` | Added | Conditional, idempotent standalone CSS/JS injector for preview & published customer HTML (`zero` GrapesJS runtime dependency). |
| `laravel/app/Support/GrapesEditor/GrapesDraftDocument.php` | Modified | Invokes `AnimatedTextRuntimeInjector::injectIfNeeded()`. |
| `shared/animatedText.test.mjs` | Added | Unit & state-machine tests (approved wording, highlight slicing, XSS sanitization, clamping, idempotency, reduced motion, empty messages, `loop=false`, multi-instance & timer cleanup). |
| `package.json` | Modified | Added `shared/animatedText.test.mjs` to `npm test`. |
| `laravel/tests/Feature/GrapesEditor/GrapesAnimatedTextPublishTest.php` | Added | PHPUnit tests verifying conditional injection, attribute preservation, idempotency, and zero GrapesJS dependency. |

---

## 3. GrapesJS Component Registration & Traits

- **Component type:** `gosme-animated-text` (detected via `data-gosme-animated-text="1"`).
- **Block name:** `Animated Text` (category: `Asas`).
- **Custom trait:** `gosme-messages-editor` (add, edit, remove any number of messages; serialized as JSON array into `data-messages`).
- **Supported traits & defaults:**

| Trait Attribute | Default | Notes |
|---|---|---|
| `data-messages` | `["Bina Laman Web Percuma anda dalam 5 minit", "Percuma Sub Domain untuk Perniagaan Anda"]` | Custom multi-row editor (`+ Tambah Mesej` / `×`). |
| `data-animation-type` | `typewriter` | `typewriter` / `typewriter-highlight`. |
| `data-highlight-enabled` | `true` | Checkbox (`true`/`false`). |
| `data-highlight-words` | `Percuma, 5 minit, Sub Domain` | Comma/newline-separated, case-insensitive, longest-phrase-first. |
| `data-highlight-color` | `#00d4a4` | Color picker; validated via hex/rgb/hsl regex allowlist. |
| `data-typing-speed` | `70` | Clamped `20..300` ms/char. |
| `data-erasing-speed` | `35` | Clamped `10..200` ms/char. |
| `data-pause-duration` | `1500` | Clamped `300..8000` ms. |
| `data-loop` | `true` | Stops on last message when `false`. |
| `data-alignment` | `center` | `left` / `center` / `right` (synced to CSS `text-align`). |
| `data-cursor` | `true` | Blinking cursor hidden under `prefers-reduced-motion`. |

---

## 4. Runtime, Accessibility & Reliability

- **Zero external libraries:** Pure CSS + vanilla JS IIFE injected only when `data-gosme-animated-text` is present.
- **No duplicate timers / leaks:** `WeakMap<HTMLElement, () => void>` cancels any existing timer on re-mount; checks `el.isConnected` before every tick; unmounts on component removal and editor destroy.
- **Zero-CLS:** CSS Grid overlap (`.gosme-at-stage` with hidden `.gosme-at-sizer` holding the longest message) keeps height steady across Desktop/Tablet/Mobile.
- **Accessibility:** Screen-reader-only static summary (`.gosme-at-sr` / `.sr-only`), visual animated stage marked `aria-hidden="true"`, WCAG 2.2.2 pause/play toggle on the homepage, and `prefers-reduced-motion: reduce` displays static first message with zero timers and no cursor.
- **XSS safety:** DOM updates use `createTextNode` only; colors are validated with an allowlist regex; static fallback HTML escapes special characters.

---

## 5. Verification Results

- `npm run typecheck` (`tsc -b`): **PASS** (0 errors)
- `npm test`: **PASS** (`102 / 102` tests, `0` failed, `0` skipped — includes `6` new Animated Text tests)
- `npm run build` (`vite build`): **PASS**
- `oxlint` (4 new/modified TS/TSX files): **PASS** (`0` warnings, `0` errors)
- `git diff --check`: **PASS**
- `php -l` (3 Laravel PHP files): **PASS** (no syntax errors)
- **Visual browser screenshots / live Chromium QA:** **PENDING** in this headless container (`libnspr4.so` is absent so Puppeteer Chrome cannot start without installing OS libraries). A standalone exported HTML demo (`standalone-animated-text-demo.html`) was generated for quick local browser inspection.
- **Laravel PHPUnit CI:** Pending push/PR (local `php` binary is not installed in this container; `GrapesAnimatedTextPublishTest.php` passed `php -l`).
- **Database migrations:** None required (`0`).
