# I3 staging implementation — design-generations auth gate

**Date:** 8 December 2026 (MYT)  
**Branch:** `cursor/i3-staging-implementation-ca66`  
**Depends on:** I3 spike docs (`I3-*.md`), merged Dockerfile consolidation (`main` @ `c1679af`)

---

## Behaviour change

| Route | Before (F1 / pre-I3) | After (I3) |
|-------|----------------------|------------|
| `POST /api/ai/design-generations` | Public (no Sanctum) | `auth:sanctum` + `verified` + throttle |

**Ownership:** When `project_id` is a non-empty string in the JSON body, `ProjectAuthorizer` resolves the caller’s personal tenant (post-onboarding) and requires a matching `projects.project_id` row → **403** `project_forbidden` if missing or cross-tenant.

**Unchanged:** `POST /api/ai/design-callback` remains token-authenticated (no user session).

---

## Code touchpoints

- `laravel/routes/api.php` — route moved inside Sanctum group  
- `laravel/app/Support/Identity/ProjectAuthorizer.php` — new  
- `laravel/app/Http/Controllers/Api/DesignGenerationController.php` — authorize after JSON parse  
- Tests: `I3DesignGenerationAuthTest`, `AuthenticatesProjectOwner` trait; F1 / design-generation feature tests updated for auth

---

## Verification (local)

```bash
cd laravel && ./vendor/bin/phpunit
```

**Result (this session):** 112 passed, 1 skipped (113 total).

---

## Staging HTTP acceptance (post-merge + deploy)

Use checklist `I3-STAGING-ACCEPTANCE-CHECKLIST.md` (B1–B6). Do **not** run against production.

---

## Out of scope

- n8n invoke contract / callback secret shape  
- Production deploy or I2 migrate (G5)  
- Mandatory `project_id` on every invoke (still optional string; empty skips ownership check until a later gate)