# I3 — staging audit report (F1 auth gate spike)

**Date:** 8 December 2026 (MYT)  
**Scope:** Read-only spike (pre-I3). **Superseded** for runtime by [I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md](./I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md) (I3 live on staging `774e68a…`, Coolify SoT `vividworks-site` `main`).

---

## 1. Executive summary

| Area | Finding |
|------|---------|
| **F1 invoke** | `POST /api/ai/design-generations` is **public** (no `auth:sanctum`) on `main` and on staging **`b8fefc2`**. |
| **F1 callback** | `POST /api/ai/design-callback` remains **machine-auth** (`AuthenticateDesignCallback`) — **unchanged by I3**. |
| **I2** | Live on staging; D1–D7 accepted 8 Dec 2026. |
| **I3 gap** | No project ownership check before invoke; any caller can use any `project_id` string (including orphan / legacy ids). |
| **Recommendation** | Implement I3 on staging first: `auth:sanctum` + `verified` + **tenant-scoped** `projects.project_id` lookup — see [I3-MIDDLEWARE-AND-OWNERSHIP-SPIKE.md](./I3-MIDDLEWARE-AND-OWNERSHIP-SPIKE.md). |

---

## 2. Repository (`khairul-haizam/vividworks-site` `main` @ `9cdbe81`)

| Item | State |
|------|--------|
| Laravel | Under `laravel/` |
| F1 route | `laravel/routes/api.php` — `Route::post('/ai/design-generations', …)` **outside** sanctum group |
| Controller | `DesignGenerationController` — validates JSON only; delegates to `DesignGenerationService` |
| I2 | `PersonalTenantResolver`, `Project` model, onboarding/projects routes with `verified` |
| PHPUnit F1 | `tests/Feature/DesignGenerationTest.php` — all cases **unauthenticated** |
| I2 tests | `tests/Feature/Auth/I2OnboardingTest.php` — 13 scenarios green in CI |

---

## 3. Staging runtime (`api-staging.vividworks.my`)

| Check | Result |
|-------|--------|
| Image | `cuasxybecmgbxocno5unto0x:b8fefc2` |
| Health | **200** `storage: postgres` |
| Anonymous F1 probe | **200** with valid payload + orphan `project_id` (evidence: `/opt/cursor/artifacts/i3-staging-f1-anon.*`) |
| Empty body F1 | **422** (not 401) — confirms no auth layer |
| Generations (legacy) | **50** rows (unchanged after I2 work) |
| Migrations | **12** (I2 batch applied) |
| Coolify git source | **`haizamk/stitch-vividworks`** @ `vividworks/development-stitch` (see [I2-COOLIFY-SOURCE-CONSOLIDATION-NOTE.md](./I2-COOLIFY-SOURCE-CONSOLIDATION-NOTE.md)) |

---

## 4. Architecture decisions (do not reopen)

| ID | I3 use |
|----|--------|
| **D-TENANT-RES** | Resolve tenant from membership; never trust `X-Tenant-Id`. |
| **D-EMAIL-V** | Unverified users must not invoke F1. |
| **D-PROJECT-COL** | Authorize against `projects.project_id` (internal F1 id), not `public_id` alone in payload. |
| **D-LEGACY-47** | No FK `generations` → `projects`; legacy rows remain valid **text** keys. |

---

## 5. Risks if I3 delayed

| Risk | Severity |
|------|----------|
| Open invoke on staging/prod | Abuse, cost, arbitrary `project_id` pollution |
| Cross-tenant invoke (typo / malicious id) | Medium until ownership enforced |
| n8n contract drift | Low if Laravel keeps same webhook body shape |

---

## 6. Spike deliverables (this folder)

| Doc | Purpose |
|-----|---------|
| [I3-STAGING-AUDIT-REPORT.md](./I3-STAGING-AUDIT-REPORT.md) | This file |
| [I3-API-CONTRACT-PROPOSAL.md](./I3-API-CONTRACT-PROPOSAL.md) | HTTP contract after gate |
| [I3-MIDDLEWARE-AND-OWNERSHIP-SPIKE.md](./I3-MIDDLEWARE-AND-OWNERSHIP-SPIKE.md) | Controller/service design |
| [I3-N8N-AND-CALLBACK-BOUNDARY.md](./I3-N8N-AND-CALLBACK-BOUNDARY.md) | What stays public |
| [I3-STAGING-ACCEPTANCE-CHECKLIST.md](./I3-STAGING-ACCEPTANCE-CHECKLIST.md) | Pre-prod gate |
| [I3-TEST-PLAN.md](./I3-TEST-PLAN.md) | PHPUnit + HTTP scenarios |

**Next implementation gate:** Owner approve spike → branch `cursor/i3-staging-implementation-*` → staging deploy only.