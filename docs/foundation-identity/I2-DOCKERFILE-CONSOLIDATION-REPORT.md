# I2 — Dockerfile consolidation report

**Date:** 8 December 2026 (MYT)  
**Reference:** `haizamk/stitch-vividworks` @ `vividworks/development-stitch`  
**Canonical branch:** `cursor/i2-dockerfile-consolidation-ca66` (from `main` @ `02d002d`)  
**Scope:** Port Laravel API container build only — **no** deploy, Coolify, migrate, or application logic.

---

## 1. Files added or updated

| Path | Action | Notes |
|------|--------|--------|
| `Dockerfile.laravel` | **Added** | Same stages as stitch `Dockerfile`; header comments for Coolify |
| `docker/entrypoint.sh` | **Added** | tini + php-fpm + nginx supervisor |
| `docker/nginx/nginx.conf` | **Added** | Match stitch |
| `docker/nginx/default.conf` | **Added** | API `/api/` → front controller; SPA fallback |
| `docker/php/www.conf` | **Added** | Socket listen, `clear_env=no`, fpm-ping |
| `docker/php/vividworks.ini` | **Added** | OPcache, 32K POST (callback size policy) |
| `.dockerignore` | **Updated** | Laravel vendor/cache exclusions (stitch parity) |
| `deploy/laravel-api/README.md` | **Added** | Build + future Coolify notes |

**Unchanged:** top-level `Dockerfile` (marketing Node), `laravel/**` application code, migrations, routes.

---

## 2. Stitch vs canonical comparison

| Area | Stitch (`development-stitch`) | `vividworks-site` (this PR) |
|------|------------------------------|------------------------------|
| API Dockerfile name | `Dockerfile` | `Dockerfile.laravel` (avoids clash with marketing `Dockerfile`) |
| `docker/*` tree | Present | Ported (see §3) |
| `package.json` | — | **Identical** to stitch (frontend build stage) |
| `laravel/composer.json` | — | **Identical** to stitch |
| Marketing `Dockerfile` | Absent / different repo layout | **Retained** — Node :8080 for preview/prod marketing |
| Coolify staging today | `git_repository` = stitch | **Not changed** (await owner after PR merge) |

---

## 3. Meaningful configuration differences

| File | Difference | Risk |
|------|------------|------|
| `docker/nginx/default.conf` | Git placeholders `[REDACTED]` expanded at **image build** (stitch parity); IPv6 `listen [::]:80` retained | Low |
| `docker/php/www.conf` | FPM pool placeholders expanded at image build via `Dockerfile.laravel` `RUN` | Low |
| `Dockerfile.laravel` | Leading comment block only vs stitch | None |
| Live staging container nginx | May omit `listen [::]:80` vs ported file | Low — IPv6 optional on VPS |

No intentional change to PHP extensions, healthcheck CMD, entrypoint behavior, or `/api/` routing rules.

---

## 4. Build validation

| Step | Result |
|------|--------|
| `docker build -f Dockerfile.laravel` (preview VPS @ `187e160`) | **PASS** — `php-fpm --test` + `nginx -t` in build; log: `/opt/cursor/artifacts/docker-laravel-build-pass.log` |
| Ephemeral container smoke | `/api/health` **503** without DB env (expected); `fpm-ping` via published port **403** (nginx allows loopback only — build-stage `nginx -t` + `php-fpm --test` are the gate) |
| Application PHPUnit | **No `laravel/` code diff** — run on merge gate if required |
| Coolify deploy | **Not run** (out of scope) |

---

## 5. Unresolved / follow-up

| Item | Owner action |
|------|----------------|
| Coolify `git_repository` → `vividworks-site` | After PR merge + separate approval |
| Coolify `dockerfile` path → `Dockerfile.laravel` | Update UI; confirm build context repo top-level |
| Remove stitch sync relay | After successful staging redeploy from canonical |
| Stitch GitHub `docker/*` corruption (`[REDACTED]` literals) | Optional hygiene PR on stitch repo |

---

## 6. Confirmation

- **Application code:** not modified.  
- **Database schema / migrations:** not modified.  
- **I1 / I2 / F1 / I3 / n8n:** not modified.