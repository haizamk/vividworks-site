# SPA-API-INTEGRATION-1 — Implementation report

**Date (UTC):** 2026-12-11
**Task ID:** SPA-API-INTEGRATION-1
**Base refs:** Origin `main` `2380317`; staging deploy `3cf55c7` (pre-this work; unchanged by this PR)

**Commit / deploy**

| Item | Value |
|------|--------|
| PR | [#64](https://cursor.com/codebase/khairul-haizam/vividworks-site/pull/64) — SPA-API-INTEGRATION-1 |
| Branch | `cursor/spa-api-integration-1-cb10` |
| **HEAD commit** | `07ffac6907ac37f9479dcdd26f782386ca156f5f` |
| Notable commits | `5dcb0d2` (t26 project-create idempotency); `07ffac6` (t28 v5 review fixes) |

**Git:** Commits **pushed** to Origin on the branch above. **Not merged** into `main`. **Not deployed** to staging or production. **No staging or production migration** has been executed from this PR. GitHub mirror push not performed. Merge and deploy (including running `2026_12_11_120000_add_creation_request_id_to_projects_table.php` on live DBs) remain **awaiting separate owner approval**.

---

## 1. Implementation summary

The SaaS SPA now calls the existing Laravel **project create** and **design-generation** endpoints from the wizard, persists the returned `project_id` and generation identifiers in session storage, surfaces **backend generation status** in Studio (dashboard + editor), and preserves **`?template=`** through the login redirect.

**Backend addition (read-only, required for Studio reload):** two GET routes were added because `main` previously exposed only `POST /api/projects` and `POST /api/ai/design-generations`, which could not satisfy “load project / revisit generation status” without inventing client-only state.

| Area | Before | After |
|------|--------|-------|
| Wizard final step | Local timeout → demo editor | Idempotent `POST /api/projects` (`creation_request_id`) + `POST /api/ai/design-generations` |
| Login redirect | Lost query string | `rememberAuthReturnTo` + `resolveLoginDestination` |
| Studio | `demoUser` only | `BackendProjectStatus` loads `GET /api/projects/{id}` |
| Editor | Demo blocks only | Same + live generation status polling while in progress |

**Not in scope (unchanged):** W1/n8n delivery, async callbacks, GrapesJS, marketing site, production.

---

## 2. Files changed

Inventory verified against `git diff --name-only origin/main...07ffac6907ac37f9479dcdd26f782386ca156f5f` (**29 paths** at implementation HEAD). Tags **[t26–t28]** = project-creation idempotency and v5 review fixes.

| File | Reason |
|------|--------|
| `docs/operations/SPA-API-INTEGRATION-1-IMPLEMENTATION-REPORT-2026-12-11.md` | Implementation and acceptance record |
| `laravel/app/Http/Controllers/Api/ShowProjectController.php` | GET project + latest generation summary |
| `laravel/app/Http/Controllers/Api/ShowGenerationController.php` | GET generation status for polling |
| `laravel/app/Http/Controllers/Api/StoreProjectController.php` | **[t26–t28]** `creation_request_id` idempotent create / replay |
| `laravel/app/Models/Project.php` | **[t26]** `creation_request_id` fillable |
| `laravel/database/migrations/2026_12_11_120000_add_creation_request_id_to_projects_table.php` | **[t26]** unique `(tenant_id, creation_request_id)` |
| `laravel/routes/api.php` | Register GET project/generation routes (auth + verified) |
| `laravel/tests/Feature/ShowProjectGenerationTest.php` | GET route feature tests |
| `laravel/tests/Feature/ProjectCreationIdempotencyTest.php` | **[t26–t28]** idempotent POST / replay-before-template tests |
| `src/lib/projectApi.ts` | API client; **[t26]** `creation_request_id`, accept 200/201 on create |
| `src/lib/projectSession.ts` | Wizard attempt + generation intent; **[t26–t28]** `creationRequestId` / `wpc-` UUID mint |
| `src/lib/wizardProjectFlow.ts` | **[t26]** `createOrResumeWizardProject()` |
| `src/lib/wizardGenerationFlow.ts` | Generation retry + t20–t22 identity validation |
| `src/lib/authReturnTo.ts` | Safe return paths after login |
| `src/lib/authFlow.ts` | Post-login navigation to intended URL |
| `src/components/auth/RequireAuth.tsx` | Store full path+search before login |
| `src/pages/LoginPage.tsx` | Pass `from` into `completeLoginNavigation` |
| `src/pages/WizardPage.tsx` | Wizard API flow; **[t26]** uses `createOrResumeWizardProject` |
| `src/hooks/useBackendProject.ts` | Load/refresh/poll backend project |
| `src/components/studio/BackendProjectStatus.tsx` | Studio banner: API project + status |
| `src/stitch/studio/EditorPage.tsx` | Backend status; `?project=` |
| `src/stitch/studio/DashboardPage.tsx` | Backend status for active project |
| `shared/projectApi.test.mjs` | Mocked API client; **[t26]** `creation_request_id` |
| `shared/projectSession.test.mjs` | Wizard lifecycle; **[t26–t28]** creation key / UUID mint test |
| `shared/wizardProjectFlow.test.mjs` | **[t26]** project-create idempotency suites |
| `shared/wizardGenerationFlow.test.mjs` | Generation retry + identity suites (t20–t22) |
| `shared/authReturnTo.test.mjs` | Template preservation helpers |
| `shared/authFlow.test.mjs` | Return-path navigation |
| `package.json` | `npm test` includes wizard/project test modules |

---

## 3. API contract (SPA uses)

Base URL: `VITE_LARAVEL_API_URL` (no trailing slash).
Auth: `Authorization: Bearer <sanctum token>` from `vividworks.auth.session`.

### `POST /api/projects` (extended — idempotent when keyed)

**Request**

```json
{
  "display_name": "string, required, max 255",
  "selected_template_id": "string, required for starter on *new* create; official catalogue id",
  "creation_request_id": "optional; SPA wizard sends on every create attempt"
}
```

**`creation_request_id` (optional)**

- Format: `wpc-` + RFC4122 UUID, matching `^wpc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` (case-insensitive).
- Example: `wpc-550e8400-e29b-41d4-a716-446655440000`.
- Distinct from design-generation `request_id` (`spa-…` per project generation intent).

**Idempotency scope:** replay is resolved only for the **authenticated user’s tenant**: lookup `(tenant_id, creation_request_id)`. Another tenant cannot retrieve a project by reusing the same key.

**Success `201` — new project created**

```json
{
  "message": "Projek dicipta.",
  "project_id": "vw_…",
  "public_id": "uuid",
  "display_name": "…",
  "selected_template_id": "minimal-clean"
}
```

**Success `200` — idempotent replay (same tenant + same `creation_request_id`)**

Returns the **original** stored project (first successful create wins for `display_name` / `selected_template_id`). Entitlement and template policy are not re-evaluated on replay.

```json
{
  "message": "Projek sedia wujud untuk kunci penciptaan ini.",
  "project_id": "vw_…",
  "public_id": "uuid",
  "display_name": "…",
  "selected_template_id": "minimal-clean"
}
```

### `GET /api/projects/{projectId}` (new)

**Success `200`**

```json
{
  "project_id": "vw_…",
  "public_id": "uuid",
  "display_name": "…",
  "selected_template_id": "minimal-clean",
  "latest_generation": {
    "generation_id": "uuid",
    "request_id": "spa-…",
    "status": "invoking",
    "attempt_status": "ambiguous",
    "has_sitespec": false
  }
}
```

`latest_generation` is `null` when no generation exists.
`403` when project not owned (`project_forbidden`).

### `POST /api/ai/design-generations` (existing)

**Request** (wizard uses `from_scratch`, `page_count: 1`, `package: "free"`)

```json
{
  "project_id": "vw_…",
  "request_id": "unique per attempt; SPA uses stable spa-uuid per project session",
  "page_count": 1,
  "package": "free",
  "design_mode": "from_scratch",
  "language": "ms",
  "business": {
    "name": "…",
    "category": "retail",
    "description": "…"
  }
}
```

**Success `200`** (fields from `F1MockDispatcher` / service; not all always present)

```json
{
  "received": true,
  "applied": false,
  "delivery_classification": "unknown",
  "generation_id": "uuid",
  "request_id": "…",
  "status": "invoking",
  "attempt_status": "ambiguous"
}
```

**Duplicate `409`**

```json
{
  "received": false,
  "error_code": "identity_conflict",
  "message": "A generation already exists for this project_id and request_id."
}
```

SPA handles `409` by loading `latest_generation` via `GET /api/projects/{id}`.

Terminal statuses treated as non-polling: `completed`, `failed`, `expired`, `rejected`.
**SPA does not mark complete when `has_sitespec` is false.**

### `GET /api/generations/{generationId}` (new)

**Success `200`**

```json
{
  "generation_id": "uuid",
  "project_id": "vw_…",
  "request_id": "…",
  "status": "invoking",
  "attempt_status": "ambiguous",
  "has_sitespec": false
}
```

---

## 4. Test results (latest validation — through t28u)

| Suite | Command | Result |
|-------|---------|--------|
| Frontend unit | `npm test` | **47/47 pass** (generation identity + `wizardProjectFlow` + creation-key mint) |
| Typecheck | `npm run typecheck` | **PASS** |
| Laravel feature | `./vendor/bin/phpunit --filter …` from `laravel/` (see below) | **7/7 pass** (validated at t28u; not re-run for this doc edit) |
| Whitespace | `git diff --check` | **Exit 0** |

Laravel command used for the 7/7 result. **Working directory:** `laravel/` (same effect as `cd laravel && …` when the shell starts at the repo top level).

```bash
./vendor/bin/phpunit --filter 'ShowProjectGenerationTest|ProjectCreationIdempotencyTest'
```

Mocked frontend tests only; no staging browser run in this task (deploy not authorized).

---

## 5. Known limitations

1. **AI delivery** — Staging can still return `status: invoking` without `has_sitespec` (STG-E2E-1). SPA now shows that honestly; it does not fix W1/n8n.
2. **Editor canvas** — Still local demo blocks; no SiteSpec-driven editor until a later milestone.
3. **No project list API** — Only one “active” project id in session; dashboard uses last wizard project.
4. **Backend read routes** — New GET endpoints require API deploy before staging acceptance works end-to-end.
5. **409 handling** — On `identity_conflict`, recovery uses `latest_generation` only when `latest_generation.request_id` matches the current `request_id` (see `recoverGenerationIdFromProjectConflict` in `wizardGenerationFlow.ts`).
6. **Project-create migration** — `creation_request_id` column and unique `(tenant_id, creation_request_id)` exist in repo migration only until owner-approved API deploy runs migrations on staging/production.

---

## 6. Staging acceptance procedure (manual — do not auto-deploy)

**Prerequisites:** Deploy API + SaaS UI builds containing this implementation to staging (`app-staging`, `api-staging`).

1. Log out; open `https://preview.vividworks.my/templates/` while logged out.
2. Click template CTA → confirm redirect to login with message referencing wizard.
3. Log in as approved staging identity (password via secure channel only).
4. Confirm landing URL is `https://app-staging.vividworks.my/wizard?template=minimal-clean` (template preserved).
5. Complete wizard once; on final step confirm API calls (network tab): `POST /api/projects` **201** (or **200** on idempotent replay with same `creation_request_id`), `POST /api/ai/design-generations` **200**.
6. Note `project_id` in Studio banner; verify same id via authenticated `GET /api/projects/{id}`.
7. Confirm `selected_template_id` is `minimal-clean` in API response.
8. Record `generation_id` and `request_id` from banner or generation response.
9. Confirm UI shows backend `status` / `attempt_status` (e.g. `invoking`) — **not** “completed” unless `has_sitespec: true`.
10. Navigate away to `/studio`, return to `/studio/editor?project={id}`; confirm status refreshes (poll every 12s while in progress).

**Pass criteria for SPA-API-INTEGRATION-1:** steps 4–10 with real API traffic.
**Separate criterion for full E2E:** `has_sitespec: true` and render path (not required to pass this task).

Use **one** project and **one** generation request per acceptance run.

---

## 7. Status separation

| Dimension | Status after this implementation |
|-----------|-----------------------------------|
| **SPA integration** | **Implementation-complete** (pending deploy + manual acceptance) |
| **AI async delivery** | **Unchanged** — may remain `invoking` on staging |
| **SiteSpec availability** | **Independent** — shown only when `has_sitespec: true` |

---

## 8. Recommended next task

1. **Owner-approved deploy** of API + SaaS UI to staging, then re-run **STG-E2E-1** sections D–H through the SPA (not curl-only).
2. **W1-STG-DIAGNOSE** (separate authorization) if generation stays `invoking` without SiteSpec.
3. **SPA-PROJECT-LIST** or **GET /api/projects** index when multi-project UX is required.

---

## 9. Production

No production configuration, deploy, or testing was performed.

---

## 10. Guru review corrections (PR #64)

### FIX 1 — SiteSpec source of truth

- Removed inference `has_sitespec: Boolean(applied) && status === "completed"` from `WizardPage.tsx`.
- Added `fetchAuthoritativeGenerationSummary()` in `projectApi.ts`: uses POST `has_sitespec` only when the backend sends a boolean; otherwise **GET** `/api/generations/{id}` or project `latest_generation`.
- `generationStatusLabel` treats SiteSpec as available only when `has_sitespec === true`.
- Test: `applied=true` on POST with GET `has_sitespec: false` must not produce a “SiteSpec tersedia” label (`shared/projectApi.test.mjs`).

### FIX 2 — Wizard project lifecycle

- Replaced global `vividworks.wizard.projectId` with **`WizardAttempt`** (`attemptId`, optional `projectId`, `submitted` flag) in `projectSession.ts`.
- **Resume / retry:** in-progress attempt (`submitted: false`) reuses the same `projectId` and stable `request_id` via generation intent.
- **New project:** after `submitted: true`, next wizard entry (or `?new=1` / “Projek baharu”) starts a new attempt and creates a new API project on submit.
- Prior project generation intents are **not** deleted; `setActiveProjectId` still points at the last successful project.
- Tests: `shared/projectSession.test.mjs` (retry, second project, intent recovery).

### Post–v2: persist generation intent before summary GET

- `wizardGenerationFlow.ts` — `writeWizardGenerationIntent` runs immediately when POST returns `generation_id`, before `fetchAuthoritativeGenerationSummary`.
- Retry after GET failure uses stored `generationId` (`startOrResumeDesignGeneration`) without a second POST.
- Tests: `wizardGenerationFlow retry recovery` in `shared/wizardGenerationFlow.test.mjs`.

### t20 — Generation identity validation (stored intent + identity_conflict)

- **`resolveReusableGenerationId()`** — validate `projectId` and `requestId` before reuse; reject mismatches with HTTP 409; do not overwrite stored intent.
- **`recoverGenerationIdFromProjectConflict()`** — on `identity_conflict`, use `getProject` → `latest_generation` only when `latest_generation.request_id` equals the current `requestId`.
- No unverified GET, no silent attachment of another request’s generation.
- Tests: `wizardGenerationFlow identity validation` suite.

### t21 — Intent validation before empty generationId

- Reordered `resolveReusableGenerationId()`: identity checks run **before** treating empty `generationId` as “no intent”.
- Prevents mismatched stored intent with empty `generationId` from falling through to a new POST.
- Tests: mismatched project/request + empty `generationId` → 409; matching identity + empty `generationId` → POST allowed.

### t22 — POST response request_id check

- **`assertPostResponseRequestId()`** in `completeDesignGenerationAfterPost()` — when `result.request_id` is present, require exact match with current `requestId` before `persistGenerationIntentIfPresent()`.
- Mismatch → HTTP 409; no persist, no GET, no automatic POST.
- Absent `result.request_id` → existing behavior unchanged.
- Tests: `wizardGenerationFlow POST response request_id` suite.

### t26 — Project creation idempotency (t26u)

- **Problem:** `project_id` was stored on the wizard attempt only after a successful HTTP response; a lost response after server-side create could produce **duplicate projects** on retry. Generation already had stable `request_id`; project create did not.
- **Client:** Each `WizardAttempt` carries `creationRequestId` (`wpc-<uuid>`), persisted in `sessionStorage` before `POST`. `createOrResumeWizardProject()` in `wizardProjectFlow.ts` sends `creation_request_id` on every create attempt (distinct from generation `spa-*` `request_id`).
- **API / DB:** `POST /api/projects` accepts optional `creation_request_id`; migration adds `projects.creation_request_id` with unique `(tenant_id, creation_request_id)`; replay returns **HTTP 200** with the original project payload.
- Tests: `shared/wizardProjectFlow.test.mjs`, `laravel/tests/Feature/ProjectCreationIdempotencyTest.php`.

### t28 — v5 review fixes (t28u)

**FIX A — UUID fallback compatibility (`projectSession.ts`)**

- `mintWizardCreationRequestId()` always emits `wpc-` + RFC4122 UUID v4 (`crypto.randomUUID`, else `getRandomValues` / safe fallback). No timestamp/random-string keys that fail Laravel regex `^wpc-[0-9a-f]{8}-…$`.
- `WIZARD_CREATION_REQUEST_ID_PATTERN` exported for tests; regression test simulates missing `crypto.randomUUID()`.

**FIX B — Idempotent replay before template policy (`StoreProjectController.php`)**

- After request validation and tenant resolution, lookup existing project by **`tenant_id` + `creation_request_id`**.
- If found → **HTTP 200** with stored project (entitlement and `ProjectTemplatePolicy` **not** re-run on replay).
- If not found → entitlement + template validation, then create (unique-constraint race recovery unchanged). Cross-tenant replay cannot return another tenant’s project.
- Regression: replay with invalid `selected_template_id` still **200** and same `project_id` / template; no second DB row (`test_idempotent_replay_returns_existing_project_before_template_validation`).
