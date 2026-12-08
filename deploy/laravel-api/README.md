# Laravel API container image

Canonical multi-stage image for **staging/production Laravel API** (nginx + PHP 8.4 FPM + embedded Vite `dist` in `laravel/public`).

| File | Role |
|------|------|
| `Dockerfile.laravel` (repo top-level) | Build definition (ported from stitch) |
| `docker/` | nginx, PHP-FPM, entrypoint |

## Local / CI validation (no deploy)

```bash
docker build -f Dockerfile.laravel -t vividworks-laravel:validate .
```

**Marketing** preview/production uses top-level `Dockerfile` (Node only) — unchanged.

## Future Coolify repoint (not automatic)

1. Set repository to `haizamk/vividworks-site` branch `main`.  
2. Set Dockerfile path to `Dockerfile.laravel` (build context: repository top-level).  
3. Redeploy staging; smoke `/api/health` and I2 routes.

See `docs/foundation-identity/I2-DOCKERFILE-CONSOLIDATION-REPORT.md`.