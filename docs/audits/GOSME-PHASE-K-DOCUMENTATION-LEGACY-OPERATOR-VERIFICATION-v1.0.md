# GOSME ACC — Phase K Documentation-Only Legacy Operator Verification (E12)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E12** documentation & operator runbooks |
| **Related** | E4, E6, E7, E9, E10, E11; consumer register R-01–R-15 |
| **Method** | Read-only ripgrep + file read of repo documentation; cross-reference prior E1–E11 audits (no live re-inspection) |
| **E12 status** | **COMPLETE** |
| **Migration** | **Not authorized** |

---

## 1. Executive Summary

Repository documentation **does** describe legacy **L1**, **L2**, and **`ADMIN_TOKEN`** bearer usage for human operators. **`VIVIDWORKS_ADMIN_TOKEN` does not appear anywhere in the repository** (confirmed again in E12).

| Category | Count (primary operator docs, excl. Phase K audit mirrors) |
|----------|--------------------------------------------------------------|
| **DOCUMENTATION ONLY** | Majority — README curl, M3 runbook L2 table, Termius `.env` template, marketing/MKT notes, architecture Phase B, env examples |
| **OUTDATED / MISLEADING DOCUMENTATION** | **At least one** high-visibility case: `README.md` L1 curl targets **`preview.vividworks.my`** (Express marketing) while Laravel staging L1 is on **`api-staging.vividworks.my`** (E1/E2/E4) |
| **CONFIRMED OPERATIONAL USE** | **None established from documentation alone** |
| **UNKNOWN** | Whether owners/operators **follow** runbooks, synced Termius snippets, or README curls in production — **R-14**, private devices out of scope |

E12 **strengthens** inventory rows **R-08**, **R-09**, **R-10** as **DOCUMENTATION ONLY** in git; it does **not** upgrade any row to **CONFIRMED OPERATIONAL USE**. K-Gate 1 remains **open**.

---

## 2. Scope and Read-Only Method

**In scope**

- Markdown runbooks, README, marketing docs, architecture (MDR) text, `.env.example` comments, deploy env templates, rollback/Termius scripts that **document** keys or curls.
- Cross-reference E1–E3 host routing, E4/E6 operator classification, E5 log counts (caller identity **unknown**), E11 Admin SPA N/A.

**Out of scope**

- Executing curls, builds, tests, or API calls.
- Termius cloud, laptop history, Postman collections not in git.
- Secret **values** — never read or displayed.
- Editing any existing documentation.

**Search patterns (representative):** `ADMIN_TOKEN`, `VIVIDWORKS_ADMIN_TOKEN`, `/api/inquiries`, `sandbox-catalog/grow-monthly`, `grow-monthly`, `Authorization: Bearer`.

---

## 3. Files Inspected

### 3.1 Primary operator / API documentation

| Path | Role |
|------|------|
| `README.md` | Public API table + preview curl example |
| `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | M3 staging; legacy L2 row in API table |
| `docs/operations/GOSME-M3-DECISION-RECORD.md` | D11 bearer = inquiries token |
| `docs/operations/GOSME-M3-READINESS-REPORT.md` | Operator bearer scope notes |
| `docs/operations/GOSME-M3-IMPLEMENTATION-PLAN.md` | D11 / operator bearer references |
| `docs/runbooks/A4.5-termius-env-creation-R10.md` | Termius blocks; `ADMIN_TOKEN=` template |
| `docs/runbooks/A4.5-R8-rollback-assessment.sh` | Canonical secret **name** list |
| `docs/audits/GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` | Optional legacy L1/L2 curl checks |
| `docs/marketing/MKT-01` … `MKT-04-*` | Marketing env / L1 optional notes |
| `docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md` | Phase K / legacy contract narrative (MDR v1.2 body — **not modified**) |
| `docs/foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0-ORIGINAL-2026-11-25.md` | Historical `GET /api/inquiries` line |
| `docs/PROJECT-AUDIT-2026-11-24.md` | Legacy API summary |
| `.env.example`, `laravel/.env.example` | `ADMIN_TOKEN` comments |
| `deploy/production/production-build.env.example` | Commented `# ADMIN_TOKEN=` |
| `<vm100-deploy-ssh-user>/README.md` | Platform API only (E11) |

### 3.2 Evidence reports (not re-run live)

`docs/audits/GOSME-PHASE-K-MANUAL-SCRIPTS-OPERATOR-WORKFLOWS-VERIFICATION-v1.0.md` (E4), `…-TERMIUS-…` (E6), `…-COOLIFY-PREVIEW-…` (E1/E2), `…-PRODUCTION-VM100-…` (E3), E5–E11 deliverables.

### 3.3 Explicitly excluded from “operator doc” counts

Phase K audit files that **repeat** findings (e.g. E7 matrix), Laravel/Express **application source** (covered in E4/E8/E11, not E12 primary scope except as architecture cross-check).

---

## 4. L1 Documentation Findings (E12-01)

| Finding ID | File | Line / section | Reference (short) | Host documented | Auth documented | Classification | Evidence | Outstanding question |
|------------|------|----------------|-------------------|-----------------|-----------------|----------------|----------|----------------------|
| **E12-L1-01** | `README.md` | 59 | API table: `GET /api/inquiries`, Bearer `<ADMIN_TOKEN>` | Generic / marketing context | Static bearer | **DOCUMENTATION ONLY** | E4 E4-06 | Ops use **UNKNOWN** |
| **E12-L1-02** | `README.md` | 121–127 | `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://preview.vividworks.my/api/inquiries` | **`preview.vividworks.my`** | `$ADMIN_TOKEN` env | **OUTDATED / MISLEADING** + **DOCUMENTATION ONLY** | E2: preview container **no** `ADMIN_TOKEN`; Express returns **404** without token; Laravel L1 on **`api-staging.vividworks.my`** (E1) | Should README point to Laravel staging host? **Owner doc decision** |
| **E12-L1-03** | `README.md` | 121 | Notes preview file storage; `ADMIN_TOKEN` server env | Preview VPS | — | **DOCUMENTATION ONLY** | Consistent with Express path | — |
| **E12-L1-04** | `.env.example` | 16 | Comment: required before `GET /api/inquiries` responds | Local dev | Server env | **DOCUMENTATION ONLY** | Express local | — |
| **E12-L1-05** | `laravel/.env.example` | ~37–38 | Empty `ADMIN_TOKEN` hides L1 (404) | Laravel | Env key | **DOCUMENTATION ONLY** | E8-I08 | — |
| **E12-L1-06** | `docs/marketing/MKT-02-VIVIDWORKS-PRODUCTION-RESOURCE-PLAN-2026-11-27.md` | 153 | `GET /api/inquiries` + Bearer | Marketing prod | `ADMIN_TOKEN` | **DOCUMENTATION ONLY** | MKT planning | Live use **UNKNOWN** |
| **E12-L1-07** | `docs/marketing/MKT-03-VIVIDWORKS-MARKETING-PRODUCTION-IMPLEMENTATION-2026-11-27.md` | 175 | L1 requires token — not tested in doc | Marketing | Bearer | **DOCUMENTATION ONLY** | — | — |
| **E12-L1-08** | `docs/marketing/MKT-01-…` | 219 | Optional `ADMIN_TOKEN` for inquiries | Marketing | Env | **DOCUMENTATION ONLY** | — | — |
| **E12-L1-09** | `docs/marketing/MKT-04-STAGE-F-AGENT-RUN-2026-11-29.md` | 25 | Optional; L1 off without token | Marketing | Env | **DOCUMENTATION ONLY** | Aligns with E10 live keys absent | — |
| **E12-L1-10** | `docs/foundation-identity/FOUNDATION-IDENTITY-ARCHITECTURE-v1.0-ORIGINAL-2026-11-25.md` | 66 | `GET /api/inquiries` (Bearer ADMIN_TOKEN) | Historical | Bearer | **DOCUMENTATION ONLY** | Superseded by later arch | — |
| **E12-L1-11** | `docs/PROJECT-AUDIT-2026-11-24.md` | 55, 159 | Express `GET /api/inquiries`; server `ADMIN_TOKEN` | Preview/deploy context | Bearer | **DOCUMENTATION ONLY** | Historical audit | — |
| **E12-L1-12** | `docs/architecture/GOSME-ADMIN-CONTROL-CENTER-PHASE-B-DATA-MODEL-DESIGN.md` | 1046 | Legacy contract table L1 | Design record | `ADMIN_TOKEN` | **DOCUMENTATION ONLY** | MDR narrative; Phase K scope | — |
| **E12-L1-13** | `docs/audits/GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` | 88 | Optional L-1: `curl …/api/inquiries` on **correct Laravel host** | Placeholder `…` | Bearer `…` | **DOCUMENTATION ONLY** | Explicit “correct host” — better than README | Execution **UNKNOWN** |
| **E12-L1-14** | `docs/operations/GOSME-M3-DECISION-RECORD.md` | 15 | D11: same bearer contract as `/api/inquiries` | API (Laravel) | Inquiries bearer | **DOCUMENTATION ONLY** | Links L2 auth story to L1 | — |

**E12-01 summary:** All in-repo L1 **instructions** are **documentation**. No git evidence proves an operator ran README curl successfully against live Laravel data on preview host.

---

## 5. L2 / M3 Documentation Findings (E12-02)

| Finding ID | File | Line / section | Reference | Legacy vs platform path | Classification | Evidence |
|------------|------|----------------|-----------|-------------------------|----------------|----------|
| **E12-L2-01** | `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | 13 | Optional upsert `PUT /api/billing/sandbox-catalog/grow-monthly` | **Legacy L2** (<pve-ssh-user> `/api/…`) | **DOCUMENTATION ONLY** | Maps **R-08**; E4 E4-07 |
| **E12-L2-02** | `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | 55 | Table row PUT `/api/billing/sandbox-catalog/grow-monthly`; auth `Bearer «inquiries-bearer»` | **Legacy L2** | **DOCUMENTATION ONLY** | Same bearer as L1 (`ADMIN_TOKEN` env per `.env.example`) |
| **E12-L2-03** | `docs/operations/GOSME-M3-GROW-MONTHLY-RUNBOOK.md` | 52–54 | Tenant billing paths (`grow-monthly/consent`, checkout) | **Not L2** — Sanctum tenant API | **DOCUMENTATION ONLY** | Distinct from catalog PUT |
| **E12-L2-04** | `docs/operations/GOSME-M3-DECISION-RECORD.md` | 12, 15 | D2/D11 test price via inquiries bearer | **Legacy L2** semantics | **DOCUMENTATION ONLY** | — |
| **E12-L2-05** | `docs/operations/GOSME-M3-READINESS-REPORT.md` | 33, 216 | Bearer for inquiries only — not billing RBAC | Policy text | **DOCUMENTATION ONLY** | Platform Admin supersedes for ACC (E11) |
| **E12-L2-06** | `docs/architecture/…-PHASE-B-DATA-MODEL-DESIGN.md` | 841 | Inventory L2 PUT in Phase K list | Design | **DOCUMENTATION ONLY** | — |
| **E12-L2-07** | `docs/audits/…-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` | 89 | L-2 legacy PUT sandbox catalog | **Legacy L2** | **DOCUMENTATION ONLY** | Optional manual check |
| **E12-L2-08** | `<vm100-deploy-ssh-user>/src/routes/BillingPage.tsx` | 392 | Path suffix `…/sandbox-catalog/grow-monthly` | **Platform** (under `/api/platform/…`) | **N/A for E12** (source; E11) | Not legacy L2 |

**Platform contrast (E7):** Admin SPA and Laravel `platform-<vm100-deploy-ssh-user>.php` expose **`PUT …/billing/sandbox-catalog/grow-monthly`** under **`/api/platform/[REDACTED]/…`** with Sanctum + `billing.catalog.sandbox.write` — **not** documented in M3 runbook as operator path.

**M3 runbook hostname accuracy:** Staging API host **`api-staging.vividworks.my`** is used for tenant/CORS examples (lines 45–46, 59–62). Legacy L2 table does **not** repeat wrong preview marketing host — operator must infer full URL on staging API. **Not misleading** like README L1, but **no copy-paste curl** for L2 in runbook.

**Operational use:** E5 observed **401** probes on staging L2 path — **UNKNOWN** if operators used runbook bearer; could be audit automation.

---

## 6. ADMIN_TOKEN References (E12-03)

| Finding ID | File | Line / section | Reference | Classification | Notes |
|------------|------|----------------|-----------|----------------|-------|
| **E12-T-01** | `README.md` | 59, 121, 127 | Bearer + env on server | **DOCUMENTATION ONLY** | See L1 findings |
| **E12-T-02** | `.env.example` | 16 | Express local | **DOCUMENTATION ONLY** | — |
| **E12-T-03** | `laravel/.env.example` | ~37–38 | Laravel; empty hides L1 | **DOCUMENTATION ONLY** | — |
| **E12-T-04** | `deploy/production/production-build.env.example` | 20 | `# ADMIN_TOKEN=` optional runtime | **DOCUMENTATION ONLY** | E10: host file has **no** line today |
| **E12-T-05** | `docs/runbooks/A4.5-termius-env-creation-R10.md` | 62, 167 | `ADMIN_TOKEN=` in dotenv template; guidance leave empty | **DOCUMENTATION ONLY** | **R-10**; E6: no L1/L2 in Termius bash blocks |
| **E12-T-06** | `docs/runbooks/A4.5-R8-rollback-assessment.sh` | 34 | Key name in assessment array | **DOCUMENTATION ONLY** | No HTTP; **R-12** |
| **E12-T-07** | Marketing MKT-01/02/03/04 docs | various | Optional / N/A minimum | **DOCUMENTATION ONLY** | Historical deployment planning |
| **E12-T-08** | M3 docs | various | “inquiries API bearer token (see laravel/.env.example)” | **DOCUMENTATION ONLY** | Indirect `ADMIN_TOKEN` naming |
| **E12-T-09** | `VIVIDWORKS_ADMIN_TOKEN` | — | **No matches** | **INACTIVE / N/A** | E4 E4-25 |

**Token creation/distribution:** Termius R10 instructs secrets on VM via `sudoedit`; **no** git instruction to generate or share token values. README assumes operator already has `$ADMIN_TOKEN` in shell.

---

## 7. Hostname and Endpoint Accuracy (E12-04)

Verified routing (from E1/E2/E3/E10 — **not re-probed** in E12):

| Host | Serves | Legacy L1/L2 handler |
|------|--------|----------------------|
| `preview.vividworks.my` | Express marketing (`vividpreview-site`) | Express L1 if token set — **today: no token, 404** |
| `vividworks.my` | Express marketing prod | Same — **no token, 404** (E10) |
| `api-staging.vividworks.my` | Laravel staging API | L1/L2 **reachable** (401 without bearer) (E1) |
| `api.vividworks.my` | Laravel prod (vm100) | L1 route present; **effective off** empty token (E3); L2 **not in image** |

| Doc issue | Classification | Detail |
|-----------|----------------|--------|
| README L1 curl → `preview.vividworks.my` | **OUTDATED / MISLEADING** | Implies listing Laravel/central inquiries on marketing Express stack; E2 dual-stack risk (inventory §2.1) |
| M3 runbook L2 path without hostname | **DOCUMENTATION ONLY** | Correct path shape for Laravel; operator must prefix staging API host |
| Staging checklist L-1/L-3 | **DOCUMENTATION ONLY** | L-3 explicitly warns preview may differ — **accurate** |
| Termius R10 curl | `https://api.vividworks.my/` **503 gate** only | **Not L1** — accurate for Phase 3 gate check |

No documentation files were corrected in E12.

---

## 8. Documentation-Only vs Confirmed Operational Use (E12-05)

| Evidence type | Establishes CONFIRMED OPERATIONAL USE? | E12 conclusion |
|---------------|--------------------------------------|----------------|
| README / runbook / Termius **text** | **No** | All such rows **DOCUMENTATION ONLY** or **OUTDATED/MISLEADING** |
| PHPUnit / CI docs | Tests **ACTIVE** in code (R-02) — not operator docs | Outside E12 doc-only scope |
| E5 Traefik/nginx **401/404 counts** | Proves **reachability**, not operator identity or runbook following | **UNKNOWN** human use |
| E3 empty prod token | Proves legacy L1 **inactive** on prod API — does not disprove staging manual use | — |
| Private Termius / shell history | Not in repo | **UNKNOWN** (**R-14** pending) |

**CONFIRMED OPERATIONAL USE from E12 scope:** **None.**

---

## 9. Consumer Register R-01–R-15 Cross-Reference

| ID | E12 impact | Proposed register change |
|----|------------|---------------------------|
| **R-01** | Dev Express — code not doc | **No change** |
| **R-02** / **R-03** | Tests — not E12 docs | **No change** |
| **R-04** / **R-05** | MKT docs optional `ADMIN_TOKEN`; E10 live absent | **No change** (still **PARTIALLY VERIFIED**) |
| **R-06** | M3/runbooks imply staging Laravel bearer | **No change** |
| **R-07** | Architecture/ops text; E3 runtime | **No change** |
| **R-08** | M3 runbook L2 **documented** | **Reinforce DOCUMENTATION ONLY**; live use **UNKNOWN** |
| **R-09** | README L1 curl **documented**; hostname **misleading** | **Reinforce DOCUMENTATION ONLY** + note **OUTDATED/MISLEADING** in owner ack (inventory text optional) |
| **R-10** | Termius template key only | **Reinforce DOCUMENTATION ONLY** (E6) |
| **R-11** | `production-build.env.example` comment | **No change** |
| **R-12** | R8 script name list | **No change** |
| **R-13**–**R-15** | Not doc-primary | **No change** |

Admin SPA remains **NOT APPLICABLE** (E11) — not legacy doc consumer.

---

## 10. E4–E11 Cross-Reference

| Report | E12 relationship |
|--------|------------------|
| **E4** | Primary inventory of doc IDs E4-06–E4-09, E4-20; E12 **expands line-level evidence** and hostname accuracy |
| **E6** | Termius: **no L1/L2 blocks** — E12 confirms |
| **E7** | Compatibility matrix authoritative for legacy vs platform paths; E12 cites for L2 distinction |
| **E9** | No `ADMIN_TOKEN` in workflow YAML — docs may still teach bearer curls |
| **E10** | Deploy can inject token — documented in MKT/deploy examples; **not** runbook curl |
| **E11** | Admin uses platform paths only — **not** covered by M3 legacy bearer docs |

---

## 11. Outstanding Owner Acknowledgements

| ID | Item | Status |
|----|------|--------|
| O-E12-1 | Acknowledge README L1 curl host mismatch (**OUTDATED/MISLEADING**) | **PENDING** |
| O-E12-2 | Confirm whether M3 L2 optional upsert is still used vs platform catalog API | **PENDING** |
| O-E12-3 | **R-14** — any personal curls/snippets for L1/L2 | **PENDING** (E6 A1–A5) |
| O-E12-4 | Accept residual **UNKNOWN** human consumers despite complete **doc** inventory | **PENDING** (G1-1) |
| O-E12-5 | E11 Admin SPA **not** legacy consumer | **PENDING** checkbox |

---

## 12. K-Gate 1 Impact

Assessment against gate prep criteria (`GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §5):

| Criterion | E12 contribution | Gate satisfied? |
|-----------|------------------|---------------|
| **G1-1** External consumer inventory completeness | E12 completes **documentation-layer** inventory for L1/L2/`ADMIN_TOKEN`; **does not** close human/Termius **UNKNOWN** rows | **No** — owner ack + R-14 still open |
| **G1-2** API compatibility acknowledgement | Points to E7 + misleading README as operator risk | **No** — awaits owner ack (prepared elsewhere) |
| **G1-3** Migration sequence | Docs list legacy endpoints for retirement (Phase B §14) | **No** — execution not authorized |
| **G1-4** Rollback requirements | Termius/R8 reference key names only | **No** — ack pending |
| **G1-5** Staging migrate/bootstrap/flag plan | Not in E12 scope | **No** |
| **G1-6** Automated tests on integration branch | Not in E12 scope | **No** |

**K-Gate 1:** Remains **not complete**. E12 is **necessary** doc evidence for G1-1 narrative but **insufficient** alone.

---

## 13. E12 Conclusion

1. Legacy L1/L2 and **`ADMIN_TOKEN`** are **documented** for operators in README, M3 materials, Termius R10 template, marketing notes, and architecture text.
2. **`VIVIDWORKS_ADMIN_TOKEN`** is **absent**.
3. **No** repository documentation constitutes proof of **CONFIRMED OPERATIONAL USE**.
4. **README** preview-host L1 curl is **OUTDATED / MISLEADING** relative to E1/E2 verified architecture.
5. M3 runbook documents **legacy L2** (not platform Admin path); optional catalog upsert remains **DOCUMENTATION ONLY**.
6. Termius in-repo content is **env template + 503 gate** — **DOCUMENTATION ONLY** for legacy HTTP.

---

## 14. Recommended Next Step

**Owner review gate (not automated workstream E13 in repo register):**

1. Owner signs E12 acknowledgements **O-E12-1**–**O-E12-5** and E6 **A1–A5** (Termius/laptop).
2. Decide **doc remediation** (README host, M3 platform cross-links) in a **separate authorized** change — **not** part of Phase K read-only track unless owner requests.
3. Close **G1-1** residual risk acceptance for **R-14** / **UNKNOWN** human consumers or provide sanitized evidence.
4. Optional: **Cloudflare/log export** (E5 suggestion) for tokenized L1/L2 use — still read-only.

No migration, production change, or K-Gate 2 authorization implied.

---

## 15. Operational Integrity Confirmation

- Single new artifact: this file (`GOSME-PHASE-K-DOCUMENTATION-LEGACY-OPERATOR-VERIFICATION-v1.0.md`).
- **No** other files modified by E12 (pre-existing uncommitted work in workspace **preserved**).
- **No** API calls, secrets, Termius access, builds, commits, or pushes.
- MDR v1.2 (Phase B design document) and Phase J owner review report **unchanged**.