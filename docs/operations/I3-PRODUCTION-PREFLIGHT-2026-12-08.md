# I3 production preflight (read-only)

**Date:** 8 December 2026 (MYT)  
**Authorization:** Documentation only — **no deploy**

---

## 1. Reference commits / fingerprints

| Artifact | SHA / id | Role |
|----------|----------|------|
| Canonical `origin/main` HEAD | **`461273f`** | E2E record + latest docs (`git fetch` 8 Dec 2026) |
| Production vm100 deploy | **`c1679af`** | I2 routes + 12 migrations; F1 invoke **public** |
| Staging Coolify I3 image | **`774e68a`** | I3 + `redirectGuestsTo` fix; B1–B6 **PASS** |
| I3 feature baseline (staging merge) | `0701c68` (PR #44) | Documented in staging acceptance |

**Laravel delta `c1679af..461273f`:** I3 auth gate files only (9 files, +219 lines) — `ProjectAuthorizer`, route move, bootstrap guest fix, I3 tests. **No new migrations.**

---

## 2. Environment comparison

| Dimension | Prod `c1679af` | Staging `774e68a` / `main` |
|-----------|----------------|----------------------------|
| `POST /api/onboarding`, `/projects` | Sanctum + verified | Same |
| `POST /api/ai/design-generations` | **Public** | **Sanctum + verified** |
| `ProjectAuthorizer` | Absent | Present |
| `redirectGuestsTo(null)` | Absent | Present |
| Migrations | **12** | **12** (same I2 schema) |
| I3 PHPUnit / B1–B6 | Not run on prod | **PASS** on staging |

---

## 3. I3 route middleware (canonical `main`)

```32:42:laravel/routes/api.php
Route::middleware('auth:sanctum')->group(function (): void {
  // ...
    Route::post('/ai/design-generations', DesignGenerationController::class)
        ->middleware(['verified', 'throttle:12,1']);
});
Route::post('/api/ai/design-callback', DesignCallbackController::class)->middleware([
    AuthenticateDesignCallback::class,
    RejectOversizedDesignCallback::class,
]);
```

| Check | Status |
|-------|--------|
| Sanctum on F1 invoke | **PASS** (on `main`) |
| Verified email | **PASS** |
| Callback separate from Sanctum | **PASS** |

---

## 4. ProjectAuthorizer

- File: `laravel/app/Support/Identity/ProjectAuthorizer.php`
- When `project_id` is non-empty in JSON body, user must have matching row in `projects` for personal tenant → **403** `project_forbidden` if not.
- Empty/missing `project_id`: authorizer skipped; F1 validation may still 422 — staging B3/B4 cover gated paths.

---

## 5. Legacy F1 / `generations` compatibility

| Topic | Assessment |
|-------|------------|
| Schema | **No** I3 migration; `generations.project_id` remains opaque text |
| Legacy rows without `projects` | New invokes with those ids → **403** after I3 (staging B4 pattern) |
| Callback on existing rows | Unchanged — token + identity match on `project_id`/`request_id` |
| Duplicate invoke | **409** unchanged |

Owner decision (doc consult): strict 403 vs staging exceptions for internal ids — **NOT RESOLVED** in this preflight.

---

## 6. n8n invoke compatibility

See [I3-N8N-WORKFLOW-READINESS-2026-12-08.md](./I3-N8N-WORKFLOW-READINESS-2026-12-08.md).

- **W1/W2 graphs:** do not call `design-generations`.
- **Laravel → W1:** env-driven; I3 does not change webhook body shape.
- **Risk:** external clients posting directly to prod F1 without Bearer after deploy.

---

## 7. W1 callback compatibility

| Item | Status |
|------|--------|
| Route | Unchanged |
| Auth | `X-VividAI-Callback-Token` |
| Payload | SiteSpec v1.1 envelope per W2 builder node |
| Staging B6 | **PASS** |

Prod callback smoke after deploy: **NOT VERIFIED** (not authorized).

---

## 8. Bootstrap guest handling / 401

| Build | Anonymous `POST /api/ai/design-generations` (JSON, no `Accept`) |
|-------|------------------------------------------------------------------|
| `c1679af` prod | **NOT VERIFIED** — guest redirect risk without `Accept` |
| `774e68a` staging | **401** `Unauthenticated.` documented |

Deploy should include **`774e68a`** or later `main` for predictable API 401s.

---

## 9. Database / migrations

| Question | Answer |
|----------|--------|
| Additional schema for I3? | **No** |
| Prod migrate at I3 deploy? | **Not required** if already at **12** |
| Pre-deploy backup | Coordinate with ops (I2 G6 exists; fresh dump optional owner policy) |

---

## 10. Deployment & rollback requirements (when authorized)

| Step | Requirement |
|------|-------------|
| Artifact | Deploy Laravel tree from approved SHA ≥ **`774e68a`** (includes I3 + 401 fix) |
| Migrate | Skip if count already **12** |
| Cache | `config:clear` / FPM reload per vm100 practice |
| Smoke | B1–B6 analogue on **prod** (read-only health + controlled POSTs per gate checklist) |
| Rollback | Redeploy **`c1679af`** tarball (I2-only, public F1); no DB rollback expected for I3-only code |
| I2 | **Done** — [I2 operational sign-off](./I2-PRODUCTION-OPERATIONAL-SIGNOFF-2026-12-08.md) |

**Coolify:** Production API is **vm100**, not staging Coolify — use established tar deploy path from I2 execution doc.

---

## 11. Preflight verdict

| Area | Verdict |
|------|---------|
| Code readiness on `main` | **PASS** |
| Staging proof | **PASS** (`774e68a`, B1–B6) |
| Prod prerequisites (I2) | **PASS** |
| Prod I3 runtime proof | **NOT VERIFIED** |
| Legacy F1 id policy | **NOT VERIFIED** (owner) |
| n8n / W2 prod callback URL | **NOT APPLICABLE** while W2 off; **BLOCKED** if W2 enabled without URL change |

---

## 12. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Read-only I3 production preflight |