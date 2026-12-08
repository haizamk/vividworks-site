# I3 — middleware & ownership spike

**Date:** 8 December 2026 (MYT)  
**Scope:** Design spike (historical). **Implemented:** `ProjectAuthorizer`, route middleware — [I3-STAGING-IMPLEMENTATION-2026-12-08.md](./I3-STAGING-IMPLEMENTATION-2026-12-08.md).

---

## 1. Current flow

```text
Client → DesignGenerationController → DesignGenerationService::generate()
         (no user)                    (validates payload shape only)
```

`project_id` in payload is persisted to `generations.project_id` without `projects` table check.

---

## 2. Proposed flow

```text
Client (Bearer) → middleware auth:sanctum + verified
               → DesignGenerationController
               → ProjectAuthorizer (new) or inline policy
               → DesignGenerationService::generate()  // unchanged contract to n8n
```

### 2.1 `ProjectAuthorizer` (suggested class)

Location: `App\Support\Identity\ProjectAuthorizer` or method on `PersonalTenantResolver`.

```php
public function assertUserOwnsProjectId(User $user, string $projectId): void
{
    $tenant = $this->tenantResolver->requireForUser($user);
    $exists = Project::query()
        ->where('tenant_id', $tenant->id)
        ->where('project_id', $projectId)
        ->exists();
    if (! $exists) {
        abort(response()->json([...], 403));
    }
}
```

**Alternative:** Laravel Policy `ProjectPolicy::invokeGeneration` — requires binding `project_id` string to model lookup.

---

## 3. Route change (single line)

In `laravel/routes/api.php`, move design-generations **into** sanctum group **or** attach middleware tuple to the existing route:

```php
Route::post('/ai/design-generations', DesignGenerationController::class)
    ->middleware(['auth:sanctum', 'verified', 'throttle:12,1']);
```

Callback route stays:

```php
Route::post('/ai/design-callback', ...)->middleware([AuthenticateDesignCallback::class, ...]);
```

---

## 4. Controller change (minimal)

Inject `ProjectAuthorizer` (or resolver) in `DesignGenerationController::__invoke` **after** JSON decode, **before** `$service->generate($payload)`:

- Read `$payload['project_id']` when present (validation may still fail 422 for missing).
- Authorize only when `project_id` is non-empty string (post-validate or share validate call).

**Do not** change `DesignGenerationService` persistence shape unless tests require it.

---

## 5. Regression matrix

| Suite | Expected after I3 |
|-------|---------------------|
| `DesignGenerationTest` | Update: authenticate + seed `Project` row per case |
| `I2OnboardingTest` | Green unchanged |
| `I1IdentityTest` | Green unchanged |
| New `I3DesignGenerationAuthTest` | See [I3-TEST-PLAN.md](./I3-TEST-PLAN.md) |

---

## 6. Staging deploy order

1. Merge I3 implementation to `main`.  
2. Sync `stitch-vividworks` **or** Coolify on `vividworks-site` (when Dockerfile ported).  
3. Redeploy staging API.  
4. **No** migrate required for I3 if I2 tables exist.  
5. Run I3 acceptance HTTP + PHPUnit.

---

## 7. Production note

Production F1 remains **policy-blocked** until separate prod gate ([I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md](./I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md) § I3 row).