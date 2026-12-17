# GOSME ACC — Phase K External `ADMIN_TOKEN` Consumer Inventory

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Baseline** | Master Design Record v1.2 (immutable) |
| **Legacy endpoints** | L1 `GET /api/inquiries`, L2 `PUT /api/billing/sandbox-catalog/grow-monthly` |
| **Method** | Repository deployment/ops reference scan — **no** staging/production runtime access |
| **E4 addendum** | `GOSME-PHASE-K-MANUAL-SCRIPTS-OPERATOR-WORKFLOWS-VERIFICATION-v1.0.md` (2026-12-16, repo read-only) |
| **E5 addendum** | `GOSME-PHASE-K-SCHEDULED-JOBS-DEPLOYED-AUTOMATION-VERIFICATION-v1.0.md` (2026-12-16, preview/vm100/Traefik partial) |
| **E6 addendum** | `GOSME-PHASE-K-TERMIUS-OPERATOR-WORKFLOW-VERIFICATION-v1.0.md` (2026-12-16, repo + acknowledgement pending) |

---

## 1. Classification rules

| Label | Meaning |
|-------|---------|
| **VERIFIED** | Evidence in repository or documented ops report confirms code path, config name, or documented operator procedure |
| **PARTIALLY VERIFIED** | Repo proves capability; live use on a specific host **not** confirmed |
| **NOT VERIFIED** | Plausible consumer; no confirming evidence in repo for current runtime |
| **NOT APPLICABLE** | Cannot call legacy `ADMIN_TOKEN` routes |

Do **not** interpret empty inventory as “no external consumers.”

---

## 2. Routing and environment dependencies (repository evidence)

### 2.1 Two API stacks for `/api/inquiries`

| Stack | Entry | Inquiries implementation | `ADMIN_TOKEN` env | Classification |
|-------|--------|---------------------------|-------------------|----------------|
| **Express (Node)** | `npm start` → `server/index.js`; `npm run dev` → `scripts/dev.mjs` spawns same on `PORT`/`API_PORT` **8787** | `GET /api/inquiries` reads `store.list()` (file or postgres) | `process.env.ADMIN_TOKEN` | **VERIFIED** (code) |
| **Laravel** | `laravel/routes/api.php` → `InquiryController` | `InquiryAdminService::listForLegacyToken()` | `ADMIN_TOKEN` → `config('services.<vm100-deploy-ssh-user>.token')` | **VERIFIED** (code) |

**Overlap risk:** Same path and auth pattern, **different processes and data stores**. A consumer hitting `https://preview.vividworks.my/api/inquiries` may reach **Express**; `https://api-staging.vividworks.my/api/inquiries` reaches **Laravel** if routed to Coolify Laravel app.

### 2.2 Preview marketing (Coolify / VPS)

| Reference | Finding | Classification |
|-----------|---------|----------------|
| `.github/workflows/preview-deploy.yml` | Deploy tar to `51.79.159.241` via `deploy/preview/vividpreview-deploy.sh` | **VERIFIED** (deploy path) |
| `deploy/preview/vividpreview-deploy.sh` | Container `vividpreview-site`; health `fetch` to Node `/api/health` on container PORT | **VERIFIED** (Express-shaped runtime) |
| `deploy/preview/traefik-preview.vividworks.my.yaml` | Legacy route to `http://10.0.1.1:8787` | **PARTIALLY VERIFIED** (may be superseded by Docker labels per script comment) |
| `docs/marketing/MKT-01` | Historical note: no `ADMIN_TOKEN` on some instances — file storage | **PARTIALLY VERIFIED** (date-stamped doc; re-check live env) |

Whether preview sets `ADMIN_TOKEN` today: **NOT VERIFIED** (env not in git).

### 2.3 Staging / production Laravel API

| Reference | Finding | Classification |
|-----------|---------|----------------|
| `docs/foundation-identity/I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md` | Coolify app `cuasxybecmgbxocno5unto0x`; staging API host `api-staging.vividworks.my` | **VERIFIED** (doc) |
| `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | L2 documented for staging operators: bearer “inquiries API bearer token” for catalog upsert | **VERIFIED** (procedure doc; **live token use NOT VERIFIED**) |
| `laravel-docker-ghcr.yml` / Laravel deploy | API image deploy path separate from marketing tar | **VERIFIED** (workflows exist) |
| vm100 production API (GOSME deploy scripts) | Docker image deploy per `AGENTS.md` — Laravel `/api/*` | **PARTIALLY VERIFIED** (docs; env keys **NOT VERIFIED**) |

### 2.4 L2 sandbox catalog (Laravel only in repo)

Express `server/index.js` has **no** L2 route. **VERIFIED** — L2 consumers must target Laravel hosts (`api-staging`, production API), not marketing Express.

### 2.5 CI/CD

| Workflow | `ADMIN_TOKEN` in workflow | Classification |
|----------|---------------------------|----------------|
| `.github/workflows/*` | **No matches** in YAML (2026-12-16 grep) | **VERIFIED** absent from CI definitions |
| GitHub Actions calling live API with secrets | — | **NOT VERIFIED** (secrets not visible in repo) |

### 2.6 Platform <vm100-deploy-ssh-user> (non-legacy)

| Consumer | Auth | Classification |
|----------|------|----------------|
| `<vm100-deploy-ssh-user>/` SPA | Sanctum platform token only | **VERIFIED** — **NOT APPLICABLE** to `ADMIN_TOKEN` |

---

## 3. Consumer register

| ID | Application / host | Endpoint | Auth | Repo / doc evidence | Operational status | Last verified | Migration | Owner confirm | Classification |
|----|-------------------|----------|------|---------------------|-------------------|---------------|-----------|---------------|----------------|
| **R-01** | Local dev marketing | L1 | `ADMIN_TOKEN` + Express | `scripts/dev.mjs`, `server/index.js` | Dev-only if used | 2026-12-16 | MIGRATE to platform when dev uses Laravel | ☐ | **VERIFIED** (code) |
| **R-02** | PHPUnit | L1, L2 | Test bearer | `InquiryApiTest.php`, `BillingSandboxCatalogTokenTest.php` | Test | 2026-12-16 | Update tests post-migration | ☐ | **VERIFIED** |
| **R-03** | Platform PHPUnit | L1 legacy path | Test bearer | `PlatformAdminInquiriesTest` legacy tests | Test | 2026-12-16 | Dual-path during coexistence | ☐ | **VERIFIED** |
| **R-04** | Preview `vividpreview-site` | L1 (if token set) | Express `ADMIN_TOKEN` | `vividpreview-deploy.sh`, `server/index.js` | **UNKNOWN** | — | TBD | ☐ | **PARTIALLY VERIFIED** |
| **R-05** | Marketing prod candidate / `vividworks-prod-site` | L1 (optional) | Express | MKT-03: `ADMIN_TOKEN` optional; volume file inquiries | **UNKNOWN** | — | TBD | ☐ | **PARTIALLY VERIFIED** |
| **R-06** | Staging Laravel `api-staging.vividworks.my` | L1, L2 | Laravel bearer | Routes in `api.php`; I3 staging acceptance | **UNKNOWN** | — | MIGRATE per matrix | ☐ | **PARTIALLY VERIFIED** |
| **R-07** | Production Laravel API (vm100 / GOSME) | L1, L2 | Laravel bearer | Ops docs, `deploy-prod` patterns in `AGENTS.md` | **NOT VERIFIED** | — | MIGRATE | ☐ | **NOT VERIFIED** |
| **R-08** | Operator M3 runbook | L2 | Bearer per runbook | `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` (E4-07) | **UNKNOWN** | 2026-12-16 (E4) | Platform billing API | ☐ | **DOCUMENTATION ONLY** (E4); live use **NOT VERIFIED** |
| **R-09** | Human / README | L1 | Bearer | `README.md` curl (E4-06) | **UNKNOWN** | 2026-12-16 (E4) | TBD; note preview host vs `api-staging` | ☐ | **DOCUMENTATION ONLY** (E4); ops **NOT VERIFIED** |
| **R-10** | Termius / R10 runbook | (env) | Name in template | `A4.5-termius-env-creation-R10.md` (E4/E6); no L1/L2 in Termius blocks | **UNKNOWN** | 2026-12-16 (E6) | TBD | ☐ | **DOCUMENTATION ONLY** (repo); device sync **OWNER ACKNOWLEDGEMENT PENDING** |
| **R-11** | Production deploy script | (env bundle) | Key in `append_runtime_env_flags` | `vividworks-prod-deploy.sh` (E4-03) | **UNKNOWN** | 2026-12-16 (E4) | TBD | ☐ | **VERIFIED** (script); **NOT VERIFIED** (who/when deploy) |
| **R-12** | R8 rollback assessment | (reference) | Key name | `A4.5-R8-rollback-assessment.sh` | **UNKNOWN** | — | TBD | ☐ | **VERIFIED** (name only) |
| **R-13** | Coolify Laravel staging app | L1/L2 if env set | Laravel | Coolify UUID in I3 doc | **NOT VERIFIED** | — | MIGRATE | ☐ | **NOT VERIFIED** (env) |
| **R-14** | Owner laptop / manual curl | L1/L2 | Bearer | E6: no sanitized owner evidence | **UNKNOWN** | 2026-12-16 (E6) | TBD | ☐ | **OWNER ACKNOWLEDGEMENT PENDING** — treat as possible consumer |
| **R-15** | Scheduled jobs / n8n | L1/L2 | Bearer | E5 unchanged; E6 §5 — n8n export + GH secrets **UNRESOLVED** | **UNKNOWN** | 2026-12-16 (E5/E6) | Close E5 items §5 in E6 doc | ☐ | **PARTIALLY VERIFIED** — no confirmed L1/L2 scheduler |

---

## 4. Coolify / preview checklist (owner execution)

Use when filling R-04, R-06, R-13. **Not executed in this task.**

| Step | Action | Record result |
|------|--------|---------------|
| C1 | List Coolify apps on preview VPS (`51.79.159.241`) and note which serve `preview.vividworks.my` vs API hosts | |
| C2 | For each app, note presence of env keys `ADMIN_TOKEN`, `PLATFORM_ADMIN_ENABLED` (names only — no values in ticket) | |
| C3 | Identify process type: Node (`server/index.js`) vs `Dockerfile.laravel` image | |
| C4 | For Laravel staging app `cuasxybecmgbxocno5unto0x`, confirm `api-staging.vividworks.my` routes to it | |
| C5 | Document whether inquiries data for marketing is **file volume** vs **Postgres** (affects L1 target) | |

---

## 5. Summary

| Metric | Count |
|--------|-------|
| Legacy routes in Laravel | **2** (**VERIFIED**) |
| Express L1 only | **1** route (**VERIFIED**) |
| Consumers **VERIFIED** in repo (code/tests/docs) | **R-01–R-03, R-08–R-12** |
| Consumers **PARTIALLY VERIFIED** (host/stack inference) | **R-04–R-06** |
| Consumers **NOT VERIFIED** (must assume possible) | **R-07, R-13–R-15** |

**Phase K:** External inventory preparation complete; **E4–E6** recorded; **E6 owner acknowledgement pending** (§2); **owner confirmation** of rows R-04–R-15 still required for K-Gate 1.

---

## 6. References (files inspected)

`server/index.js`, `scripts/dev.mjs`, `package.json`, `laravel/routes/api.php`, `laravel/config/services.php`, `deploy/preview/vividpreview-deploy.sh`, `.github/workflows/preview-deploy.yml`, `deploy/production/vividworks-prod-deploy.sh`, `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md`, `docs/marketing/MKT-03-*.md`, `docs/foundation-identity/I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md`, `README.md`, `docs/runbooks/A4.5-*.md`, `docs/infrastructure/n8n/*.workflow.ts`, `GOSME-PHASE-K-MANUAL-SCRIPTS-OPERATOR-WORKFLOWS-VERIFICATION-v1.0.md`, `GOSME-PHASE-K-SCHEDULED-JOBS-DEPLOYED-AUTOMATION-VERIFICATION-v1.0.md`, `GOSME-PHASE-K-TERMIUS-OPERATOR-WORKFLOW-VERIFICATION-v1.0.md`, prior `GOSME-PHASE-K-REPOSITORY-READINESS-WORKSTREAMS-v1.0.md`.