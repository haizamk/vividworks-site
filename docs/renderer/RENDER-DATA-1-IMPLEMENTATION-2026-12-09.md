# RENDER-DATA-1 — Project profiles implementation

| Field | Value |
|-------|--------|
| Run ID | `RENDER-DATA-1-IMPLEMENTATION-20261209` |
| Table | `project_profiles` (1:1 with `projects`) |

## Architecture

- **`projects`** — canonical project identity (`id` UUID PK, business key `project_id` text, `display_name`, …).
- **`project_profiles`** — optional business/contact fields; **at most one** row per project.
- **Renderer** — unchanged; still accepts caller-supplied JSON. Laravel uses `ProjectProfileData::toRendererProfileJson()` before CLI invocation.

```
projects (1) ────── (0..1) project_profiles
     id (uuid)  ←──  project_id (uuid FK, UNIQUE)
```

**Important:** `project_profiles.project_id` references **`projects.id`** (internal UUID), not the text `projects.project_id` business key. Renderer JSON field `project_id` remains the **business** text id.

## Schema

| Column | Type | Notes |
|--------|------|--------|
| `id` | `uuid` PK | `HasUuids` |
| `project_id` | `uuid` FK → `projects.id` | **UNIQUE**, `cascadeOnDelete` |
| `business_name` | `string(120)` nullable | |
| `primary_whatsapp` | `string(32)` nullable | stored as provided (international) |
| `primary_email` | `string(255)` nullable | format validated in app layer |
| `primary_phone` | `string(32)` nullable | stored as provided |
| `business_address` | `text` nullable | max 4000 chars validated in app |
| `created_at` / `updated_at` | `timestamptz` | |

Migration file: `laravel/database/migrations/2026_12_09_150000_create_project_profiles_table.php`

## Models

- `App\Models\ProjectProfile` — `belongsTo(Project::class)`
- `App\Models\Project::profile()` — `hasOne(ProjectProfile::class)`

## Validation

`App\Support\ProjectProfile\ProjectProfileRules` — `normalize()` + `validate()` (email regex aligned with `ContactRules`, length caps, no MY-only phone rules).

## Renderer JSON mapping

`App\Support\ProjectProfile\ProjectProfileData::toRendererProfileJson(Project $project, ?ProjectProfile $profile = null)`

| Renderer field | Source |
|----------------|--------|
| `project_id` | `$project->project_id` (text) |
| `display_name` | `$project->display_name` |
| `business_name` | `$profile->business_name` or `null` |
| `business_category` | `null` (not on profile table) |
| `primary_whatsapp` | `$profile->primary_whatsapp` or `null` |
| `primary_email` | `$profile->primary_email` or `null` |
| `primary_phone` | `$profile->primary_phone` or `null` |

Missing values remain `null`; the Node resolver keeps the existing Malay fallback text.

## Migration status

| Environment | Status |
|-------------|--------|
| Migration file | **Created** in repo |
| PHPUnit (`sqlite :memory:`) | **Executed** via `RefreshDatabase` during tests |
| Staging / production | **Not run** (not authorized) |

## Tests

```bash
cd laravel && ./vendor/bin/phpunit tests/Unit/ProjectProfileRulesTest.php tests/Feature/ProjectProfileTest.php
# 2026-12-10 (MYT run): 10 tests, 27 assertions — all pass

./vendor/bin/phpunit tests/Feature/DesignGenerationTest.php tests/Feature/ProjectTemplateTest.php tests/Unit/SiteSpecStructuralValidatorTest.php
# 26 tests, 183 assertions — all pass

cd ../packages/sitespec-renderer && npm test
# 15/15 pass
```

Renderer Malay fallback when `primary_whatsapp` is missing is covered by `packages/sitespec-renderer/tests/contact-resolver.test.ts`; Laravel asserts null fields in mapped JSON.

## Limitations

- No HTTP API to create/update profiles yet (data layer only).
- `business_category` not stored on profile (renderer field remains `null`).
- No automatic profile row on project create.
- Staging migration requires separate owner-approved deploy step.