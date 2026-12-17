<!-- pragma: allowlist secret -->
# GOSME Platform Staff SPA

Vite + React + TypeScript client for the GOSME control center (ACC). Calls Laravel **platform staff** APIs under `/api/platform/*` (see `laravel/config/platform.php` for the route prefix).

## Local development

1. Run Laravel with the platform staff API flag enabled in **local** `.env` (see `laravel/.env.example`; never shared/staging/production DB).
2. Copy env: `cp .env.example .env` and set `VITE_PLATFORM_STAFF_API_URL` to match the Laravel route prefix.
3. `npm ci`
4. `npm run dev` → http://127.0.0.1:4322

Dev server proxies `/api` to `http://127.0.0.1:8787` by default. Override:

```bash
export STAFF_API_PROXY_TARGET=http://127.0.0.1:8791
npm run dev
```

## Commands

| Command | Purpose |
|---------|---------|
| `npm ci` | Install from lockfile |
| `npm run dev` | Dev server (4322) |
| `npm run build` | Production build (`dist/`) |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest |

## Session

- **Key:** `gosme.platform.staff.session` — JSON `{ "token": "..." }` in `sessionStorage`.

## Package name

`gosme-platform-staff` — discovered by the marketing workspace `npm run test:platform-staff-spa`.