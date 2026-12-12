# VividWorks — Production Readiness Audit

**Date (UTC):** 30 November 2026  
**Mode:** Read-only (no deploy, migration, DNS, Coolify, RLS, n8n publish, or live production mutation)  
**Strategy:** Production-first; staging as support/verification lane  
**Owner:** Khairul  
**Prepared by:** Cursor Cloud Agent  

**Amendment (7 Dec 2026, MYT):** **Milestone P0 (§13) COMPLETE** — production I1 on `api.vividworks.my` and marketing reset UI (`marketing-prod/v2026.12.07.2`). Evidence: [I1-A6-PRODUCTION-EXECUTION-2026-12-07.md](foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md). Body of this audit (30 Nov snapshot) **unchanged** below for history; do not treat “NOT VERIFIED” rows as current without checking the A6 execution doc.

**Reference documents used:**

| Document | In repo | Notes |
|----------|---------|--------|
| `docs/foundation-identity/I0-DECISION-RECORD-2026-11-27.md` | Yes | Normative I0 |
| `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` | Yes | v1.1 workflow (user cited v1.3 — **NOT VERIFIED** in tree) |
| `docs/PROJECT-AUDIT-2026-11-24.md` | Yes | Baseline project audit |
| `docs/FOUNDATION-IDENTITY-AUDIT-2026-11-25.md` | Yes | Identity + phase map |
| `docs/marketing/MKT-04-CLOSURE-COMPLETE-2026-11-30.md` | Yes | Marketing prod closure |
| `docs/production/A4.31-A4.34-health-activation-handoff-2026-11-27.md` | Yes | Prod API health boundary |
| I1 Staging Verification `2026-11-30` | **No** | Path referenced in task — **not found** |
| Project Completion Roadmap `2026-11-30` | **No** (in this working tree) | **Owner reference doc** — prepared outside the audit clone; not duplicated here |
| Owner decisions **D-TENANT-RES**, **D-PROJECT-COL** | **Yes** (this audit) | **OWNER APPROVED — 30 Nov 2026** (see §12 and Appendix E) |
| “VividWorks Production Audit” (latest progress) | Partial | `PROJECT-AUDIT`, foundation A4.x, MKT-04 |

**Working tree note (audit VM):** Branch `main` holds **uncommitted** I1 password-reset + `FRONTEND_URL` alignment work. This audit does **not** treat that diff as deployed to production.

---

## 1. Executive Summary

| Area | Production readiness (high level) |
|------|-------------------------------------|
| Marketing (`vividworks.my`) | **PARTIALLY VERIFIED** — MKT-04 complete; no SaaS customer journey |
| Laravel production API (`api.vividworks.my`) | **PARTIALLY VERIFIED** — health endpoint; identity/F1 customer routes not production-proven |
| Supabase production DB | **PARTIALLY VERIFIED** (A4.39) — F1 schema; identity tables absent at last checkpoint |
| I1 Identity | **PARTIALLY VERIFIED** — implemented in repo (+ local uncommitted); staging register/mail partially proven; **NOT VERIFIED** on production |
| I2 Tenant / subscription | **NOT IMPLEMENTED** |
| F1 AI generation | **PARTIALLY VERIFIED** on staging; production invoke **BLOCKED** by policy; no auth/tenant gate (I3) |
| n8n W2 | **BLOCKED** — must remain **OFF** until separate approval |
| n8n W1 | **VERIFIED** published (prod webhook exists per workflow doc) |
| MVP-2 publish / public site URL | **NOT IMPLEMENTED** |

**Bottom line:** Production can serve **marketing** and **read-only API health**. There is **no verified production path** from registration → verified user → tenant → project → guarded generation → preview → public website. Staging evidence **does not** substitute for production-first acceptance without paired prod deploy, env, mail, and DB proof.

---

## 2. Current Production Architecture

```text
┌─────────────────────────────────────────────────────────────────┐
│  vividworks.my (marketing) — VPS 51.79.159.241                   │
│  React + Express: /api/contact, /api/health (file inquiries)     │
│  MKT-04: owner-reported tag marketing-prod/v2026.11.30.1         │
│  (repo closure doc still cites v2026.11.29.1 — see §12)          │
└────────────────────────────┬────────────────────────────────────┘
                             │  No Laravel identity coupling on prod site
                             │  (VITE_SAAS_* empty; /akan-datang CTAs)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  api.vividworks.my — VM100 (separate from marketing VPS)          │
│  Laravel 13 — A4.31–34: GET /api/health only at activation       │
│  Full route surface in repo NOT verified exposed on prod         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  Supabase PostgreSQL (production) — F1 tables (A4.39)         │
│  Identity tables absent at I0 closure                           │
└─────────────────────────────────────────────────────────────────┘

Parallel (support lane):
  api-staging.vividworks.my — I1 migrations applied (A4.63), register + Resend (A4.64)
  preview.vividworks.my — marketing preview
  n8n.vividai.my — W1 active; W2 draft inactive
```

**Evidence:** `docs/production/A4.31-A4.34-health-activation-handoff-2026-11-27.md`, `docs/marketing/MKT-04-CLOSURE-COMPLETE-2026-11-30.md`, `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md`.

---

## 3. Verified Components

| Component | Status | Evidence |
|-----------|--------|----------|
| Marketing production live | **VERIFIED** | MKT-04 — `https://vividworks.my`, TLS, contact `support@vividworks.my` |
| Marketing production release tag (current) | **Owner-reported** | Khairul / MKT-04 record: `marketing-prod/v2026.11.30.1` — **not re-verified** in this audit (repo `MKT-04-CLOSURE-COMPLETE` still lists `v2026.11.29.1`) |
| Marketing deploy pipeline (tagged) | **VERIFIED** | `.github/workflows/production-deploy.yml`, `deploy/production/` |
| Production API host health activation | **VERIFIED** | A4.31–34 — `GET /api/health` on `api.vividworks.my` |
| Production backup discipline (health change) | **VERIFIED** | A4.31 backup paths documented |
| Staging I1 DB migrations | **VERIFIED** | A4.63 — `users`, `password_reset_tokens`, `personal_access_tokens` |
| Staging register + verification mail send | **VERIFIED** | A4.64 — `POST /api/register` 201, Resend `sent` |
| Staging Resend domain + runtime key | **VERIFIED** | A4.54–A4.57, A4.55B/E |
| F1 Laravel code + migrations in repo | **VERIFIED** | `laravel/database/migrations/*generations*`, tests |
| F1 staging callback chain (historical) | **VERIFIED** | `docs/f1-dan-ujian-staging-2026-11-22.md`, WORKFLOW §8 |
| n8n W1 published | **VERIFIED** | WORKFLOW — `active`, prod webhook URL |
| n8n W2 intentionally unpublished | **VERIFIED** | WORKFLOW — `active: false`, owner policy |
| I1 route scaffold in repo | **VERIFIED** | `laravel/routes/api.php` — register, login, verify, forgot/reset (latter in uncommitted tree) |
| I1 PHPUnit (local) | **VERIFIED** | `tests/Feature/Auth/I1IdentityTest.php`, `I1PasswordResetTest.php` — 13 tests (agent run; not prod) |
| Owner decisions I0 / D-ONBOARD-PHASE / D-PHASE-SUB | **VERIFIED** | `I0-DECISION-RECORD-2026-11-27.md` |

---

## 4. Not Verified Components

| Component | Status | Reason |
|-----------|--------|--------|
| Production Laravel I1 routes enabled | **NOT VERIFIED** | A4.39 identity absent; A4.31–34 health-only boundary |
| Production I1 migrations | **NOT VERIFIED** | No A4.x prod migrate record in repo |
| Production transactional email (Resend) | **NOT VERIFIED** | `mail.vividworks.my` DNS/Resend prod domain — A4.50B **unpublished** candidates |
| Production register/login/verify E2E | **NOT VERIFIED** | No prod test report; public registration **not approved** |
| Password reset on production marketing + API | **NOT VERIFIED** | Code exists locally; prod deploy + `VITE_LARAVEL_API_URL` + `FRONTEND_URL` not proven live |
| SaaS UI / early access registration | **NOT IMPLEMENTED** | No production SaaS app or registration flow; marketing CTAs still route to `/akan-datang` only |
| Supabase production identity schema | **NOT VERIFIED** | Last prod snapshot A4.39 — no `users` |
| Production F1 invoke from customers | **NOT VERIFIED** | Policy + no product UI |
| Production backup restore drill (Laravel/DB) | **NOT VERIFIED** | Marketing restart test deferred MKT-04 |
| `SANCTUM_STATEFUL_DOMAINS` / SPA cookies prod | **NOT VERIFIED** | D-SANCTUM open config; no `config/sanctum.php` publish in repo |
| Project Completion Roadmap 2026-11-30 | **Owner reference — outside audit working tree** | **Not a file in this repository/working tree.** Authoritative roadmap prepared by the owner elsewhere; cited by this audit only; content not imported here |
| I1 Staging Verification 2026-11-30 | **NOT VERIFIED** | File missing from repo |

---

## 5. Outstanding Work by Phase

### I1 — Identity

| Item | Repo | Staging | Production |
|------|------|---------|------------|
| Register / login / logout | **PARTIALLY VERIFIED** | Register proven A4.64 | **NOT VERIFIED** |
| Email verify + resend | **VERIFIED** code | Click-through **NOT VERIFIED** post-A4.64 | **NOT VERIFIED** |
| Forgot / reset password | **PARTIALLY VERIFIED** (uncommitted + PHPUnit) | **NOT VERIFIED** mail/UI | **NOT VERIFIED** |
| Marketing `/reset-password` page | **PARTIALLY VERIFIED** (uncommitted) | **NOT IMPLEMENTED** deploy | **NOT IMPLEMENTED** |
| `FRONTEND_URL` + CORS | **VERIFIED** code | Env pairing **NOT VERIFIED** | **NOT VERIFIED** |
| Production Resend | — | Staging only proved | **NOT IMPLEMENTED** |

### I2 — Tenant, subscription, projects

| Item | Status |
|------|--------|
| `tenants`, `tenant_memberships`, `subscriptions`, `projects` migrations | **NOT IMPLEMENTED** |
| Free `plan_code=free` entitlement (D-PHASE-SUB) | **NOT IMPLEMENTED** |
| Personal tenant on onboarding (D-ONBOARD intent via I2) | **NOT IMPLEMENTED** |
| Verified gate before project create (D-EMAIL-V) | **NOT IMPLEMENTED** |

### I3 — F1 authorization (per audits)

| Item | Status |
|------|--------|
| `auth:sanctum` + `verified` on `design-generations` | **NOT IMPLEMENTED** (`routes/api.php` still public) |
| Project ownership / tenant resolution (per **D-TENANT-RES**, owner approved 30 Nov 2026) | **NOT IMPLEMENTED** |

### F1 — Generation

| Item | Status |
|------|--------|
| SiteSpec persistence on staging | **PARTIALLY VERIFIED** (historical tests) |
| W2 async production path | **BLOCKED** |
| Production invoke | **BLOCKED** (owner + guards) |

### MVP-2 — Publishing

| Item | Status |
|------|--------|
| Minimal renderer | **NOT IMPLEMENTED** |
| Preview / publish / temp public URL | **NOT IMPLEMENTED** |
| Static HTML/CSS/JS output hosting | **NOT IMPLEMENTED** |

---

## 6. Production Blockers

| # | Blocker | Severity | Owner decision? |
|---|---------|----------|-----------------|
| P1 | No production identity schema or approved public registration | **Critical** | Yes — gate before open registration |
| P2 | No production transactional mail (`mail.vividworks.my` + secrets) | **Critical** | Yes — provider + From + DNS |
| P3 | No SaaS application UI connected to `api.vividworks.my` | **Critical** | Yes — URLs, SPA host, Sanctum |
| P4 | I2 not implemented — no tenant/subscription/project | **Critical** | No — engineering |
| P5 | F1 still public invoke — violates D-GEN-AUTH / I3 | **High** | Yes — prod F1 exposure policy |
| P6 | W2 must stay OFF — async prod path incomplete | **High** | Yes — separate W2 approval |
| P7 | MVP-2 publishing absent — journey cannot complete | **Critical** | Roadmap |
| P8 | Uncommitted I1 reset + marketing integration not on `main` remote | **High** | Yes — commit/deploy approval |
| P9 | I2/I3 must **implement** owner-approved **D-TENANT-RES** and **D-PROJECT-COL** (decisions closed 30 Nov 2026; code not built) | **Medium** | No — engineering |
| P10 | Staging ≠ production proof for mail, DB, CORS, builds | **Process** | Production-first discipline |

---

## 7. Environment and Integration Dependencies

### Production (recommended pairing — **not applied** in this audit)

| Variable | Purpose | Documented target |
|----------|---------|-------------------|
| `APP_URL` | API origin, signed verify URLs | `https://api.vividworks.my` |
| `FRONTEND_URL` | Reset mail links, CORS | `https://vividworks.my` |
| `MAIL_MAILER` / `RESEND_API_KEY` / `MAIL_FROM_*` | I1 mail | Prod Resend domain (pending) |
| `VITE_LARAVEL_API_URL` | Marketing build → API | `https://api.vividworks.my` (`production-build.env.example`) |
| `VITE_SITE_URL` | SEO | `https://vividworks.my` |
| `VITE_SAAS_*` | Login/register CTAs | Empty — blocks journey |
| `SANCTUM_STATEFUL_DOMAINS` | SPA auth cookies | **NOT VERIFIED** defined |
| `DATABASE_URL` | Laravel ↔ Supabase prod | Secret — role/RLS **NOT VERIFIED** prod |

### Staging (support lane — do not copy to prod)

| Variable | Example |
|----------|---------|
| `APP_URL` | `https://api-staging.vividworks.my` |
| `FRONTEND_URL` | Must be **explicit** (default in code falls back to prod marketing) |
| `VITE_LARAVEL_API_URL` | Staging build: `https://api-staging.vividworks.my` |
| Mail | `mail.staging.vividworks.my` |

**Integration gaps:**

- Marketing Express `/api/*` ≠ Laravel `api.vividworks.my`.
- Password reset requires cross-origin CORS (`laravel/config/cors.php` — only forgot/reset paths).

---

## 8. Customer Journey Completion Matrix

Legend: **VERIFIED** | **PARTIALLY VERIFIED** | **NOT IMPLEMENTED** | **BLOCKED**

| Step | Marketing → SaaS | Status | Notes |
|------|------------------|--------|-------|
| 1. Marketing website | `vividworks.my` | **VERIFIED** | MKT-04 |
| 2. Early access / registration | CTA | **NOT IMPLEMENTED** | `/akan-datang` |
| 3. Register API | Laravel | **PARTIALLY VERIFIED** | Staging A4.64; prod **NOT VERIFIED** |
| 4. Email verification | Laravel + mail | **PARTIALLY VERIFIED** | Sent on staging; full click **NOT VERIFIED** |
| 5. Login | Laravel + SPA | **NOT IMPLEMENTED** | No SaaS UI |
| 6. Personal tenant | I2 | **NOT IMPLEMENTED** | |
| 7. Free subscription (`plan_code=free`) | I2 | **NOT IMPLEMENTED** | |
| 8. Project creation (`public_id` UUID public; internal `project_id` string per D-PID-FMT) | I2 | **NOT IMPLEMENTED** | **D-PROJECT-COL** owner approved 30 Nov 2026 |
| 9. AI generation | F1 + auth | **PARTIALLY VERIFIED** | Staging only; unauthenticated route |
| 10. SiteSpec persistence | F1 | **PARTIALLY VERIFIED** | Staging tests |
| 11. n8n W1/W2 | Async | **BLOCKED** W2 | W1 live; product path expects W2 **OFF** |
| 12. Preview website | MVP-2 | **NOT IMPLEMENTED** | |
| 13. Publish public URL | MVP-2 | **NOT IMPLEMENTED** | |

---

## 9. MVP-1 Completion Assessment

**Working definition (from owner Project Completion Roadmap 2026-11-30 — reference doc outside this working tree; not reproduced here):** Customer can register on production, verify email, log in, obtain personal tenant + free entitlement, create a project, and run at least one authorized AI generation with SiteSpec stored.

| Criterion | Assessment |
|-----------|--------------|
| Scope clarity | **PARTIALLY VERIFIED** | I0 + WORKFLOW + foundation audits |
| Marketing live | **VERIFIED** | MKT-04 |
| Production identity | **NOT IMPLEMENTED** on prod |
| I2 onboarding | **NOT IMPLEMENTED** |
| Guarded F1 on prod | **NOT IMPLEMENTED** |
| End-to-end prod test | **NOT VERIFIED** |

**MVP-1 completion:** **~15–20%** (marketing + backend fragments; no connected prod customer path).

---

## 10. MVP-2 Completion Assessment

**Working definition:** Minimal renderer, preview, publish, temporary public URL, static HTML/CSS/JS, publicly reachable site (GrapesJS/custom domains out of critical path).

| Criterion | Assessment |
|-----------|--------------|
| Renderer / publish code in repo | **NOT IMPLEMENTED** |
| Hosting model for customer sites | **NOT IMPLEMENTED** |
| Public URL strategy | **NOT VERIFIED** |

**MVP-2 completion:** **0%** in this repository scope.

---

## 11. Recommended Implementation Sequence (Production-First)

Each item: **Goal** | **Depends on** | **Expected outcome** | **Acceptance** | **Owner decision?**

### Phase 0 — Release hygiene (immediate)

1. **Merge approved I1 + reset URL work to tracked branch**  
   - **Depends:** Guru/Khairul review of uncommitted diff  
   - **Outcome:** Single releasable artifact on `main`/release branch  
   - **Acceptance:** CI green; no secret in git  
   - **Owner:** Yes (approval)

2. **Record owner decisions in I0 supplement (docs only)** — **D-PROJECT-COL** and **D-TENANT-RES** approved 30 Nov 2026 (this audit Appendix E); **I0 Decision Record file unchanged in this task**  

### Phase 1 — MVP-1 (production lane)

3. **Production I1 deploy gate**  
   - Migrate prod DB identity tables; deploy Laravel with I1 only  
   - **Depends:** Prod backup; Resend prod domain; `APP_URL`/`FRONTEND_URL`  
   - **Acceptance:** Owner test inbox: register → verify click → login token — on **production**  
   - **Owner:** Yes (explicit prod registration approval)

4. **Production mail + marketing integration**  
   - `VITE_LARAVEL_API_URL`, deploy marketing with `/reset-password`  
   - **Acceptance:** Forgot/reset E2E on prod stack (test inbox)  
   - **Owner:** Yes

5. **I2 tenant + subscription + projects**  
   - Migrations, post-verify project create  
   - **Acceptance:** PHPUnit + prod smoke: verified user → tenant → `plan_code=free` → project row  
   - **Owner:** No — implement per approved **D-TENANT-RES** (Appendix E)

6. **I3 F1 guards**  
   - `auth:sanctum`, `verified`, ownership  
   - **Acceptance:** Unverified/unauth → 403; F1 regression green  
   - **Owner:** Prod F1 exposure

7. **SaaS UI MVP (minimal)**  
   - Replace `/akan-datang` for register/login/dashboard stub  
   - **Acceptance:** Journey steps 2–9 without staging-only hacks  
   - **Owner:** SPA host + Sanctum domains

8. **W2** — **Do not schedule** until separate owner approval (remain **OFF**). Use W1/sync or controlled staging only until then.

### Phase 2 — MVP-2

9. **Renderer + preview + publish + public URL**  
   - **Depends:** MVP-1 SiteSpec in DB  
   - **Acceptance:** Published URL HTTP 200, static assets, no internal `project_id` in URL (per target security model)  
   - **Owner:** Hosting pattern

---

## 12. Risks and Owner Decisions Required

| ID | Risk / decision | Status |
|----|-----------------|--------|
| R1 | Default `FRONTEND_URL=https://vividworks.my` in `config/app.php` misaligns staging mail | Document explicit staging env |
| R2 | Prod marketing build without `VITE_LARAVEL_API_URL` breaks reset UI | Build-time check |
| R3 | F1 public on staging/prod until I3 | Data/abuse risk |
| R4 | RLS on F1 tables (staging: enabled, zero policies) | Confirm app DB role prod |
| R5 | W2 publication | **BLOCKED** — separate approval |
| D-TENANT-RES | Tenant context | **OWNER APPROVED — 30 Nov 2026** (Appendix E). **Implementation:** **NOT IMPLEMENTED** |
| D-PROJECT-COL | `project_id` (internal string, F1-compatible) + `public_id` (UUID, public URLs) | **OWNER APPROVED — 30 Nov 2026** (Appendix E). **Implementation:** **NOT IMPLEMENTED** |
| D-PROJECT-COL vs I0 table | I0 Decision Record (27 Nov) still lists both as OPEN | **Superseded for product direction** by owner approval recorded in this audit until I0 doc is formally amended |
| Marketing prod tag | `marketing-prod/v2026.11.30.1` | **Owner-reported** (Khairul / MKT-04); repo closure file still `v2026.11.29.1` — **not re-verified** here |
| D-PROD-APP-URL | Canonical prod API URL | Candidate `api.vividworks.my` |
| Public registration on prod | Not authorized in this audit |

---

## 13. Proposed Next Milestone

**Status:** **COMPLETE** (7 Dec 2026) — [I1-A6-PRODUCTION-EXECUTION-2026-12-07.md](foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md).

**Milestone P0 — “Production I1 closed on `api.vividworks.my`”** (delivered)

- **In scope (done):** Prod migrations (identity); prod Resend; owner test inbox (register, verify, login, forgot/reset); marketing deploy with `VITE_LARAVEL_API_URL`; **no** public marketing registration CTA (still requires explicit second gate).
- **Out of scope (unchanged):** I2, I3, W2, MVP-2, public F1.
- **Next suggested milestone:** I2 onboarding or I3 F1 auth guards per [PROJECT-COMPLETION-ROADMAP-2026-11-30.md](PROJECT-COMPLETION-ROADMAP-2026-11-30.md) — separate owner gate before prod migrate.

---

## Appendix A — I1 code inventory (repository)

| Route | Controller | Tests |
|-------|-------------|-------|
| `POST /api/register` | `RegisterController` | I1IdentityTest |
| `POST /api/login` | `LoginController` | I1IdentityTest |
| `POST /api/logout` | `LogoutController` | — |
| `GET /api/email/verify/{id}/{hash}` | `VerifyEmailController` | I1IdentityTest |
| `POST /api/email/verification-notification` | `ResendVerificationController` | — |
| `POST /api/forgot-password` | `ForgotPasswordController` | I1PasswordResetTest |
| `POST /api/reset-password` | `ResetPasswordController` | I1PasswordResetTest |

**Evidence:** `laravel/routes/api.php`, `laravel/tests/Feature/Auth/*`.

---

## Appendix B — F1 / project ID (audit scope E)

Per foundation architecture and F1 today, generation rows use string **`project_id`** (≤64, global uniqueness) in `generations.project_id`.

**Owner-approved model (D-PROJECT-COL — 30 Nov 2026):**

- **`project_id`** — internal primary key; **string** format compatible with F1 and **D-PID-FMT** / **D-PID-GLOBAL** (not an integer; does not replace existing F1 string semantics).
- **`public_id`** — UUID for public reference.
- **Public URLs** use **`public_id` only**; internal **`project_id` must not appear** in public URLs.
- **Project ownership validation** required on access paths (with **D-TENANT-RES**).

**Repo reality:** `projects` table and ownership middleware **NOT IMPLEMENTED**. I0 file (27 Nov) still shows D-PROJECT-COL as OPEN until a formal I0 amendment lands in repo.

---

## Appendix C — Files read (representative)

- `docs/foundation-identity/I0-DECISION-RECORD-2026-11-27.md`
- `docs/FOUNDATION-IDENTITY-AUDIT-2026-11-25.md`
- `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md`
- `docs/PROJECT-AUDIT-2026-11-24.md`
- `docs/marketing/MKT-04-CLOSURE-COMPLETE-2026-11-30.md`
- `docs/marketing/MKT-04-GURU-AUDIT-HANDOFF-2026-11-29.md`
- `docs/production/A4.31-A4.34-health-activation-handoff-2026-11-27.md`
- `docs/foundation-identity/A4.46` through `A4.64` (selected)
- `laravel/routes/api.php`, migrations, auth controllers
- `src/routes/AppRoutes.tsx`, `.github/workflows/*`
- `deploy/production/production-build.env.example`

**Report produced:** `docs/PRODUCTION-READINESS-AUDIT-2026-11-30.md` (this file).

---

## Appendix D — Audit integrity

| Check | Result |
|-------|--------|
| `git diff --check` (before/after report) | **No conflict markers** |
| Application code/config changed by documentation correction | **No** |
| `git status` after doc correction | Only `docs/PRODUCTION-READINESS-AUDIT-2026-11-30.md` modified (plus pre-existing uncommitted I1 work) |
| Branch | `main` |

---

## Appendix E — Owner decisions (30 November 2026)

Recorded for audit alignment. **These decisions do not change technical verification status** elsewhere in this report (e.g. I2 **NOT IMPLEMENTED**, production I1 **NOT VERIFIED**).

### D-TENANT-RES — OWNER APPROVED

| Rule | Baseline |
|------|----------|
| Authority | Authenticated **user session on server** (not client header as source of truth) |
| MVP tenancy | **One personal tenant** per user |
| Project access | Must validate **tenant ownership** |
| `X-Tenant-ID` | **Must not** be authoritative; browser/client header is not trusted for authorization |
| Deferred | Tenant switching, team membership, subdomain-based tenant resolution |

### D-PROJECT-COL — OWNER APPROVED

| Field | Baseline |
|-------|----------|
| `project_id` | **Internal** primary key; **string** compatible with F1 and **D-PID-FMT** / **D-PID-GLOBAL** |
| `public_id` | **UUID** for public reference |
| Public URLs | Use **`public_id`** only; **do not** expose internal `project_id` |
| Authorization | **Project ownership validation** (with tenant rules above) |

**Source:** Khairul owner direction, 30 November 2026 (documentation correction to this audit). Formal I0 Decision Record update in repo may follow separately.

**STOP** — Awaiting Guru review and Khairul approval before any implementation phase or commit.