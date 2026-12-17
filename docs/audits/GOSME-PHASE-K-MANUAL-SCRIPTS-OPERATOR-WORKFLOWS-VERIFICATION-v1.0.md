# GOSME ACC — Phase K Manual Scripts & Operator Workflows Verification (E4)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E4** manual scripts & operator workflows |
| **Repository** | `khairul-haizam/vividworks-site` (this checkout) |
| **Related** | `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`, `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.2 E4/E6/E9/E10 |
| **E4 verification status** | **PARTIALLY VERIFIED — NOT COMPLETE** (repo/discovery only; no runtime proof of operator calls) |
| **Migration** | **Not authorized** |

---

## 1. Executive summary

Read-only discovery in the **vividworks-site** repository found **no** `VIVIDWORKS_ADMIN_TOKEN` identifier. Legacy consumption is wired through **`ADMIN_TOKEN`** (Laravel `config('services.<vm100-deploy-ssh-user>.token')`, Express `process.env.ADMIN_TOKEN`) and documented operator procedures that reference **L1** `GET /api/inquiries` and **L2** `PUT /api/billing/sandbox-catalog/grow-monthly`.

| Category | Count (distinct references) | Dominant classification |
|----------|----------------------------|---------------------------|
| Application route handlers (Laravel/Express) | 2 stacks | N/A (servers, not consumers) |
| Automated tests (PHPUnit) | 3 test classes | **ACTIVE** in CI/local test only |
| Deploy / env tooling | 2 shell scripts + 3 env examples | **UNKNOWN** (enables token; does not call APIs) |
| Operator docs & runbooks | 6+ markdown + 1 runbook | **DOCUMENTATION ONLY** |
| Termius / vm100 procedures | 2 artifacts | **DOCUMENTATION ONLY** |
| n8n workflow definitions in repo | 5 workflows | **INACTIVE** for L1/L2 (health/alert only) |
| Admin SPA | Platform `/api/platform/<vm100-deploy-ssh-user>/*` | **NOT APPLICABLE** to legacy bearer |
| CI workflows (`.github`) | 0 `ADMIN_TOKEN` matches | **INACTIVE** in workflow YAML |

**No** in-repo shell script was found that **executes** `curl` against L1/L2 with a bearer token (only **README** documents an example). **Live** operator laptops, Termius sync’d envs, n8n instances on Coolify, and GitHub Actions secrets were **not** inspected.

Cross-environment evidence from prior E1–E3 passes (same Phase K track):

- Preview/marketing Express: `ADMIN_TOKEN` absent → L1 **404** (`COOLIFY-PREVIEW-VERIFICATION-v1.0.md`).
- Staging Laravel: token key present → L1/L2 return **401** without bearer.
- Production vm100: token key present but runtime empty → L1 **404**; L2 route **absent** in deployed image (`PRODUCTION-VM100-VERIFICATION-v1.0.md`).

---

## 2. Discovery methodology

| Step | Action | Executed? |
|------|--------|-----------|
| M1 | Ripgrep (case-sensitive) for `ADMIN_TOKEN`, `VIVIDWORKS_ADMIN_TOKEN`, `/api/inquiries`, `sandbox-catalog/grow-monthly` across workspace | Yes |
| M2 | Scoped search: `deploy/`, `docs/runbooks/`, `docs/operations/`, `docs/infrastructure/n8n/`, `server/`, `laravel/`, `.github/`, `README.md`, `*.example` | Yes |
| M3 | Read samples for classification (deploy checks, runbooks, Termius template, M3 runbook, n8n TS) | Yes |
| M4 | Execute scripts or HTTP calls to legacy endpoints | **No** (forbidden) |
| M5 | Read secret values from env files or remote hosts | **No** |
| M6 | Inspect live n8n UI / Termius cloud / operator machines | **No** (not in repo) |

**Verification timestamp (discovery):** 2026-12-16 (UTC, agent VM static analysis).

### Verification commands used (read-only)

```bash
# Representative patterns (repo <pve-ssh-user>)
rg 'ADMIN_TOKEN|VIVIDWORKS_ADMIN_TOKEN' 
rg '/api/inquiries|sandbox-catalog/grow-monthly'
rg 'curl.*inquiries|grow-monthly' --glob '*.{md,sh,ts,js,mjs}'
rg 'ADMIN_TOKEN|inquiries|grow-monthly' deploy/ docs/runbooks/ docs/operations/ docs/infrastructure/n8n/ .github/
```

---

## 3. Consumer inventory table

**Operational classification** (per row):

| Label | Meaning |
|-------|---------|
| **ACTIVE** | Evidence of repeated or test-automated invocation in repo |
| **INACTIVE** | Repo proves capability absent or only non-legacy endpoints |
| **UNKNOWN** | Depends on env/runtime not visible in git |
| **DOCUMENTATION ONLY** | Human procedure or example; no automated caller in repo |

**Verification status** column: repo discovery vs live caller proof.

| ID | File / workflow | Location | Endpoint / variable | Op. class. | Evidence | Owner / identity | Migration / compatibility | Verification |
|----|-----------------|----------|---------------------|------------|----------|------------------|---------------------------|--------------|
| **E4-01** | `server/index.js` | `server/` | L1 Express; `ADMIN_TOKEN` | **UNKNOWN** | Route implementation | Node marketing process | If token set on host, L1 uses **file/pg store**, not Laravel | Repo **VERIFIED**; live use **NOT VERIFIED** |
| **E4-02** | `laravel/routes/api.php` + controllers | `laravel/` | L1, L2; `ADMIN_TOKEN` | N/A | Server routes | Laravel API | Platform replacements in `platform-<vm100-deploy-ssh-user>.php` | Repo **VERIFIED** |
| **E4-03** | `deploy/production/vividworks-prod-deploy.sh` | `deploy/production/` | `ADMIN_TOKEN` passed `-e` if set in deploy env | **UNKNOWN** | `append_runtime_env_flags` requires key in operator env bundle | Operator running deploy | Marketing Express container **may** enable L1 if value non-empty | Repo **VERIFIED**; who runs deploy **NOT VERIFIED** |
| **E4-04** | `deploy/production/production-build.env.example` | `deploy/production/` | `# ADMIN_TOKEN=` comment | **DOCUMENTATION ONLY** | Optional runtime note | Deploy author | Same as E4-03 | Repo **VERIFIED** |
| **E4-05** | `deploy/preview/vividpreview-deploy.sh` | `deploy/preview/` | Does **not** inject `ADMIN_TOKEN` | **INACTIVE** | Only `NODE_ENV`, `PORT` on `docker run` | Preview deploy | Aligns with E1/E2 absent token on preview | Repo **VERIFIED** |
| **E4-06** | `README.md` | repo <pve-ssh-user> | L1 curl example; `$ADMIN_TOKEN` | **DOCUMENTATION ONLY** | `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://preview.vividworks.my/api/inquiries` | Human operator | **Misleading host today:** preview returns 404 without token (E2) | Repo **VERIFIED**; ops use **UNKNOWN** |
| **E4-07** | `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | `docs/operations/` | L2 PUT; “inquiries API bearer token” | **DOCUMENTATION ONLY** | Staging scope; optional catalog upsert | M3 operator | **Target host:** `api-staging.vividworks.my` when used | Repo **VERIFIED**; live runs **NOT VERIFIED** |
| **E4-08** | `docs/operations/GOSME-M3-DECISION-RECORD.md` | `docs/operations/` | D11 same bearer as L1 | **DOCUMENTATION ONLY** | Policy text | Engineering | Coexistence with platform billing API | Repo **VERIFIED** |
| **E4-09** | `docs/runbooks/A4.5-termius-env-creation-R10.md` | `docs/runbooks/` | `ADMIN_TOKEN=` in template | **DOCUMENTATION ONLY** | Termius blocks; curl **503 gate** only (not L1/L2) | Owner on vm100 | Production env creation; token often left empty | Repo **VERIFIED** |
| **E4-10** | `docs/runbooks/A4.5-R8-rollback-assessment.sh` | `docs/runbooks/` | `ADMIN_TOKEN` in canonical secret key list | **INACTIVE** | Assessment only; no HTTP calls | Owner / auditor | Validates `.env` key **presence**, not API use | Repo **VERIFIED** |
| **E4-11** | `.env.example` | repo <pve-ssh-user> | `ADMIN_TOKEN` | **DOCUMENTATION ONLY** | Express local dev | Developer | Local L1 | Repo **VERIFIED** |
| **E4-12** | `laravel/.env.example` | `laravel/` | `ADMIN_TOKEN`; empty hides L1 | **DOCUMENTATION ONLY** | Comment + empty default | Laravel operator | Same token for L1 and L2 in config | Repo **VERIFIED** |
| **E4-13** | `laravel/phpunit.xml` | `laravel/` | `ADMIN_TOKEN=test-…` | **ACTIVE** (tests) | Feature tests hit L1/L2 in-process | CI / `npm test` / phpunit | **RETIRE** or dual-path after migration | Repo **VERIFIED** |
| **E4-14** | `laravel/tests/Feature/InquiryApiTest.php` | `laravel/tests/` | L1 | **ACTIVE** (tests) | Bearer test token | CI | Map to platform inquiries tests | Repo **VERIFIED** |
| **E4-15** | `laravel/tests/Feature/Billing/BillingSandboxCatalogTokenTest.php` | `laravel/tests/` | L2 | **ACTIVE** (tests) | Bearer test token | CI | Map to `PlatformAdminBillingTest` | Repo **VERIFIED** |
| **E4-16** | `laravel/tests/Feature/Platform/PlatformAdminInquiriesTest.php` | `laravel/tests/` | L1 legacy + platform | **ACTIVE** (tests) | Dual-path assertions | CI | Coexistence contract tests | Repo **VERIFIED** |
| **E4-17** | `docs/audits/...STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` | `docs/audits/` | L1 curl template (Bearer …) | **DOCUMENTATION ONLY** | Manual staging checklist | Owner tester | Not executed in this E4 pass | Repo **VERIFIED** |
| **E4-18** | `docs/infrastructure/n8n/*.workflow.ts` (5 files) | `docs/infrastructure/n8n/` | `GET …/api/health` only | **INACTIVE** for L1/L2 | `gosme-api-health-monitor.workflow.ts` etc. | n8n operator (if deployed) | No legacy token in repo definitions | Repo **VERIFIED**; deployed n8n **NOT VERIFIED** |
| **E4-19** | `<vm100-deploy-ssh-user>/src/routes/InquiriesPage.tsx` | `<vm100-deploy-ssh-user>/` | `/inquiries` → **platform** API | **NOT APPLICABLE** | Sanctum `platformAdminApi` | Staff user | Already migration target UX | Repo **VERIFIED** |
| **E4-20** | Marketing docs MKT-01–06, PROJECT-AUDIT | `docs/marketing/`, `docs/` | L1 + `ADMIN_TOKEN` optional | **DOCUMENTATION ONLY** | Historical readiness / ops | Marketing ops | File-volume inquiries on prod marketing | Repo **VERIFIED** |
| **E4-21** | `docs/infrastructure/scripts/vm100-monitor-centralpg-production.sh` | `docs/infrastructure/` | DB `inquiries` count via tinker | **INACTIVE** | No HTTP / no token | Cron/operator on vm100 | DB monitoring only | Repo **VERIFIED** |
| **E4-22** | `.github/workflows/*` | `.github/` | — | **INACTIVE** | Zero `ADMIN_TOKEN` in YAML (2026-12-16) | GitHub Actions | Secrets vault may still hold token **NOT VERIFIED** | Repo **VERIFIED** partial |
| **E4-23** | `scripts/dev.mjs` / `npm run dev` | `scripts/`, `package.json` | Spawns Express with env from local `.env` | **UNKNOWN** | Indirect: loads <pve-ssh-user> `.env.example` pattern | Developer | Local L1 only if token set | Repo **PARTIALLY VERIFIED** |
| **E4-24** | Operator laptop / saved curl / Termius sync | *outside git* | L1/L2 possible | **UNKNOWN** | Referenced in inventory R-14 | Khairul / team | Requires owner interview | **NOT VERIFIED** |
| **E4-25** | `VIVIDWORKS_ADMIN_TOKEN` | — | — | **INACTIVE** | No matches in repository | — | — | Repo **VERIFIED** absent |

---

## 4. ACTIVE / INACTIVE / UNKNOWN / DOCUMENTATION ONLY summary

| Classification | IDs (representative) |
|----------------|----------------------|
| **ACTIVE** (test automation only) | E4-13–E4-16 |
| **INACTIVE** (no legacy HTTP in repo) | E4-05, E4-10, E4-18 (L1/L2), E4-21, E4-22 YAML, E4-25 |
| **UNKNOWN** (runtime-dependent) | E4-01, E4-03, E4-23, E4-24; n8n **deployed** instance; GitHub **secrets** |
| **DOCUMENTATION ONLY** | E4-06–E4-09, E4-11–E4-12, E4-17, E4-20 |
| **NOT APPLICABLE** (platform auth) | E4-19 |

---

## 5. Evidence and verification limitations

| Limitation | Impact |
|------------|--------|
| Git-only discovery | Cannot confirm operators still run README or M3 runbook curls |
| No script execution | Deploy scripts may reference keys without proving last deploy used them |
| n8n definitions ≠ running workflows | Coolify n8n may differ from committed `.workflow.ts` |
| Termius templates ≠ synced device env | R10 doc does not prove `ADMIN_TOKEN` populated on vm100 |
| E1–E3 on other agents | Live host facts cited from audit docs; not re-run in this E4 pass |
| Access logs | vm100 showed **0** L1/L2 nginx lines (E3); staging/preview caller IDs still unknown |
| `VIVIDWORKS_ADMIN_TOKEN` | Searched; **not used** in this monorepo |

---

## 6. Risks and unresolved questions

| Risk | Severity | Notes |
|------|----------|-------|
| README curl targets **preview** Express while Laravel L1 on **api-staging** | Medium | Operator confusion → wrong host or false “404” |
| Shared **`ADMIN_TOKEN`** for L1 and L2 (D11) | Medium | Single secret compromise affects inquiries + catalog PUT |
| M3 runbook documents **optional** L2 upsert | Medium | **UNKNOWN** if operators use it on staging after catalog work |
| `vividworks-prod-deploy.sh` can inject token into marketing container | Low today | E2 shows token absent on live marketing; script still **UNKNOWN** consumer |
| Production Laravel token key present but **empty** (E3) | Low | Legacy L1 disabled; key rotation/mis-sync risk remains |
| Undocumented personal scripts | High (unknown) | **E4-24** — no repo evidence |

**Unresolved questions for owner**

1. Who last ran L1 or L2 manually (staging)? Any saved Termius/curl history?
2. Is M3 L2 PUT still part of sandbox catalog operations?
3. Should README curl be updated to `api-staging.vividworks.my` (docs-only; out of scope unless authorized)?
4. Are GitHub/org secrets or 1Password entries labeled for inquiries bearer still used by humans?

---

## 7. Recommended next step for E5 (scheduled jobs & automation)

| Priority | E5 action |
|----------|-----------|
| P1 | Inventory **cron** on preview VPS (`51.79.159.241`) and vm100 **read-only** (all users with deploy access) for `curl`, `artisan`, `inquir`, `grow-monthly`, `ADMIN_TOKEN` in command lines — **names only** |
| P2 | Confirm **n8n** workflows **deployed** on Coolify vs repo TS (export from UI without secrets) |
| P3 | Review **GitHub Actions** secret names + workflow run logs (metadata only) for API calls |
| P4 | Check **Coolify** post-deploy hooks / compose **command** overrides |
| P5 | Correlate with nginx/Traefik logs on staging for L1/L2 (E3 already zero on prod vm100) |

---

## 8. Mapping to external consumer inventory (R-rows)

| Inventory ID | E4 linkage | Updated classification (E4 pass) |
|--------------|------------|----------------------------------|
| **R-08** | E4-07, E4-08 | **DOCUMENTATION ONLY**; live use **UNKNOWN** |
| **R-09** | E4-06 | **DOCUMENTATION ONLY**; live use **UNKNOWN** |
| **R-10** | E4-09 | **DOCUMENTATION ONLY** (env template); live use **UNKNOWN** |
| **R-11** | E4-03 | **UNKNOWN** (env bundle gate) |
| **R-14** | E4-24 | **UNKNOWN** |
| **R-15** | E4-18 + E5 | **UNKNOWN** (n8n deploy not in repo) |
| **R-02–R-03** | E4-14–E4-16 | **ACTIVE** in CI tests only |

---

## 9. E4 workstream status

| Gate-prep item | Status after E4 |
|----------------|-----------------|
| **E4 — Manual scripts / operator workflows** | **PARTIALLY VERIFIED** — repository discovery **complete**; operator sign-off **not** satisfied |
| Formal E4 checkbox (gate-prep §2.2) | Still **☐** |

**Do not** interpret this report as E4 **VERIFIED** or K-Gate 1 complete.

---

## 10. Operational integrity confirmation

- No scripts calling legacy L1/L2 were executed.
- No authenticated or unauthenticated production/staging legacy probes in this task.
- No secret values read or printed.
- No configuration, code, n8n, database, or service changes.
- No commit or push.
- All uncommitted/untracked work preserved.