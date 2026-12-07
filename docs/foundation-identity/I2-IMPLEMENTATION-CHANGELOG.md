# I2 — implementation changelog (repository consolidation)

**Date:** 8 December 2026 (MYT)  
**Branch:** merged to `main` (`ff3bb4d`, PR #40); staging stitch sync `b8fefc2`  
**Source reference:** `haizamk/stitch-vividworks` @ `vividworks/development-stitch` (GitHub); staging container audit 7 Dec 2026

---

## Added

### Migrations

- `laravel/database/migrations/2026_12_01_100000_create_tenants_table.php`
- `laravel/database/migrations/2026_12_01_100100_create_tenant_memberships_table.php`
- `laravel/database/migrations/2026_12_01_100200_create_subscriptions_table.php`
- `laravel/database/migrations/2026_12_01_100300_create_projects_table.php`

### Models

- `laravel/app/Models/Tenant.php`
- `laravel/app/Models/TenantMembership.php`
- `laravel/app/Models/Subscription.php`
- `laravel/app/Models/Project.php`

### Controllers & support

- `laravel/app/Http/Controllers/Api/OnboardingController.php`
- `laravel/app/Http/Controllers/Api/StoreProjectController.php`
- `laravel/app/Support/Identity/PersonalTenantResolver.php`
- `laravel/app/Support/Identity/ProjectIdGenerator.php`

### Tests

- `laravel/tests/Feature/Auth/I2OnboardingTest.php` (extended from stitch baseline)

---

## Modified

- `laravel/routes/api.php` — I2 routes under `auth:sanctum`; **`verified`** on `/onboarding` and `/projects`

---

## Intentional differences from staging deploy

1. **`verified` on `POST /api/onboarding`** — owner D-EMAIL-V; unverified → **403**, no rows.
2. **Transaction re-check** in `OnboardingController` — returns **200** if tenant appeared during transaction (sequential races).

---

## Not changed

- I1 auth controllers, F1 routes/services, F1 migrations, marketing app.
- No I3 middleware on `design-generations`.
- No new hardening migrations.