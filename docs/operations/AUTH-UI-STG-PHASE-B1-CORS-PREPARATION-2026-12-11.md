# AUTH-UI-STG Phase B1 — Laravel CORS staging preparation

**Date:** 11 December 2026 (Asia/Kuala_Lumpur)
**Task:** Code preparation + automated tests only (no deploy, no commit/push)
**Canonical repository:** Origin `khairul-haizam/vividworks-site`
**Expected base SHA:** `2618bb2a7adc594d16bb173dcc4c6cab9d692a64`
**Working branch:** `cursor/auth-ui-stg-phase-b1-cors`

---

## 1. Base repository and SHA verification

| Check | Result | Status |
|-------|--------|--------|
| Repository | `khairul-haizam/vividworks-site` | **PASS** |
| Base branch | `main` before branch creation | **PASS** |
| `git rev-parse HEAD` (at branch point) | `2618bb2a7adc594d16bb173dcc4c6cab9d692a64` | **PASS** |
| Base SHA matches expected | Yes — work proceeded | **PASS** |
| `main` modified | No — changes only on feature branch | **PASS** |

---

## 2. Branch name

`cursor/auth-ui-stg-phase-b1-cors`

---

## 3. Files changed

| File | Change |
|------|--------|
| `laravel/config/cors.php` | Extended paths, methods, headers, staging origins |
| `laravel/tests/Feature/Auth/AuthUiStagingCorsTest.php` | **New** — CORS policy and preflight tests |

**Not modified:** Frontend auth flow, Sanctum, routes, live `.env`, DNS, Coolify, production config.

Pre-existing untracked ops docs under `docs/operations/` were left untouched.

---

## 4. Before-and-after CORS policy

### Before (`main` @ `2618bb2`)

| Setting | Value |
|---------|--------|
| `paths` | `api/forgot-password`, `api/reset-password` |
| `allowed_methods` | `POST`, `OPTIONS` |
| `allowed_origins` | `FRONTEND_URL`; if `APP_ENV=staging` → `https://preview.vividworks.my` |
| `allowed_headers` | `Content-Type`, `Accept` |
| `supports_credentials` | `false` |

### After (this branch)

| Setting | Value |
|---------|--------|
| `paths` | `api/register`, `api/login`, `api/logout`, `api/email/verification-notification`, `api/onboarding`, `api/email/verify/*`, `api/forgot-password`, `api/reset-password` |
| `allowed_methods` | `GET`, `POST`, `OPTIONS` |
| `allowed_origins` | `FRONTEND_URL`; if `APP_ENV=staging` → `https://preview.vividworks.my` **and** `https://app-staging.vividworks.my` |
| `allowed_headers` | `Content-Type`, `Accept`, `Authorization` |
| `supports_credentials` | `false` (unchanged) |

**Architecture:** Bearer PAT only — no cookie / `credentials: include` / stateful Sanctum SPA changes.

---

## 5. Actual Phase A API routes covered

Derived from `laravel/routes/api.php` and `src/lib/identityApi.ts`:

| Phase A usage | Route | CORS path entry |
|---------------|-------|-----------------|
| `postRegister` | `POST /api/register` | `api/register` |
| `postLogin` | `POST /api/login` | `api/login` |
| `postLogout` | `POST /api/logout` | `api/logout` |
| `postResendVerification` | `POST /api/email/verification-notification` | `api/email/verification-notification` |
| `postOnboarding` | `POST /api/onboarding` | `api/onboarding` |
| Email link (signed GET, not SPA fetch today) | `GET /api/email/verify/{id}/{hash}` | `api/email/verify/*` |
| Marketing / optional SaaS forgot-password | `POST /api/forgot-password` | `api/forgot-password` (preserved) |
| Marketing / optional SaaS reset-password | `POST /api/reset-password` | `api/reset-password` (preserved) |

**Not added to CORS:** Project/AI routes (`/api/projects`, `/api/ai/*`) — not called by Phase A identity UI.

---

## 6. Automated test results

Command:

```bash
cd laravel && ./vendor/bin/phpunit tests/Feature/Auth/AuthUiStagingCorsTest.php
```

| Result | Status |
|--------|--------|
| 10 tests, 46 assertions, 0 failures | **PASS** |

Coverage:

1. Staging origins include `app-staging` and `preview` (+ `FRONTEND_URL`) — config load with `APP_ENV=staging`
2. Non-staging env omits fixed staging SPA hosts — **production safety**
3. Headers include `Authorization`, credentials disabled
4. Phase A paths present in config
5. OPTIONS preflight on `login`, `register`, `onboarding`, `verification-notification`, `email/verify/...`, `forgot-password` with appropriate `Origin` and request headers

**Limitation (documented):** PHPUnit runs with `APP_ENV=testing` by default; HTTP preflight tests apply CORS config loaded via helper that re-reads `config/cors.php` under simulated `APP_ENV=staging`. Live api-staging behavior after deploy still requires owner-approved Coolify env + deploy (**NOT VERIFIED** in this task).

---

## 7. Environment configuration plan (documentation only)

Values are **proposed for staging Laravel on Coolify** — not applied in this task.

### Laravel (runtime — Coolify / staging API container)

| Variable | Proposed staging value | Purpose |
|----------|------------------------|---------|
| `APP_ENV` | `staging` | Enables fixed CORS origins `preview.vividworks.my` and `app-staging.vividworks.my` in `config/cors.php` |
| `FRONTEND_URL` | Owner choice: `https://preview.vividworks.my` and/or `https://app-staging.vividworks.my` | Included in `allowed_origins`; used for password **reset** links in `AppServiceProvider` (`ResetPassword::createUrlUsing`) |
| `APP_URL` | `https://api-staging.vividworks.my` | Signed verification URLs in emails (API route `verification.verify`) — existing Laravel behavior |

**CORS interaction:** `APP_ENV=staging` is required for browser origins that are not solely `FRONTEND_URL`. If `FRONTEND_URL` is set to `https://app-staging.vividworks.my` alone, that origin is still allowed; `preview` remains available when `APP_ENV=staging` for marketing preview deploy.

**Do not change production** `APP_ENV` / `FRONTEND_URL` as part of this preparation.

### Frontend (build-time — SaaS SPA deploy, separate infra task)

| Variable | Proposed value |
|----------|----------------|
| `VITE_LARAVEL_API_URL` | `https://api-staging.vividworks.my` |
| `VITE_SITE_URL` | `https://app-staging.vividworks.my` |

These are **not** Laravel variables; they do not affect `config/cors.php` directly.

---

## 8. Remaining limitations

| Item | Status |
|------|--------|
| Live api-staging CORS headers until config deployed | **NOT VERIFIED** |
| `app-staging.vividworks.my` DNS / SPA deploy | **BLOCKED** (unchanged; see Phase B audit) |
| Phase A browser E2E on staging | **NOT VERIFIED** — blocked on infra + config deploy |
| Inquiry/contact routes CORS | Unchanged — still no CORS (by design) |

No frontend incompatibility discovered; **no frontend changes** made.

---

## 9. Exact diff summary

```
 laravel/config/cors.php                            | 18 ++++++++++++----
 laravel/tests/Feature/Auth/AuthUiStagingCorsTest.php | (new file, ~230 lines)
```

**`laravel/config/cors.php` (conceptual):**

- Add six Phase A path patterns (+ keep forgot/reset).
- Add `GET` to `allowed_methods`.
- Add `https://app-staging.vividworks.my` when `APP_ENV=staging`.
- Add `Authorization` to `allowed_headers`.

Full diff on branch:

```bash
git diff main...cursor/auth-ui-stg-phase-b1-cors -- laravel/
```

---

## 10. Confirmation — no deployment or infrastructure changes

| Action | Performed? |
|--------|------------|
| DNS / Cloudflare | **No** |
| Coolify / VPS | **No** |
| Laravel deploy / restart | **No** |
| Live `.env` | **No** |
| `git commit` / `git push` / `git merge` | **No** |
| Production CORS | **No** |
| Sanctum / cookie auth | **No** |
| Migrations / users / email | **No** |

---

**Prepared for owner review.** Merge, deploy, and mirror sync require separate authorization.