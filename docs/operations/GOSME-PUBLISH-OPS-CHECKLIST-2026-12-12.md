# GOSME publish — ops checklist (production)

Short gates before **schema change**, **bulk publish**, or **Phase C image deploy** on vm100.

**Owner decisions (12 Dec 2026):** [`GOSME-OWNER-DECISIONS-2026-12-12.md`](../governance/GOSME-OWNER-DECISIONS-2026-12-12.md).

## Before production `migrate` or publish stack change

1. Hub dump: `./docs/infrastructure/scripts/hub-production-db-dump-gate.sh gosme-publish` (or task-specific reason tag).
2. Note dump path + `sha256` from script output in your ops log.

## Production API deploy (canonical)

```bash
./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$(git rev-parse HEAD)"
curl -fsS https://api.vividworks.my/api/health
./docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh   # optional E2E
```

Do **not** use `git archive` overlay on `/var/www/vividworks-api` for live `/api/*` (Docker cutover complete).

## Health watch (vm100 or external)

```bash
./docs/infrastructure/scripts/prod-api-health-watch.sh
```

Example cron on vm100 (every 5 minutes):

```cron
*/5 * * * * /home/USER/bin/prod-api-health-watch.sh >>/var/log/vividworks-api-health.log 2>&1
```

Wire alerts separately (Uptime Kuma, n8n, etc.) using exit code. **Published:** n8n `GOSME - API Health Monitor` — https://n8n.vividai.my/workflow/hVb9F1OnXtmcyU57 (source: `docs/infrastructure/n8n/gosme-api-health-monitor.workflow.ts`). Optional vm100: `PROD_API_ALERT_WEBHOOK_URL` on `prod-api-health-watch.sh`.

## Image transfer retention (optional)

Preview VPS keeps `/tmp/prod-api-image-<commit>.tar.gz` after `deploy-prod-api-docker-image.sh` until cleaned. For rollback, retain the tarball matching the running `VIVIDWORKS_LARAVEL_IMAGE` tag on vm100.

## References

- `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`
- `docs/operations/GOSME-G-ALERT-RUNBOOK-2026-12-12.md`
- `docs/operations/GOSME-G-RTO-RUNBOOK-2026-12-12.md`
- `docs/operations/GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md`
- `deploy/prod-api-laravel-docker/README.md`