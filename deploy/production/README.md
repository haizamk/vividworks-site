# Marketing production deploy (Dedicated Docker)

- Container: `vividworks-prod-site`
- Default Traefik host: `marketing-prod-candidate.51-79-159-241.sslip.io` (no public `vividworks.my` until owner go-live)
- **Apex deploy** (`vividworks.my` + go-live): Traefik rule **`Host(vividworks.my) || Host(candidate sslip.io)`** — same image on both URLs ([MKT-06](../docs/marketing/MKT-06-MARKETING-PARALLEL-ROUTING-2026-11-30.md))
- **Candidate-only deploy** (workflow `routing_host` = candidate): still one `Host()` — for testing a **different tag** without apex; apex stays on previous deploy until you redeploy apex
- Volume: `vividworks-prod-inquiries-data` → `/app/data`
- Releases: `/home/ubuntu/vividworks-prod/releases/`
- Script: `/home/ubuntu/bin/vividworks-prod-deploy`

Go-live requires `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner` and explicit `VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my` (plus separate www redirect work — not enabled in MKT-03).

Tagged releases: git tag `marketing-prod/vYYYY.MM.DD.N`, push tag to Origin/GitHub mirror, then **workflow_dispatch** only (`.github/workflows/production-deploy.yml`).

1. `ref` = tag name  
2. **Apex:** `routing_host=vividworks.my`, `go_live_approval=approved-by-owner`  
3. **Candidate test only:** omit go-live; default `routing_host` = candidate sslip.io  

**Do not** re-enable `on.push.tags` — it deployed candidate-only and could drop apex routing (Coolify **503** on `vividworks.my`).

**VPS build env (required for I1 reset/forgot UI):** `~/vividworks-prod/production-build.env` must include `VITE_LARAVEL_API_URL=https://api.vividworks.my` (see `production-build.env.example`). GHA also passes the same var at deploy time.

**Build-time (Vite):** set `VITE_SITE_URL`, `VITE_LARAVEL_API_URL`, `VITE_CONTACT_EMAIL`, `VITE_SAAS_*` via GHA env/secrets or VPS file `~/vividworks-prod/production-build.env` (see `production-build.env.example`).

**Preview:** `~/vividpreview/preview-build.env` (see `deploy/preview/preview-build.env.example`); redeploy via `.github/workflows/preview-deploy.yml` or `~/bin/vividpreview-deploy`.

Go-live checklist (tahap A–F): `docs/marketing/MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md`.

CI (tanpa VPS): `.github/workflows/marketing-verify.yml` — `npm test`, `typecheck`, `test-mkt03r.sh`.