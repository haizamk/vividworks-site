# I2 production E2E readiness — read-only audit

**Date:** 8 December 2026 (MYT)  
**Authorization:** Khairul — «I2 PRODUCTION E2E AUDIT — READ ONLY»  
**API:** `https://api.vividworks.my` (vm100)  
**Auditor:** Cursor Cloud Agent (no production mutations performed)

---

## 1. Executive summary

Production has **I2 schema and routes deployed** on vm100 with **12 migrations** and I2 tables present. **I3 code is absent** from the live tree (`ProjectAuthorizer` missing; `design-generations` outside Sanctum). **API health is PASS.**

**End-to-end I2 SaaS onboarding on production is NOT VERIFIED.** No register, verify, login, onboard, or project-create journey was executed in this audit (forbidden). Code review and route/schema inspection support **readiness to test**, not **operational proof**.

**Recommendation:** Treat I2 prod as **deployed and structurally ready**; require **PENDING OWNER-APPROVED EXECUTION** E2E matrix before calling I2 “operational” or opening I3 production gate.

| Area | Status |
|------|--------|
| Deployment identity (I2 present, I3 absent) | **PASS** (fingerprint; exact git SHA on host **NOT VERIFIED**) |
| Health / safe GET probes | **PASS** |
| I2 route & middleware (source + live `route:list`) | **PASS** (static) |
| DB migrations & I2 tables | **PASS** (read-only vm100) |
| Full E2E user journey on prod | **NOT VERIFIED** |
| I2 “operationally stable” for customers | **NOT VERIFIED** |

**Blocker before I3 prod gate:** Missing **authorized production E2E** evidence for steps 1–6 in the objective; no FAIL on infrastructure inspected.

---

## 2. Verified production deployment identity

| Item | Expected | Evidence | Status |
|------|----------|----------|--------|
| Documented prod deploy commit | `c1679af` | [I2-PRODUCTION-EXECUTION-2026-12-08.md](../foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md) | **PASS** (documented) |
| Git SHA on vm100 | `c1679af` | No `.git` on path inspected; no `REVISION` file | **NOT VERIFIED** |
| Live tree matches `c1679af` I2 routes | `api.php` layout | vm100: `routes/api.php` line 43 — `design-generations` **outside** sanctum group; `ProjectAuthorizer.php` **absent** | **PASS** |
| Matches `c1679af` from canonical repo | byte-identical routes | `git show c1679af:laravel/routes/api.php` matches live grep | **PASS** |
| Canonical `main` HEAD | (verify at audit) | `a9ac07f0c62278c597a8e398efcccb795667ae6b` @ 2026-12-08 audit fetch | **PASS** (recorded) |
| I3 on production | Absent | No sanctum on `design-generations`; no `ProjectAuthorizer` | **PASS** |
| I2 controllers/models on prod | Present | `route:list` → `OnboardingController`, `StoreProjectController`; migrations batch 3 I2 four files | **PASS** |

---

## 3. Health / API observations (non-mutating only)

Observed **2026-12-08T07:24:21Z** (health) and **2026-12-08T07:24:38Z** (GET probes).

| Request | HTTP | Summary (no secrets) |
|---------|------|---------------------|
| `GET /api/health` | **200** | `ok: true`, `service: vividworks-my`, `storage: postgres` |
| `HEAD /api/health` | **200** | — |
| `GET /api/onboarding` | **404** | JSON `Tidak dijumpai.` (POST-only route; no mutation) |
| `GET /api/projects` | **404** | Same |
| `GET /api/register` | **404** | Same |

**Not executed (restriction):** any `POST`/`PUT`/`PATCH`/`DELETE`, including anonymous probes to onboarding/projects/register/login.

**Prior execution doc (not re-run here):** `POST /api/ai/design-generations` with invalid JSON body → **422** (F1 public on prod). Recorded in I2 production execution; treated as **historical evidence**, not this audit run.

---

## 4. I2 route and middleware findings

Reviewed **`c1679af`** source (matches live vm100 fingerprint) and vm100 `php artisan route:list` (read-only).

| Criterion | Finding | Status |
|-----------|---------|--------|
| `POST /api/onboarding` exists | Registered → `Api\OnboardingController` | **PASS** |
| `POST /api/projects` exists | Registered → `Api\StoreProjectController` | **PASS** |
| Both require authentication | Inside `auth:sanctum` group in `routes/api.php` | **PASS** (code) |
| Both require verified email | Middleware `verified` on both routes | **PASS** (code) |
| Tenant from membership, not client header | `PersonalTenantResolver::forUser` / `requireForUser` | **PASS** (code) |
| Project tied to tenant + `ProjectIdGenerator` | `StoreProjectController` uses `requireForUser`, server-generated `project_id` | **PASS** (code) |
| Onboarding idempotency / locks | `lockForUpdate` on user; subscription ensure | **PASS** (code) |
| I1 register/login/verify/reset routes | Unchanged paths in `api.php` at `c1679af` | **PASS** (code) |
| I1 behaviour on prod unchanged | Not regression-tested this audit | **NOT VERIFIED** |
| `design-generations` | Public at `c1679af` (pre-I3) | **PASS** (intended separation) |

**Runtime middleware on POST routes:** **NOT VERIFIED** without invoking POST (forbidden).

---

## 5. Database / migration evidence

Read-only on vm100 (`php artisan migrate:status`, `Schema::hasTable`, `migrations` count).

| Check | Result | Status |
|-------|--------|--------|
| Ran migration rows | **12** | **PASS** |
| I2 batch | `2026_12_01_*` × 4 in batch **[3] Ran** | **PASS** |
| Table `tenants` | exists | **PASS** |
| Table `tenant_memberships` | exists | **PASS** |
| Table `subscriptions` | exists | **PASS** |
| Table `projects` | exists | **PASS** |
| Column-level schema vs spike | Not compared field-by-field | **NOT VERIFIED** |
| Row-level ownership / RLS | No SELECT on tenant data executed | **NOT VERIFIED** |
| G6 backup restore drill | Dump path documented; restore not tested | **NOT VERIFIED** |

No INSERT/UPDATE/DELETE/migrate commands were run during this audit.

---

## 6. E2E test matrix (production — not executed)

Execute only after **separate written owner authorization**. Do not run from this audit.

| # | Step | Method / endpoint | Auth state | Expected HTTP | Expected behaviour | DB effect | Execute now? |
|---|------|-------------------|------------|---------------|-------------------|-----------|----------------|
| E1 | Register | `POST /api/register` | None | **201** | User created; verification mail queued | `users` insert | **PENDING OWNER APPROVAL** |
| E2 | Verify email | `GET /api/email/verify/{id}/{hash}` | Signed link | **200** | `email_verified_at` set | User update | **PENDING OWNER APPROVAL** |
| E3 | Login | `POST /api/login` | Credentials | **200** | Bearer token; `email_verified: true` | `personal_access_tokens` insert | **PENDING OWNER APPROVAL** |
| E4 | Onboarding | `POST /api/onboarding` | Bearer + verified | **201** first / **200** repeat | Tenant + owner membership + free subscription | I2 tables insert | **PENDING OWNER APPROVAL** |
| E5 | Create project | `POST /api/projects` | Bearer + verified + onboarded | **201** | `project_id` `vw_*`, `public_id` uuid | `projects` insert | **PENDING OWNER APPROVAL** |
| E6 | Ownership | `GET` or read-back via API if added; else DB read | Same user | — | Project `tenant_id` = user tenant; `created_by_user_id` = user | — | **PENDING OWNER APPROVAL** (no safe GET today for project detail) |
| E7 | Onboarding idempotency | `POST /api/onboarding` ×2 | Same user | **200** second | Single tenant | No duplicate tenant | **PENDING OWNER APPROVAL** |
| E8a | Unverified onboard | `POST /api/onboarding` | Bearer unverified | **403** | No tenant | None | **PENDING OWNER APPROVAL** |
| E8b | No onboard → project | `POST /api/projects` | Verified, no tenant | **403** | Onboarding message | None | **PENDING OWNER APPROVAL** |
| E8c | Anon onboard | `POST /api/onboarding` | None | **401** | — | None | **PENDING OWNER APPROVAL** |

**Suggested E2E test identity:** dedicated `+i2-prod-e2e-*@test.vividworks.invalid` (or owner-approved inbox); record timestamps only in execution doc; no secrets in git.

**Claim policy:** **E2E PASS** only when E1–E7 (minimum) complete on **api.vividworks.my** with evidence.

---

## 7. Production (`c1679af`) vs canonical `main` (`a9ac07f`) drift

| Category | Commits / files | Risk |
|----------|-----------------|------|
| **Expected I3 separation** | `0701c68+`: I3 routes, `ProjectAuthorizer`, tests | Prod correctly **behind** for F1 gate |
| **Bootstrap** | `main`: `redirectGuestsTo` null for API guests | Not on prod until redeploy; affects anon **401** on gated routes only |
| **Documentation / ops** | I2/I3 deploy logs, checklists, ChatGPT handoffs, acceptance scripts | None on runtime |
| **Docker / Coolify** | `Dockerfile.laravel`, Coolify notes | vm100 deploy uses PHP tree, not Coolify image |
| **I2 application logic** | Same I2 migrations/controllers at `c1679af` as included in `main` through I2 merge | **No drift** identified within I2 scope |
| **Unexpected** | None found in `laravel/` diff review for I2 paths | — |

**Do not** deploy all of `main` to vm100 without explicit I3 production gate and owner approval.

---

## 8. Unverified items and access limitations

| Item | Reason |
|------|--------|
| Exact deployed git commit on vm100 | No git metadata on app path |
| Full E2E journey | Audit forbid mutations |
| POST middleware runtime (401/403) | No POST probes |
| I1 regression on prod | No auth-flow tests |
| Email / Resend delivery on prod | Would require register/verify |
| Marketing CTA exposing I2 | Out of scope; not inspected |
| Hub Restic freshness (G4) | Not re-attested this session |
| `generations` / legacy F1 row counts on prod | Not queried |

---

## 9. Risks and recommended next steps

### Risks

1. **Operational gap:** Schema + routes **PASS**, but **no prod proof** that a real user can onboard and create a project.  
2. **I3 coupling risk:** Deploying `main` without a gate would expose **I3 F1** and break unsigned callers.  
3. **Commit tracking:** Without immutable deploy tags on vm100, drift detection relies on fingerprints.

### Recommended next steps (ordered)

1. **Owner-authorized prod E2E** — run matrix §6 (minimal E1–E7); document in `I2-PRODUCTION-E2E-EXECUTION-*.md`.  
2. If E2E **PASS**, update I2 prod gate checklist → “operational sign-off”.  
3. **Separate authorization** for I3 prod (deploy commit ≥ `774e68a`, smoke B1–B6 on prod, n8n Bearer review).  
4. Optional: stamp vm100 releases (`api-prod/vYYYY.MM.DD.N` + recorded SHA).

---

## 10. Answers to authorization questions

| Question | Answer |
|----------|--------|
| Can I2 prod be considered **stable**? | **Structurally yes** (migrate + routes + tables). **Operationally NOT VERIFIED** without E2E. |
| Blocker before I3 prod gate? | **Missing authorized I2 prod E2E** — not a **FAIL** of deployed I2 code in this read-only pass. |
| E2E PASS claimed? | **No** |

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Initial read-only audit |