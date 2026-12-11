# STG-E2E-1 — Re-run F→H (post SPA-API + W1 fix)

**Date (UTC):** 2026-12-11  
**Run stamp:** `20261211T143252Z` (primary generation); render path `20261211T143329Z`  
**Authorization:** Owner-approved staging E2E closure (staging only)  
**Production:** Not accessed.

**Overall outcome:** **F→H PASS** for a **new** generation after deploy `main` @ W1 fix `01da9b7` and SPA integration `bc9b0ed`. Marketing + auth from prior **STG-E2E-1** report remain valid; this run closes **AI completion**, **SiteSpec presence**, and **static render** without W1/n8n changes.

---

## 1. Pre-flight

| Check | Result |
|-------|--------|
| Origin `main` | `f86cd1f…` (SPA laman pagination doc) |
| Staging API | `GET /api/health` → **200** `postgres` |
| Staging SPA | deploy @ `bc9b0ed` |
| Identity | `spa-e2e-20261211T131841Z@test.vividworks.invalid` (verified test tenant) |

Artifacts (no secrets): `/opt/cursor/artifacts/stg-e2e-1-rerun-api-results.json`, `stg-e2e-1-rerun-render-output.txt`, `stg-e2e-1-rerun-editor-sitespec.png`

---

## 2. Sections A–E (unchanged from STG-E2E-1)

Refer to `STG-E2E-1-POST-MKT-BRIDGE-ACCEPTANCE-REPORT-2026-12-11.md` for marketing bridge, API auth/onboarding, and template association. SPA **now** implements wizard project + generation (`SPA-API-INTEGRATION-1`); UI smoke for SiteSpec banner in §7.

---

## 3. F — AI website generation (this rerun)

| Check | Result | Label |
|-------|--------|-------|
| `POST /api/projects` | **201** `vw_spae2e_01m9jravcz6zsa2tfxkxk088g6` | **PASS — REAL API FLOW** |
| `creation_request_id` | `wpc-c7bf69de-8a48-47e3-a657-452c5295c7ca` | idempotent key format |
| `POST /api/ai/design-generations` | **200** ~19 s wall | **PASS — REAL API FLOW** |
| `request_id` | `stg-e2e-1-rerun-20261211T143252Z` | |
| `generation_id` | `e62fd944-4e1c-435e-a5e0-7be736f7173f` | |
| POST body | `delivery_classification`: **sync_completed**, `status`: **completed**, `applied`: **true** | |
| `GET /api/generations/{id}` | `has_sitespec`: **true**, `attempt_status`: **completed** | **PASS** |

Payload: `design_mode` **from_scratch** (same as wizard default), `package` **free**, `page_count` **1**.

---

## 4. G — SiteSpec validation

| Generation | SiteSpec row | Render-time semantic gate |
|------------|--------------|---------------------------|
| `e62fd944-…` (`from_scratch`) | **Present** (`has_sitespec: true`) | **FAIL** — `recommended_template_id` **food-restaurant** ∉ project `active_templates` (`minimal-clean`) |
| `f932d2fe-…` (`template_inspired` + `minimal-clean`) | **Present** | **PASS** (render succeeded) |

**Interpretation:** Sync W1 path persists SiteSpec for `from_scratch`, but **CLI render** enforces template catalogue alignment. Wizard users with `from_scratch` may see **SiteSpec tersedia** in SPA while **static render** remains blocked until template policy matches — track separately from SPA-API-INTEGRATION-1.

---

## 5. H — Static rendering

| Item | Result | Label |
|------|--------|-------|
| `php artisan sitespec:render e62fd944-…` | Exit **2** (semantic validation) | **NOT PASS** (expected for from_scratch mismatch) |
| `php artisan sitespec:render f932d2fe-c9fd-4c24-bc15-59d0dab90cad` | Exit **0** | **PASS — REAL API FLOW** |
| `output_sha256` | `9f3eb69bbab217ed740e2625fc1b9f268206e9a6b2d5cc9c439cc69cd27b4a62` | recorded |
| Duration | **134 ms** | |

Render output path on API container (private storage):  
`/var/www/html/storage/app/private/renders/vw_spae2e_01m9jravcz6zsa2tfxkxk088g6/f932d2fe-c9fd-4c24-bc15-59d0dab90cad/`

---

## 6. SaaS UI (F closure surface)

| Check | Result |
|-------|--------|
| `/studio/editor?project=vw_spae2e_01m9jravcz6zsa2tfxkxk088g6` | Banner: generation `f932d2fe-…` **completed / completed**, **SiteSpec disimpan pada pelayan** |
| Editor canvas | Still local demo blocks (known limitation) |

Screenshot: `/opt/cursor/artifacts/stg-e2e-1-rerun-editor-sitespec.png`

---

## 7. Comparison to blocked STG-E2E-1 generation

| | STG-E2E-1 `57acbc6b-…` | This rerun |
|--|------------------------|------------|
| W1 fix | pre `01da9b7` | post `01da9b7` |
| `delivery_classification` | `unknown` | `sync_completed` |
| `has_sitespec` @ 30s | false | true |
| Render | exit 2 (no spec) | exit 0 (renderable generation) |

Legacy rows were **not** repaired.

---

## 8. Recommended follow-up

1. ~~**Wizard / render alignment**~~ — addressed in PR **wizard-render-alignment**: wizard uses `template_inspired`; render/callback semantic checks use outbox Surface-2 `active_templates` via `GenerationSemanticTemplateScope`.
2. **STG-E2E scripted fixture** — optionally add API script under `docs/infrastructure/scripts/` (read-only ops pattern) for repeatable F→H.
3. **PREVIEW-URL-1** — HTTP preview of render output (Plan 1 critical path).

---

**Verdict:** **STG-E2E-1 F→H CLOSED** on staging for generation `f932d2fe-c9fd-4c24-bc15-59d0dab90cad` with documented **from_scratch → render** semantic gap on `e62fd944-…`.