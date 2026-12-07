# I2 staging — repository & environment audit report

**Date:** 7 December 2026 (~23:55 Asia/Kuala_Lumpur)  
**Phase:** I2 — SaaS onboarding  
**Scope:** AUDIT & SPIKE ONLY — **no implementation**, **no production changes**  
**Owner instruction:** Khairul | Coordinator: Guru  
**Prepared by:** Cursor Cloud Agent  

---

## Executive summary

| Finding | Detail |
|---------|--------|
| **`khairul-haizam/vividworks-site` `origin/main`** | **8** Laravel migrations (F1 + inquiries + I1). **No** `tenants` / `projects` models, migrations, or I2 routes in tree. |
| **Staging live (`api-staging.vividworks.my`)** | **12** migrations applied (batch **4** = I2). Tables `tenants`, `tenant_memberships`, `subscriptions`, `projects` **exist**. Routes `POST /api/onboarding`, `POST /api/projects` **deployed**. |
| **Source of truth gap** | Staging image aligns with **`haizamk/stitch-vividworks`** `vividworks/development-stitch` per [CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md](../infrastructure/CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md) — I2 **not** merged into `vividworks-site` `main`. |
| **Production (`api.vividworks.my`)** | **Not inspected via SSH** (owner boundary). Documented state: **8** migrations (F1 + I1 only); I2 **not** on prod DB. |
| **Recommendation** | Treat staging as **reference implementation** for spike approval; **port** I2 artifacts into `vividworks-site` before further staging/prod work — do not redesign schema in isolation. |

**Status:** I2 STAGING — **AUDIT & SPIKE COMPLETE** / **PENDING OWNER + GURU APPROVAL**

---

## A. Repository examined

| Item | Value |
|------|--------|
| Repo | `origin.cursor.com/git/khairul-haizam/vividworks-site` |
| Branch (audit docs) | `cursor/i2-staging-audit-spike-ca66` (from `origin/main` @ `e040685`) |
| Branch (prior agent work, not merged) | `cursor/post-ops-continue-ca66` @ `11f0b9b` (docs only) |
| Working tree | Clean on audit branch |
| Laravel | **^13.17** (`laravel/framework`), **PHP ^8.3**, **Sanctum ^4.0**, Resend transport |

### Migrations on `origin/main` (8 files)

1. `2026_10_25_000000_create_inquiries_table`
2. `2026_11_16_130000_create_generations_table`
3. `2026_11_16_130100_create_generation_attempts_table`
4. `2026_11_20_060000_create_generation_contexts_table`
5. `2026_11_22_110000_f1_mock_async_lifecycle`
6. `2026_11_27_130000_create_users_table` (I1)
7. `2026_11_27_130100_create_password_reset_tokens_table` (I1)
8. `2026_11_27_130200_create_personal_access_tokens_table` (I1)

### Application structure (`main`)

- **Auth (I1):** Controllers under `App\Http\Controllers\Api\Auth\*`; `User` implements `MustVerifyEmail`; middleware alias `verified` registered in `bootstrap/app.php`.
- **F1:** `DesignGenerationController`, `DesignCallbackController`, `DesignGenerationService`, SiteSpec validators, mock lifecycle tables.
- **Policies:** **None** for tenant/project (no I2 models).
- **I2 artifacts on `main`:** **Absent** (grep: no `Tenant`, `OnboardingController`, `create_tenants_table`).

---

## B. Staging environment (read-only probes)

| Signal | Result (7 Dec 2026) |
|--------|---------------------|
| `GET /api/health` | **200**, `storage: postgres` |
| Coolify container | `5323a6e0d2e0` (name filter `cuasxybecmgbxocno5unto0x-`) |
| DB host | **10.77.0.1** (Central PG `vividworks_staging_db`) |
| Migration count | **12** (see spike doc for batch breakdown) |
| `generations` rows | **50** |
| Distinct F1 `project_id` in `generations` | **50** (legacy test data — no `projects` FK) |
| I2 row counts | `users=18`, `tenants=2`, `tenant_memberships=2`, `subscriptions=2`, `projects=3` |

**Routes (staging only, not on `main`):**

- `POST api/onboarding` → `OnboardingController` (`auth:sanctum`, throttle)
- `POST api/projects` → `StoreProjectController` (`auth:sanctum`, **`verified`**, throttle)
- F1 `POST api/ai/design-generations` — **still public** (I3 out of scope)

**PHPUnit on staging image:** `tests/Feature/Auth/I2OnboardingTest.php` present (4 cases); **not** present on `vividworks-site` `main`.

---

## C. Current database schema (staging)

**Public tables:** `inquiries`, F1 suite (`generations`, `generation_attempts`, `generation_contexts`, `generation_outbox`, `callback_inbox`, `generation_audit_events`, `generation_reopens`), I1 (`users`, `password_reset_tokens`, `personal_access_tokens`), I2 (`tenants`, `tenant_memberships`, `subscriptions`, `projects`), `migrations`.

**Foreign keys (I2):**

- `tenant_memberships.tenant_id` → `tenants.id` (cascade delete)
- `tenant_memberships.user_id` → `users.id` (cascade delete)
- `subscriptions.tenant_id` → `tenants.id` (cascade delete)
- `projects.tenant_id` → `tenants.id` (cascade delete)
- `projects.created_by_user_id` → `users.id` (null on delete)

**No FK** from `generations.project_id` → `projects.project_id` (by design — D-LEGACY-47).

Full column-level spike: [I2-DATABASE-MIGRATION-SPIKE.md](./I2-DATABASE-MIGRATION-SPIKE.md).

---

## D. I1 integration

| Area | Status |
|------|--------|
| Register | Does **not** create tenant/subscription/project ✅ (D-ONBOARD-PHASE) |
| Sanctum | `HasApiTokens` on `User`; login returns token |
| Verified gate | On **`POST /api/projects`** staging; **not** on `POST /api/onboarding` |
| Tests on `main` | `I1IdentityTest`, `I1PasswordResetTest` |

**Gap vs D-EMAIL-V (owner decision):** Should **onboarding** require verified email, or only project create? Staging allows unverified user to call `/onboarding` today.

---

## E. F1 integration (audit only)

- `generations.project_id` is **text**, max **64** chars, unique pair `(project_id, request_id)`.
- n8n / webhook body passes `project_id` from client payload (unchanged).
- **50** historical generations may use `project_id` values **not** present in `projects` — compatibility preserved if I2 does not mutate those rows.

Detail: [I2-F1-COMPATIBILITY-REPORT.md](./I2-F1-COMPATIBILITY-REPORT.md).

---

## F. Staging deployment configuration

- **Host:** Coolify on preview VPS (`VIVIDPREVIEW_SSH_*`); deploy source documented as **stitch-vividworks** branch, not `vividworks-site` CI for Laravel staging.
- **Marketing** preview/prod workflows in `vividworks-site` — separate from staging Laravel image.
- **Implication:** Merging I2 into `vividworks-site` **without** updating Coolify build ref may leave staging unchanged until redeploy from new artifact.

---

## G. I0 documentation drift (amendment only — do not reopen decisions)

| Decision | `I0-DECISION-RECORD-2026-11-27.md` | Owner audit 30 Nov ([PRODUCTION-READINESS-AUDIT](../PRODUCTION-READINESS-AUDIT-2026-11-30.md) App. E) |
|----------|-----------------------------------|--------------------------------------------------------------------------------------------------------|
| D-PROJECT-COL | OPEN | **APPROVED** (dual column `project_id` + `public_id`) |
| D-TENANT-RES | OPEN | **APPROVED** (session/membership, no trusted `X-Tenant-Id`) |

**Proposed doc-only follow-up:** Amend I0 to **APPROVED** aligning with Appendix E and staging schema — **no code change in this spike**.

---

## H. Risks requiring owner / Guru decisions

| # | Risk | Notes |
|---|------|--------|
| R1 | **Repo vs staging drift** | I2 live on staging but missing from canonical `vividworks-site` `main`. |
| R2 | **Consolidation path** | Port from stitch → `vividworks-site` vs merge platform repo — align with Phase 2 plan. |
| R3 | **Onboarding vs verified** | Staging onboarding has no `verified` middleware. |
| R4 | **One personal tenant per user** | Idempotent in app only; no DB unique on `user_id` for personal tenant. |
| R5 | **Legacy F1 `project_id`** | No backfill; optional future “register existing id” not in I2 minimum. |
| R6 | **Subscription uniqueness** | No partial unique “one active per tenant” in staging migration. |
| R7 | **Prod promotion** | Separate gate; prod must stay at 8 migrations until approved. |

---

## I. Production non-touch attestation

During this audit:

- **No** SSH to vm100 / production app host.
- **No** `artisan migrate` on production.
- **No** changes to production env, API, marketing, n8n, or Supabase/Central PG config.
- **Staging:** read-only `docker exec` (migrate:status, `cat` migrations/controllers, row counts).

Production API health was **not** re-queried in this task (prior ops logs: **200**, **8** migrations).

---

## J. Deliverable index

| # | File |
|---|------|
| 1 | [I2-STAGING-AUDIT-REPORT.md](./I2-STAGING-AUDIT-REPORT.md) (this file) |
| 2 | [I2-DATABASE-MIGRATION-SPIKE.md](./I2-DATABASE-MIGRATION-SPIKE.md) |
| 3 | [I2-API-CONTRACT-PROPOSAL.md](./I2-API-CONTRACT-PROPOSAL.md) |
| 4 | [I2-F1-COMPATIBILITY-REPORT.md](./I2-F1-COMPATIBILITY-REPORT.md) |
| 5 | [I2-STAGING-ACCEPTANCE-CHECKLIST.md](./I2-STAGING-ACCEPTANCE-CHECKLIST.md) |
| 6 | [I2-MIGRATION-ROLLBACK-PLAN.md](./I2-MIGRATION-ROLLBACK-PLAN.md) |

---

## K. Final report to Guru (checklist §12)

| Letter | Topic | Pointer |
|--------|--------|---------|
| A | Repository / branch | §A above — `main` lacks I2; staging has I2 |
| B | Current DB schema | §C + spike doc |
| C | Related migrations | 8 on `main`; 12 on staging |
| D | Proposed schema | Spike doc (baseline = staging migrations + optional hardening) |
| E | API proposal | API contract doc (baseline = staging controllers) |
| F | F1 compatibility | F1 compatibility report |
| G | Risks / owner decisions | §H |
| H | Migration sequence | Rollback plan doc |
| I | Rollback strategy | Rollback plan doc |
| J | Acceptance checklist | Acceptance checklist doc |
| K | Documentation files | §J |
| L | Production untouched | §I |

**STOP — await approval before implementation or staging migrate.**