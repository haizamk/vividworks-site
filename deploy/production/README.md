# Marketing production deploy (Dedicated Docker)

- Container: `vividworks-prod-site`
- Default Traefik host: `marketing-prod-candidate.51-79-159-241.sslip.io` (no public `vividworks.my` until owner go-live)
- Volume: `vividworks-prod-inquiries-data` → `/app/data`
- Releases: `/home/ubuntu/vividworks-prod/releases/`
- Script: `/home/ubuntu/bin/vividworks-prod-deploy`

Go-live requires `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner` and explicit `VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my` (plus separate www redirect work — not enabled in MKT-03).

Tagged deploy: `.github/workflows/production-deploy.yml` on `marketing-prod/vYYYY.MM.DD.N`.

**Build-time (Vite):** set `VITE_SITE_URL`, `VITE_CONTACT_EMAIL`, `VITE_SAAS_*` via GHA env/secrets or VPS file `~/vividworks-prod/production-build.env` (see `production-build.env.example`).

Go-live checklist (tahap A–F): `docs/marketing/MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md`.

CI (tanpa VPS): `.github/workflows/marketing-verify.yml` — `npm test`, `typecheck`, `test-mkt03r.sh`.