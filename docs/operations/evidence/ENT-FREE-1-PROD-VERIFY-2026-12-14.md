# ENT-FREE-1 — production verification (owner tenant)

**Date (UTC):** 2026-12-14  
**Tenant:** `haizamk@gmail.com`  
**Pilot project:** `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` (`ayamkhairul`)

| Check | Result |
|-------|--------|
| Accepted generations for tenant | **1** (vm100 DB count) |
| Second generation on `free` | **Expected 422** `errors.quota.generation` after first accepted generation |
| API message (post-deploy) | Malay copy in `FreePlanEntitlementEnforcer` |
| SPA message | `formatEntitlementApiMessage` on wizard |

**Regression test:** `laravel/tests/Feature/Entitlements/FreePlanDesignGenerationQuotaTest.php`