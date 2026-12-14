# Marketing CTA bridge — vividworks.my → gosme.my

**Date (UTC):** 2026-12-14  
**OD-2:** Corporate marketing on **vividworks.my**; GOSME SaaS on **gosme.my**

## Build-time

Set on VPS `~/vividworks-prod/production-build.env`:

```bash
VITE_SAAS_APP_BASE_URL=https://gosme.my
VITE_LARAVEL_API_URL=https://api.vividworks.my
```

See `deploy/production/production-build.env.example`. When `saasBridge.live` is true, CTAs use `https://gosme.my/register` (not `/akan-datang`).

## Deploy

```bash
./docs/infrastructure/scripts/vividworks-marketing-prod-deploy-remote.sh <COMMIT>
```

Requires `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner` and `VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my` (script sets both).

## Verify

```bash
./docs/infrastructure/scripts/vividworks-marketing-cta-verify.sh
```