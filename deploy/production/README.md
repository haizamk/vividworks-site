# Marketing production deploy (Dedicated Docker)

- Container: `vividworks-prod-site`
- Default Traefik host: `marketing-prod-candidate.51-79-159-241.sslip.io` (no public `vividworks.my` until owner go-live)
- **Apex deploy** (`vividworks.my` + go-live): Traefik rule **`Host(vividworks.my) || Host(candidate sslip.io)`** — same image on both URLs ([MKT-06](../docs/marketing/MKT-06-MARKETING-PARALLEL-ROUTING-2026-11-30.md))
- **Candidate-only deploy** (workflow `routing_host` = candidate): still one `Host()` — for testing a **different tag** without apex; apex stays on previous deploy until you redeploy apex
- Volume: `vividworks-prod-inquiries-data` → `/app/data`
- Releases: `/home/ubuntu/vividworks-prod/releases/`
- Script: `/home/ubuntu/bin/vividworks-prod-deploy`

Go-live requires `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner` and explicit `VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my` (plus separate www redirect work — not enabled in MKT-03).

Tagged deploy: `.github/workflows/production-deploy.yml` on `marketing-prod/vYYYY.MM.DD.N`.

**Tag `push` vs apex:** A push of `marketing-prod/v*` runs the workflow with **candidate-only** Traefik host (no `vividworks.my`). For apex go-live, use **workflow_dispatch** with `routing_host=vividworks.my` and `go_live_approval=approved-by-owner`. If both fire for the same tag, the tag-push run can briefly replace apex labels — redeploy apex via dispatch if `vividworks.my` shows Coolify **503**.

**Build-time (Vite):** set `VITE_SITE_URL`, `VITE_LARAVEL_API_URL`, `VITE_CONTACT_EMAIL`, `VITE_SAAS_*` via GHA env/secrets or VPS file `~/vividworks-prod/production-build.env` (see `production-build.env.example`).

**Preview:** `~/vividpreview/preview-build.env` (see `deploy/preview/preview-build.env.example`); redeploy via `.github/workflows/preview-deploy.yml` or `~/bin/vividpreview-deploy`.

Go-live checklist (tahap A–F): `docs/marketing/MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md`.

CI (tanpa VPS): `.github/workflows/marketing-verify.yml` — `npm test`, `typecheck`, `test-mkt03r.sh`.