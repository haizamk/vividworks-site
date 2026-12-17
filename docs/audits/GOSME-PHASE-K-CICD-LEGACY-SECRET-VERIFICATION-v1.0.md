# GOSME ACC — Phase K CI/CD Legacy Secret Verification (E9)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E9** CI/CD & GitHub Actions |
| **Related** | E5 `GOSME-PHASE-K-SCHEDULED-JOBS-DEPLOYED-AUTOMATION-VERIFICATION-v1.0.md`, E8 internal consumers, E7 API compatibility |
| **Method** | Read-only YAML/script/Dockerfile review; GitHub API workflow run metadata (`haizamk/vividworks-site` mirror) |
| **E9 status** | **COMPLETE** (repository + partial GH history); org/undeclared secrets **NOT VERIFIED** |
| **Migration** | **Not authorized** |

**Discovery timestamp (UTC):** 2026-12-16.

---

## 1. Executive summary

| Question | Answer |
|----------|--------|
| Do **GitHub workflows** reference `ADMIN_TOKEN` or `VIVIDWORKS_ADMIN_TOKEN`? | **No** — zero matches in `.github/workflows/` |
| Do workflows **curl L1/L2** or call legacy APIs? | **No** |
| Do workflows run **legacy Laravel PHPUnit** (`InquiryApiTest`, `BillingSandboxCatalogTokenTest`)? | **No** — `renderer-verify` runs a **subset** of SiteRender/ProjectProfile tests only |
| Can CI **inject** legacy token at deploy time via Actions? | **Preview deploy:** **No** (Express only, no `ADMIN_TOKEN` in script). **Marketing prod deploy:** **No** from Actions env; host `production-build.env` **may** set `ADMIN_TOKEN` for Express container (**R-05**, **R-11**) — **NOT VERIFIED** live |
| Is `ADMIN_TOKEN` in Laravel **GHCR** image build? | **No** in `Dockerfile.laravel` / `laravel-docker-ghcr.yml` |
| GitHub **secret names** beyond YAML refs? | **NOT VERIFIED** (API cannot list secret store) |

**Conclusion:** CI/CD is **INACTIVE** as an automated **consumer** of L1/L2. Residual risk is **host-side** env files used by deploy scripts (outside Actions secrets) and **undeclared** org/repo secrets — owner confirmation **PENDING**.

---

## 2. Workflow inventory

| # | File | Workflow name | Triggers | Jobs | Stack | L1/L2 | Legacy cred in YAML | Modifies production |
|---|------|---------------|----------|------|-------|-------|---------------------|---------------------|
| W1 | `marketing-verify.yml` | Marketing verify | PR `main`; push `main`, `cursor/**`; `workflow_dispatch` | `verify` | Node marketing | **No** | **No** | **No** |
| W2 | `preview-deploy.yml` | Deploy preview | push `main`; `workflow_dispatch` | `deploy` | Express preview | **No** | **No** | **Yes** — redeploys `preview.vividworks.my` (E2) |
| W3 | `production-deploy.yml` | Deploy marketing production (tagged) | `workflow_dispatch` only | `deploy` | Express marketing prod | **No** | **No** | **Yes** — candidate/apex marketing on `51.79.159.241` |
| W4 | `laravel-docker-ghcr.yml` | Laravel API image (GHCR) | push `main` (paths: `laravel/**`, `Dockerfile.laravel`, …); `workflow_dispatch` | `build-push` | Laravel image | **No** | **No** | **No** — pushes GHCR image only |
| W5 | `renderer-verify.yml` | Renderer verify | PR/push path filters; `workflow_dispatch` | `renderer-package`, `laravel-integration`, `docker-laravel-image` | Renderer + partial PHPUnit | **No** | **No** | **No** |
| W6 | `gosme-worker-verify.yml` | Gosme worker verify | PR/push path `workers/gosme-site-delivery/**` | `verify` | Cloudflare worker | **No** | **No** | **No** |

**Note:** Canonical development remote is **Origin** `khairul-haizam/vividworks-site`; workflow history below is from the **public GitHub mirror** `haizamk/vividworks-site` (same YAML when synced).

---

## 3. Legacy credential reference matrix

### 3.1 `.github/workflows` — explicit searches

| Pattern | Matches in workflows |
|---------|-------------------|
| `ADMIN_TOKEN` | **0** |
| `VIVIDWORKS_ADMIN_TOKEN` | **0** |
| `/api/inquiries` | **0** |
| `sandbox-catalog/grow-monthly` | **0** |
| `curl` + legacy paths | **0** |
| `php artisan test` | **0** |
| `php artisan migrate` | **0** |
| `secrets.ADMIN` / `secrets.*TOKEN*` (legacy) | **0** |

### 3.2 Secret references in YAML (names only)

| Secret | Workflow file | Line(s) | Purpose | Legacy L1/L2? |
|--------|---------------|---------|---------|--------------|
| `secrets.GITHUB_TOKEN` | `laravel-docker-ghcr.yml` | 29 | GHCR login | **No** |
| `secrets.VIVIDPREVIEW_SSH_KEY` | `preview-deploy.yml` | 21 | SSH to `51.79.159.241` | **No** (deploy transport) |
| `secrets.VIVIDPREVIEW_SSH_KEY` | `production-deploy.yml` | 103 | Same host SSH | **No** |
| `secrets.MARKETING_VITE_CONTACT_EMAIL` | `production-deploy.yml` | 111 | Vite build arg | **No** |

### 3.3 Deployment & build scripts (outside Actions)

| File | Line(s) | `ADMIN_TOKEN` | Mechanism | Legacy activation |
|------|---------|---------------|-----------|-------------------|
| `deploy/production/vividworks-prod-deploy.sh` | 54–63, 227–234 | **Key name** in `append_runtime_env_flags` | If set in shell/env after `load_production_build_env`, passes `-e ADMIN_TOKEN=…` to **Express** container | **Enables** Express L1 on marketing container (**R-05**); GH Actions does **not** pass it (lines 116–146 `production-deploy.yml`) |
| `deploy/preview/vividpreview-deploy.sh` | 80–103 | **Absent** | Only `NODE_ENV`, `PORT` | **Cannot** enable L1 via preview deploy script |
| `deploy/production/production-build.env.example` | 20 | Comment `# ADMIN_TOKEN=` | Host file template | **DOCUMENTATION ONLY** |
| `laravel/phpunit.xml` | 32 | Test env (local/CI if used) | Not referenced by GH workflows | **R-02** local only |
| `Dockerfile` (marketing) | — | **Absent** | Build-time | **No** |
| `Dockerfile.laravel` | — | **Absent** | Build-time | **No** |
| `deploy/prod-api-laravel-docker/*` | — | **Absent** in grep | vm100 Laravel compose path | Laravel L1/L2 use **host `.env`**, not GH Actions (E3) |

### 3.4 Coolify

No Coolify pipeline YAML in `.github/`. Preview/prod marketing use **Traefik Docker labels** on VPS (`coolify` network). Staging Laravel API env is **Coolify UI** — **NOT VERIFIED** in E9 (E1/E5 **O3**).

---

## 4. GitHub secret visibility and limitations

| Capability | Result |
|------------|--------|
| Enumerate `secrets.*` in committed workflow YAML | **3** distinct names (§3.2) |
| List all repository secrets via API | **NOT AVAILABLE** to this integration — values and undeclared names **unknown** |
| Organization / environment secrets | **NOT VERIFIED** |
| `CURATED_API_KEY` | Used in **`.cursor/mcp.json`** (dashboard interpolation), **not** in GitHub Actions YAML |

**Owner acknowledgement — PENDING**

| # | Confirm (yes/no/names only) |
|---|---------------------------|
| O-S1 | No repository secret named `ADMIN_TOKEN`, `VIVIDWORKS_ADMIN_TOKEN`, or legacy bearer for L1/L2 |
| O-S2 | No organization or environment secret injected into Actions at runtime for legacy APIs |
| O-S3 | `VIVIDPREVIEW_SSH_KEY` scope is SSH deploy only (no remote `curl` L1/L2 in hook scripts on host) |

Absence of YAML references **does not** prove absence of undeclared secrets.

---

## 5. Deployment environment propagation analysis

```mermaid
flowchart LR
  subgraph actions [GitHub Actions]
    MV[marketing-verify]
    PD[preview-deploy]
    PROD[production-deploy]
    GHCR[laravel-docker-ghcr]
    RV[renderer-verify]
  end
  subgraph vps [51.79.159.241]
    EXP_P[Express vividpreview-site]
    EXP_M[Express vividworks-prod-site]
  end
  subgraph vm100 [vm100]
    LAR[Docker vividworks-laravel-production]
  end
  PD -->|tarball SSH no ADMIN_TOKEN| EXP_P
  PROD -->|VITE_* secrets only| EXP_M
  PROD -.->|optional host production-build.env| EXP_M
  GHCR -->|image| LAR
  LAR -.->|ADMIN_TOKEN in Coolify or compose env E3| LAR
```

| Path | Preview | Production marketing | Laravel API |
|------|---------|-------------------|-------------|
| **GH Actions injects `ADMIN_TOKEN`** | **No** | **No** | **No** |
| **Script can pass `ADMIN_TOKEN`** | **No** (`vividpreview-deploy.sh`) | **Yes, if host env set** (`vividworks-prod-deploy.sh`) | **No** in GH path; vm100 `.env` separate |
| **Legacy routes** | Express L1 if token in container | Express L1 optional | Laravel L1/L2 if token in `.env` (E3 prod token empty) |
| **Cross-ref** | **R-04**, E2 | **R-05**, **R-11**, E4 | **R-07**, E3 |

Deploy scripts were **not executed** in E9.

---

## 6. Workflow run history (sample)

Source: GitHub API, read-only. Dates UTC.

### 6.1 Marketing verify (`marketing-verify.yml`)

| Run ID | # | Branch | SHA (short) | Event | Conclusion | Date | Tests (workflow design) |
|--------|---|--------|-------------|-------|------------|------|-------------------------|
| 49548548034 | 130 | `main` | `297a86ad` | push | success | 2025-12-15 | `npm test`, typecheck, `test-mkt03r.sh` |
| 49465465266 | 129 | `main` | `a21af27b` | push | success | 2025-12-15 | same |
| 49272935855 | 127 | `main` | `bfbad39e` | push | **failure** | 2025-12-14 | same |

**Legacy PHPUnit:** not in workflow.

### 6.2 Deploy preview (`preview-deploy.yml`)

| Run ID | # | SHA (short) | Conclusion | Date | Deploy outcome |
|--------|---|-------------|------------|------|----------------|
| 49548548300 | 107 | `297a86ad` | success | 2025-12-15 | Preview Express redeploy |
| 49465465268 | 106 | `a21af27b` | success | 2025-12-15 | same |

### 6.3 Laravel API image GHCR (`laravel-docker-ghcr.yml`)

| Run ID | # | Event | Conclusion | Date |
|--------|---|-------|------------|------|
| 49465465374 | 3 | push | success | 2025-12-15 |
| 49234691306 | 2 | workflow_dispatch | success | 2025-12-14 |
| 49234253920 | 1 | workflow_dispatch | failure | 2025-12-14 |

### 6.4 Renderer verify (`renderer-verify.yml`)

| Run ID | # | Conclusion | Date | PHPUnit scope (excludes L1/L2) |
|--------|---|------------|------|--------------------------------|
| 48827003698 | 10 | success | 2025-12-11 | SiteRenderIntegration, ProjectProfile*, golden fixtures |
| 48813675017 | 9 | success | 2025-12-11 | same |

**Origin-only runs:** If mirror lags Origin `main`, latest Phase K commits may not appear in the table above.

---

## 7. CI test coverage mapping

| Test area | Runs in GitHub Actions? | Workflow | Evidence for E8-I10 / R-02 / R-03 |
|-----------|-------------------------|----------|-------------------------------------|
| **Legacy L1** `InquiryApiTest` | **No** | — | **Gap** — only local/`composer test` / agent VM |
| **Legacy L2** `BillingSandboxCatalogTokenTest` | **No** | — | **Gap** |
| **Platform inquiries/billing** (`tests/Feature/Platform/*`) | **No** | — | **Gap** for ACC regression in CI |
| **SiteRender / ProjectProfile** | **Yes** (path-filtered) | W5 | Partial Laravel regression only |
| **Marketing Node unit tests** | **Yes** | W1 | Not legacy API |
| **Admin SPA Vitest** | **No** | — | **Gap** — `<vm100-deploy-ssh-user>/` not in workflows |
| **Typecheck / marketing build** | **Yes** (typecheck + harness) | W1 | No L1/L2 |
| **Production `npm run build`** | Indirect via `test-mkt03r.sh` mocked harness | W1 | Deploy script smoke, not L1 |

**Assessment:** GitHub Actions **does not** provide reliable CI evidence for **R-02** / **E8-I10** legacy contract tests. K-Gate 1 should treat **local/Origin agent** runs (per AGENTS.md `npm test`, Laravel PHPUnit) as separate from GH until a workflow is added (out of scope E9).

---

## 8. Cross-reference to R-01–R-15 and E1–E8

| Row / report | E9 finding |
|--------------|------------|
| **R-02** PHPUnit | **Not** exercised in GH Actions; remains **ACTIVE** only when PHPUnit run locally/elsewhere |
| **R-03** Platform tests | Same gap |
| **R-04** Preview Express | **W2** deploys stack; does **not** set `ADMIN_TOKEN` in script — aligns with E2 (no token) |
| **R-05** Marketing prod | **W3** + `vividworks-prod-deploy.sh` **can** enable Express L1 if host env sets token — Actions alone **do not** |
| **R-07** Prod Laravel | **W4** builds image without token; runtime env **outside** Actions (E3) |
| **R-11** Deploy script | Confirmed **R-11** mechanism; GH does not invoke token secret |
| **R-15** n8n / schedulers | E5 unchanged; E9 adds **no** GH cron for L1/L2 |
| **E5** | Confirms no L1/L2 in vm100/preview **cron**; E9 confirms same for **Actions** |
| **E8** | No CI runner as internal PHP caller; test HTTP only when PHPUnit run **off** GH |
| **E7** | CI does not validate compatibility matrix |

**R-01–R-15 operational statuses unchanged.**

---

## 9. Outstanding owner confirmations

| ID | Item | Status |
|----|------|--------|
| O-S1–O-S3 | GitHub secret store (§4) | **PENDING** |
| O-H1 | Contents of host `production-build.env` / preview env — is `ADMIN_TOKEN` set? | **PENDING** (E2/E4) |
| O-H2 | Coolify staging Laravel env keys (no `ADMIN_TOKEN` in git) | **PENDING** (E1 **O3**) |
| O-C1 | Whether Origin private repo adds workflows/secrets not mirrored to `haizamk` | **PENDING** if forks differ |

---

## 10. Recommended E10 next step

Per gate-prep **E10** — **Deploy scripts** (`vividworks-prod-deploy.sh`, who runs, deploy logs):

1. Read-only review of **execution evidence**: last marketing prod `workflow_dispatch` logs (SSH step only — no secrets), deploy-user history on VPS, labels on running containers (`docker inspect` Env key **names** only).
2. Document **who** may run `~/bin/vividworks-prod-deploy` vs vm100 `deploy-prod-api-docker-image.sh`.
3. Deliverable: `GOSME-PHASE-K-DEPLOY-SCRIPT-OPERATOR-VERIFICATION-v1.0.md`.
4. Close **R-11** owner confirmation and **O-H1** with attestation (names/dates, no values).

Optional follow-up (separate authorized change): add a GH job for `InquiryApiTest` + `BillingSandboxCatalogTokenTest` + `PlatformAdminInquiriesTest` — **not** part of E9.

---

## 11. Verification limitations

- No workflow dispatch, rerun, or log download containing secrets.
- No SSH deploy execution.
- No read of host `.env`, `production-build.env`, or Coolify DB.
- No HTTP calls to L1/L2.
- GitHub secret enumeration incomplete.
- Mirror repo history may not equal Origin `main` at agent VM time.
- MDR v1.2 and Phase J report **unchanged**.
- No commit, push, or workflow edits.
- Uncommitted work preserved.

---

## 12. Operational integrity confirmation

Read-only documentation and GitHub metadata inspection only. No secret values accessed or recorded.

---

## 13. Addendum — repository secret **names** (2026-12-17 UTC)

Cross-ref E5 §16. `gh secret list` / REST on **`haizamk/vividworks-site`**:

| Name | Legacy L1/L2 relevance |
|------|-------------------------|
| `MARKETING_VITE_CONTACT_EMAIL` | **No** |
| `VIVIDPREVIEW_SSH_KEY` | **No** (deploy SSH transport) |

**Absent (verified on mirror):** `ADMIN_TOKEN`, `VIVIDWORKS_ADMIN_TOKEN`, and any name matching L1/L2 credential patterns.

**Still NOT VERIFIED:** GitHub **organization** secrets, **Origin** `khairul-haizam/vividworks-site` Actions secrets API from this agent, and any secrets only on self-hosted runners outside GitHub stores.

**E9 status:** **COMPLETE** within stated scope unchanged; org/Origin enumeration remains **NOT VERIFIED**.