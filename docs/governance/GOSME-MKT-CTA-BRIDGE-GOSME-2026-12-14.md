# Marketing CTA bridge → gosme.my (MKT-STG-BRIDGE / production)

**Date (UTC):** 2026-12-14  
**Owner:** Khairul  
**Status:** **IMPLEMENTED** in repo (`main` post-#90); **production CTAs live after** deploy runbook.

**Ops:** [`GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md`](../operations/GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md)

## Behaviour

| Source | Target |
|--------|--------|
| `vividworks.my` primary CTAs (hero, pricing Starter, navbar log masuk/daftar) | **`https://gosme.my/register`**, **`/login`**, template CTA → **`/wizard`** (query params preserved) |
| Unconfigured build (no `VITE_SAAS_APP_BASE_URL` / explicit URLs) | Falls back to **`/akan-datang`** |

## Build env (marketing / vividworks.my prod)

```bash
VITE_SAAS_APP_BASE_URL=https://gosme.my
VITE_LARAVEL_API_URL=https://api.vividworks.my
```

Optional overrides: `VITE_SAAS_LOGIN_URL`, `VITE_SAAS_REGISTER_URL`, `VITE_SAAS_EDITOR_URL`.

## API CORS (production)

`laravel/config/cors.php` allows origin **`https://gosme.my`** when `APP_ENV=production`.

## gosme.my app deploy (ops)

Serve the **same** marketing/SaaS SPA image on **`https://gosme.my`** with at least:

```bash
VITE_SITE_URL=https://gosme.my
VITE_LARAVEL_API_URL=https://api.vividworks.my
```

(Can leave `VITE_SAAS_APP_BASE_URL` empty on gosme — same-origin `/register`, `/login`.)

## Verification

- `npm test` → `shared/saasBridge.test.mjs`
- `laravel` → `AuthUiStagingCorsTest::test_production_config_includes_gosme_saas_origin`