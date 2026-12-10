# RENDER-INTEGRATION-1 — Laravel renderer integration

| Field | Value |
|-------|--------|
| Run ID | `RENDER-INTEGRATION-1-IMPLEMENTATION-20261209` |
| Branch | `cursor/tmpl-assoc-1-2289` |
| HEAD SHA | See branch `cursor/tmpl-assoc-1-2289` (committed and pushed; PR #59 on Origin) |

## Architecture implemented

| Component | Path |
|-----------|------|
| `ProjectProfileProvider` | `laravel/app/Support/SiteRender/ProjectProfileProvider.php` |
| `RendererInputFactory` | `laravel/app/Support/SiteRender/RendererInputFactory.php` |
| `RendererRunner` | `laravel/app/Support/SiteRender/RendererRunner.php` |
| `RenderResult` | `laravel/app/Support/SiteRender/RenderResult.php` |
| `SiteRenderService` | `laravel/app/Support/SiteRender/SiteRenderService.php` |
| Artisan command | `laravel/app/Console/Commands/SiteSpecRenderCommand.php` |
| Config | `laravel/config/sitespec-renderer.php` |

Flow:

1. `sitespec:render {generation_id}` resolves **exactly one** `Generation` by UUID.
2. `Project` resolved via `projects.project_id = generations.project_id`.
3. SiteSpec validated with `SiteSpecStructuralValidator`, then `SiteSpecSemanticValidator` using stored `generation_contexts` (same context model as design callbacks); missing `sitespec` or context rejected.
4. Profile JSON via `ProjectProfileProvider` → `ProjectProfileData` (optional `project_profiles` row; see RENDER-DATA-1).
5. Temp JSON under `storage/framework/cache/site-render/`; output under private storage.
6. `RendererRunner` invokes Node CLI via Symfony `Process`.

No HTTP endpoint. No callback/W1/n8n hooks.

## Artisan usage

```bash
cd laravel
php artisan sitespec:render <generation-uuid>
```

Success prints output directory and manifest path. Failures return non-zero exit; timeout and partial output paths are reported when applicable.

## Generation selection

- **Mandatory** `generation_id` argument — no “latest generation” logic.
- Multiple generations per project are supported; only the requested row is rendered.

## Output storage

Disk: `config('sitespec-renderer.output_disk')` (default `local` → `storage/app/private`).

Relative path:

```text
renders/{business_project_id}/{generation_id}/
  manifest.json
  pages/index.html
  pages/{slug}.html
  assets/site.css
```

Not web-public. Generation-specific paths avoid overwriting other generations.

On renderer failure, partial files may remain under the generation output directory; temp input files are always cleaned in `finally`.

## Configuration (`laravel/config/sitespec-renderer.php`)

| Key | Env | Default |
|-----|-----|---------|
| `node_binary` | `SITE_SPEC_RENDERER_NODE` | `node` |
| `cli_path` | `SITE_SPEC_RENDERER_CLI` | `/opt/sitespec-renderer/dist/cli.js` if present, else repo `packages/sitespec-renderer/dist/cli.js` |
| `timeout_seconds` | `SITE_SPEC_RENDERER_TIMEOUT` | `120` |
| `output_disk` | `SITE_SPEC_RENDERER_OUTPUT_DISK` | `local` |
| `output_prefix` | `SITE_SPEC_RENDERER_OUTPUT_PREFIX` (see `laravel/config/sitespec-renderer.php`) | `renders` |

## Docker runtime (`Dockerfile.laravel`)

- New build stage `sitespec_renderer` — `npm ci` + `npm run build` in `packages/sitespec-renderer`.
- Runtime image copies Node 22 from `node:22-bookworm-slim` to `/usr/local/bin/node`.
- Renderer installed at `/opt/sitespec-renderer/dist/cli.js`.
- `ENV SITE_SPEC_RENDERER_NODE` and `SITE_SPEC_RENDERER_CLI` set for Laravel defaults.

**Docker verification**

| Environment | Status | Notes |
|-------------|--------|-------|
| Cloud Agent VM (Dec 2026) | **NOT VERIFIED** | No Docker CLI on agent runner |
| VM101 `vw-render-build-01` (Dec 2026) | **VERIFIED** | `docker build -f Dockerfile.laravel`; Node 22, CLI, `php-fpm --test`, `nginx -t` (see `RENDER-INTEGRATION-VERIFY-VM101-1` / stack install artifacts) |
| GitHub Actions | **VERIFIED** | `.github/workflows/renderer-verify.yml` job `docker-laravel-image` — passes on branch head (e.g. run `48487451906` on `f21556d`; updated on follow-up commits) |

Local / build-VM commands:

```bash
docker build -f Dockerfile.laravel -t vividworks-laravel:validate .
docker run --rm --entrypoint node vividworks-laravel:validate --version
docker run --rm --entrypoint node vividworks-laravel:validate --check /opt/sitespec-renderer/dist/cli.js
docker run --rm --entrypoint php-fpm vividworks-laravel:validate --test
docker run --rm --entrypoint nginx vividworks-laravel:validate -t
```

CI builds the image but does **not** push to a registry or deploy.

## Tests

PHPUnit uses **SQLite `:memory:`** (`laravel/phpunit.xml`) — no staging or production database.

```bash
cd packages/sitespec-renderer && npm test
# 15/15 pass (renderer package)

cd packages/sitespec-renderer && npm run build
export SITE_SPEC_RENDERER_CLI="$(pwd)/dist/cli.js"

cd laravel && ./vendor/bin/phpunit \
  tests/Feature/SiteRenderIntegrationTest.php \
  tests/Feature/ProjectTemplateTest.php \
  tests/Unit/ProjectProfileProviderTest.php \
  tests/Unit/ProjectProfileRulesTest.php \
  tests/Feature/ProjectProfileTest.php
# SiteRender, ProjectProfile, and TMPL-ASSOC template suites — pass locally and in CI
```

Site render tests require built renderer CLI (`npm run build` in `packages/sitespec-renderer`).

**CI** (`.github/workflows/renderer-verify.yml`): job `laravel-integration` runs the same PHPUnit files with `SITE_SPEC_RENDERER_CLI` pointing at the built CLI. Job `renderer-package` runs `npm test`. Job `docker-laravel-image` builds `Dockerfile.laravel` and verifies runtime Node/CLI/FPM/Nginx.

## Files created / modified

**Created (RENDER-INTEGRATION-1 + RENDER-DATA-1; see sibling docs)**

- `laravel/config/sitespec-renderer.php`
- `laravel/app/Support/SiteRender/*` (7 classes)
- `laravel/app/Console/Commands/SiteSpecRenderCommand.php`
- `laravel/tests/Feature/SiteRenderIntegrationTest.php`
- `laravel/tests/Unit/ProjectProfileProviderTest.php`
- `laravel/tests/Concerns/LoadsGoldenSiteSpec.php`
- `laravel/app/Models/ProjectProfile.php`
- `laravel/app/Support/ProjectProfile/*`
- `laravel/database/migrations/2026_12_09_150000_create_project_profiles_table.php`
- `laravel/tests/Feature/ProjectProfileTest.php`
- `laravel/tests/Unit/ProjectProfileRulesTest.php`
- `.github/workflows/renderer-verify.yml` (extended in RENDER-CI-DOCS-1)
- This document

**Modified**

- `Dockerfile.laravel`
- `laravel/app/Models/Project.php` (`profile()` HasOne)

**Unchanged**

- Renderer golden fixtures / schema (paths shared with Laravel validators)
- W1, n8n, AI pipelines

## RENDER-DATA-1 migration (clarification)

Migration file (repository only until owner-approved deploy):

`laravel/database/migrations/2026_12_09_150000_create_project_profiles_table.php`

- Creates `project_profiles` with FK to `projects.id` (1:1, cascade delete).
- **`ProjectProfile` model** and **`Project::profile()`** relationship load contact fields for `ProjectProfileProvider`.
- **Tested** with SQLite in-memory via `ProjectProfileTest` and `SiteRenderIntegrationTest` (RefreshDatabase).
- **Not executed** on staging or production hub Postgres as of this document — separate owner gate required per AGENTS.md / I1 checklist.

## Repository integration status

Renderer, profile, integration, Dockerfile, and CI workflow changes are **committed and pushed** on branch `cursor/tmpl-assoc-1-2289` (Pull Request [#59](https://cursor.com/codebase/khairul-haizam/vividworks-site/pull/59) on Origin). **Staging hub Postgres migrations and API image deploy are not performed** by merge alone — separate owner approval required.

## Known limitations

- Media map MVP: always `{}`.
- No HTTP preview API or publishing to public URLs.
- `business_category` remains `null` in profile JSON.
- Staging/production: migration + image deploy require separate owner approval.

## Requires separate approval

- Staging/production `project_profiles` migration
- Deploy updated `Dockerfile.laravel` to API hosts
- Preview hosting / Traefik static routes