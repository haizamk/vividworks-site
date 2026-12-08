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

### 5.1 G5 blocker audit — legacy `project_id` policy (8 Dec 2026)

| Question | Finding |
|----------|---------|
| Consistent with approved architecture? | **Yes** — [I3-API-CONTRACT-PROPOSAL §5](../foundation-identity/I3-API-CONTRACT-PROPOSAL.md): new SaaS traffic must use I2 `project_id`; **403** otherwise. Aligns with **D-LEGACY-47** (preserve rows, no backfill), [I2-F1-COMPATIBILITY-REPORT §8](../foundation-identity/I2-F1-COMPATIBILITY-REPORT.md) (optional I6 later), and **no** staging bypass in minimum I3 (proposal §5 / checklist item “no legacy bypass”). |
| Production depends on legacy re-invoke? | **No automated dependency found.** n8n does not call `design-generations` ([n8n audit](./I3-N8N-WORKFLOW-READINESS-2026-12-08.md)). Marketing app has **no** F1 client ([repo search](#13-g5-blocker-audit--direct-f1-client-inventory)). vm100 read-only: `generations_total=1`, `generations_with_matching_project_row=0` — one historical orphan row; **callbacks** on existing rows do not require a new invoke. |
| Exception required for minimum I3? | **No** — strict 403 for non-owned / orphan `project_id` on **new** invokes is the approved minimum. Optional service-account + `projects` rows or I6 backfill are **out of scope** for I3 G5. |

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

### 7.1 G5 blocker audit — vm100 `VIVIDAI_*` (read-only, 8 Dec 2026)

**`.env` variable names present:** `VIVIDAI_CALLBACK_TOKEN`, `VIVIDAI_CALLBACK_MAX_BYTES`, `VIVIDAI_DESIGN_AGENT_URL`, `VIVIDAI_DESIGN_AGENT_HEADER`, `VIVIDAI_DESIGN_AGENT_TOKEN`, `VIVIDAI_DESIGN_AGENT_TIMEOUT` (values **not** inspected).

**Non-empty vs empty (length check only, no disclosure):**

| Maps to `config('services.vividai.*')` | `.env` value state | Laravel resolved (SET/EMPTY) |
|----------------------------------------|--------------------|------------------------------|
| `callback_token` | **EMPTY_VALUE** | **EMPTY** |
| `callback_max_bytes` | NON_EMPTY_VALUE | SET |
| `design_agent_url` | **EMPTY_VALUE** | **EMPTY** |
| `design_agent_header` | **EMPTY_VALUE** | **EMPTY** |
| `design_agent_token` | **EMPTY_VALUE** | **EMPTY** |
| `design_agent_timeout` | NON_EMPTY_VALUE | EMPTY (config quirk; timeout has default) |

**W1 forward (`HttpDesignAgentClient`):** **Not resolvable today** — `design_agent_url` empty → would throw if invoked. Production binds `UnknownDesignInvokeStub` ([`AppServiceProvider`](../laravel/app/Providers/AppServiceProvider.php)), so **live n8n W1 forward is not in use** on current prod path; invoke returns stub/`unknown` classification without HTTP to W1.

**Implication for G5:** I3 **auth gate** deploy does not require W1 URL/token to be set. **Prod B6** callback smoke and any **live** Design Agent integration require owner to populate `VIVIDAI_CALLBACK_TOKEN` (and design-agent vars when enabling real W1) **before** claiming B6 pass.

`bootstrap/cache/config.php`: **not** cached on vm100 at inspection.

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
| Prod I3 runtime proof | **NOT VERIFIED** (awaiting deploy + smoke) |
| Legacy F1 id policy | **PASS** — strict 403; **no** exception for minimum I3 |
| Direct F1 client inventory | **PASS** (repo) — no hidden prod tokenless automation |
| vm100 W1 env | **PASS** for stub path; **GAP** for live W1 + **B6** until secrets set |
| n8n / W2 prod callback URL | **NOT APPLICABLE** while W2 off; **BLOCKED** if W2 enabled without URL change |

---

## 13. G5 blocker audit — direct F1 client inventory

Repository and documented integrations only (no live traffic probes).

| Caller | Auth | Host / environment | Class |
|--------|------|-------------------|--------|
| `laravel/tests/Feature/DesignGenerationTest.php` | Sanctum via `AuthenticatesProjectOwner` | PHPUnit / local | Authenticated (post-I3 pattern) |
| `laravel/tests/Feature/Auth/I3DesignGenerationAuthTest.php` | Sanctum / none per case | PHPUnit | Mixed (negative + auth) |
| `laravel/tests/Feature/Auth/I1IdentityTest.php` | None (anon probe) | PHPUnit | Anonymous |
| `laravel/tests/Feature/F1MockLifecycleTest.php` | Sanctum via trait | PHPUnit | Authenticated |
| `docs/infrastructure/scripts/i3-staging-b1-b6-acceptance.sh` | Bearer for B2–B5; none for B1 | **Staging only** | Staging-only |
| `docs/infrastructure/scripts/i3-staging-b1-b6-acceptance.py` | Same | **Staging only** | Staging-only |
| `docs/foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md` | Documented anon smoke (empty body → 422) | **Production** (historical one-shot) | Anonymous / tokenless |
| Marketing (`src/` Astro/React) | — | — | **Does not call** F1 invoke |
| n8n workflows (MCP audit) | — | n8n → OpenRouter / callback | **Does not call** Laravel `design-generations` |
| Future SaaS clients | Bearer + owned project (post-I3) | — | **Unknown / external** (not in repo) |

**Post-I3 production impact:** Any **manual** or **external** tokenless caller that relied on public prod F1 will receive **401**. No in-repo production automation identified that must be updated before G5.

---

## 12. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Read-only I3 production preflight |
| 1.1 | 2026-12-08 | G5 blocker audit: legacy policy, F1 inventory, vm100 `VIVIDAI_*` |