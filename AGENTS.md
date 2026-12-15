# vividworks-site — agent instructions

Canonical Git remote: **Origin** `khairul-haizam/vividworks-site`. GitHub mirror: `haizamk/vividworks-site` (sync via `.github/scripts/push-to-github.sh` when `GITHUB_TOKEN` is set).

## Local development (marketing site)

```bash
npm ci
npm run dev    # http://127.0.0.1:4321 — Vite proxies /api to 8787
npm test
npm run lint && npm run typecheck && npm run build
```

Leave `DATABASE_URL` unset locally unless you intend to use Postgres; default is file storage for inquiries.

## Laravel API (`laravel/`)

Follow `laravel/AGENTS.md`. PHPUnit only (`./vendor/bin/phpunit`); do not migrate against preview or production databases from an agent.

```bash
cd laravel && composer install && ./vendor/bin/phpunit
```

## Cursor Cloud Agent environment

Environment: `khairul-haizam/vividworks-site` (dashboard Secrets).

| Purpose | Variables (names only — never commit values) |
|---------|-----------------------------------------------|
| Coolify / preview VPS | `VIVIDPREVIEW_SSH_USER` (env var), `VIVIDPREVIEW_SSH_KEY` |
| vm100 production app | `CURSOR_VM100_SSH_*` |
| Central PG hub | `CURSOR_CENTRAL_PG_SSH_*` |
| Staging Postgres (automation) | `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` (canonical) |
| OVH Restic backup | `OVH_S3_*`, `RESTIC_PASSWORD` |
| GitHub mirror push | `GITHUB_TOKEN` |
| Curated MCP (`curated.design`) | `CURATED_API_KEY` (`crd_…` from https://curated.design/dashboard/; interpolated in `.cursor/mcp.json`) |

SSH to Coolify: `.github/scripts/ssh-preview-vps.sh` — **not** `coolify@` (see `docs/operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md`).

Legacy `SUPABASE_*` secrets may still appear in the Cursor UI; owner disengaged Supabase ops (7 Dec 2026). Safe to **unbind** when convenient; canonical DB secret: `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`.

## Central PostgreSQL (post-4M)

**4M minimum complete** (owner 7 Dec 2026). Production and staging APIs use **hub Postgres only** — see `docs/infrastructure/CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md`.

**Do**

- Use Central PG / `VIVIDWORKS_*` credentials and hub backup (Restic) for database work.
- Production I1 (**A6**) **closed** 7 Dec 2026 — `docs/foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md`. For **I2+** prod migrations, follow a new checklist and explicit owner gate (not G4 retroactively).

**Do not**

- Call **Supabase MCP** or treat Supabase projects as live DB for this repo (cloud projects may remain; not our ops path).
- Remove production rollback `.env.supabase-backup-*` on vm100/Coolify without a separate owner decision.
- Run `vm100-rollback-centralpg-to-supabase.sh` except in a documented incident with owner decision.
- Change production/staging Laravel `.env` database URLs on live hosts unless explicitly requested for a controlled maintenance task.

Marketing preview deploys (`preview-deploy.yml`) and docs-only changes are fine when they do not alter live DB connectivity.

## CI

- `.github/workflows/marketing-verify.yml` — lint/typecheck/tests on push
- `preview-deploy.yml` / `production-deploy.yml` — deploy host `51.79.159.241` as `VIVIDPREVIEW_SSH_USER`

## Production API (vm100, GOSME)

- **Canonical deploy:** `./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh <commit>` — not `git archive` on `/var/www/vividworks-api` for live `/api/*`.
- Pre-migrate / pre-publish: `./docs/infrastructure/scripts/hub-production-db-dump-gate.sh <reason>`.
- Checklist: `docs/operations/GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md`.

## Cursor Cloud specific instructions

- Prefer **read-only** infrastructure scripts under `docs/infrastructure/scripts/` unless the user requests a change or deploy.
- After code changes to the marketing app, run `npm test` at minimum; use GUI smoke on `127.0.0.1:4321` for non-trivial UI edits.
- Do not force-push `main`. Use branch prefix `cursor/<name>-47c7` for agent branches on this environment.
- Curated MCP: set dashboard secret `CURATED_API_KEY`, then start a **new** Cloud Agent so `.cursor/mcp.json` can send `Authorization: Bearer ${env:CURATED_API_KEY}`. Do not commit the key. A running agent does not pick up a newly added secret.
