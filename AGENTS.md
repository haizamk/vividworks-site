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

SSH to Coolify: `.github/scripts/ssh-preview-vps.sh` — **not** `coolify@` (see `docs/operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md`).

Duplicate secret `SUPABASE_STAGING_POSTGRES_PASSWORD` may still be bound in the UI; **do not unbind** without explicit owner approval.

## Central PostgreSQL 4M parallel window (do not disrupt)

While the **4M** production parallel window is open (see `docs/infrastructure/CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md`):

**Do**

- Run daily checks per `docs/infrastructure/4M-DAILY-AGENT-RUNBOOK.md` on calendar days **6** and **7** (MYT), using `docs/infrastructure/scripts/run-centralpg-4m-check.sh`.
- Timer subscription `vividworks-centralpg-4m-daily-7d` (~09:00 MYT) may wake the agent for this.

**Do not**

- Decommission or delete **Supabase** projects, or remove production rollback `.env` backups on vm100.
- Run `vm100-rollback-centralpg-to-supabase.sh` or staging rollback except in a documented incident with owner decision.
- Backfill 4M monitoring log days before their calendar dates.
- Change production/staging Laravel `.env` database URLs on live hosts unless explicitly requested for a controlled maintenance task.

Marketing preview deploys (`preview-deploy.yml`) and docs-only changes are fine when they do not alter live DB connectivity.

## CI

- `.github/workflows/marketing-verify.yml` — lint/typecheck/tests on push
- `preview-deploy.yml` / `production-deploy.yml` — deploy host `51.79.159.241` as `VIVIDPREVIEW_SSH_USER`

## Cursor Cloud specific instructions

- Prefer **read-only** infrastructure scripts under `docs/infrastructure/scripts/` unless the user requests a change or deploy.
- After code changes to the marketing app, run `npm test` at minimum; use GUI smoke on `127.0.0.1:4321` for non-trivial UI edits.
- Do not force-push `main`. Use branch prefix `cursor/<name>-47c7` for agent branches on this environment.