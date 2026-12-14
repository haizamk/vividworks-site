# VividWorks — Project Completion Roadmap

**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Status:** **Proposed planning document** — not committed; does not alter production posture  
**Document version:** **0.6 (proposed)** — Phase 2E documentation consistency (see Section J)  
**Baseline:** [Current state audit (Phase 1)](./VIVIDWORKS-CURRENT-STATE-AUDIT-2026-12-09.md) at repository tip **`713494f`** (`origin/main` = `github/main`)  
**Prior roadmap (intent only):** [PROJECT-COMPLETION-ROADMAP-2026-11-30.md](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md)  
**Production authority (unchanged):** [PMR v1.12 ACCEPTED](../governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md), [I4 closeout index](../operations/I4-CLOSEOUT-INDEX-2026-12-09.md)

**GOSME status amendment (12 December 2026):** Sections **A.1** and milestone **§6–8** supersede stale “NOT STARTED” claims for renderer/publish/hosting where evidence exists. Owner decisions: [`GOSME-OWNER-DECISIONS-2026-12-12.md`](../governance/GOSME-OWNER-DECISIONS-2026-12-12.md). Repo tip for execution: `main` @ `15082a9` or later unless noted.

**Operational constraints for all implementation work:**

- Production **W1 forwarding OFF** until separate owner Gate 2 re-enable ([I4.28](../operations/I4.28-GATE-2-REENABLE-POLICY-2026-12-09.md)).
- **W2 inactive** unless separately authorised ([I4.31](../operations/I4.31-W2-ASYNC-PRODUCT-POSITION-2026-12-09.md)).
- **Staging** for development and E2E AI testing only — **not** an assumed production customer AI service.
- No production `.env` / secret changes without controlled maintenance.

---

## A. Executive overview

### Current project position (verified)

| Fact | Source |
|------|--------|
| Monorepo: marketing (React/Vite + Express) + Laravel API (`laravel/`) | Phase 1 audit §2, `README.md` |
| Marketing **production** live at `https://vividworks.my`; CI **marketing-verify** success on `713494f` | Phase 1 audit §5.A |
| Laravel **I1** (Sanctum, verify, reset), **I2** (onboard + `free` subscription), **I3** (projects), **F1** (design-generation, SiteSpec 1.1, callbacks) **in repo with PHPUnit coverage** | Phase 1 audit §5.B–C |
| Staging API + **W1 forwarding ON**; I4.9D staging acceptance per governance | PMR v1.12, Phase 1 audit |
| Production API: **W1 OFF**, `UnknownDesignInvokeStub`, Sanctum **0** tokens after I4.27 | PMR v1.12 |
| **No** connected journey from marketing CTAs to SaaS API; `/akan-datang` placeholder | Phase 1 audit §5.A–B |
| **No** GrapesJS, renderer, customer hosting, or publish pipeline in repo | Phase 1 audit §5.E–G |

### What is already implemented (summary)

- **DONE — VERIFIED:** Marketing site, inquiry API, deploy/CI patterns; Laravel identity/onboarding/project/design-gen **API layer**; SiteSpec validation and persistence paths; W1 sync integration **in code**; staging Gate history; I4 production **governance and runbooks**.
- **PARTIAL:** Template catalogue (6 IDs) + marketing gallery; AI on staging; production I1 migrate narrative (A6 checklist **Done** — customer E2E **NOT VERIFIED** in Phase 1).
- **NOT STARTED:** End-user product surfaces (SaaS app UX, editor, renderer, publish, customer domains, WhatsApp product flows).

### What is still missing before a customer can publish a live website

A customer cannot today go from `vividworks.my` to a **publicly reachable customer website** because:

1. Marketing does not route to register/onboard/project flows (**PARTIAL**).
2. There is no **SiteSpec → static site** renderer (**NOT STARTED**).
3. There is no **in-platform preview** or **publish + hosting** lifecycle for tenant sites on **`*.gosme.my`** (**NOT STARTED** / DNS-TLS **NOT STARTED**).
4. **DECISION REQUIRED:** Whether the **first** live site requires GrapesJS edits or only AI-generated static output (affects Phase 4 vs Phase 5 ordering).

Until Phases **1**, **5**, and **6** (minimum), including **PUB-ROLLBACK-1**, are accepted, **first live customer website** is **blocked**.

> **Amendment (12 Dec 2026):** Technical **publish + `*.gosme.my` delivery** are **LIVE** for internal/smoke paths (§A.1). **PILOT-SIGNOFF** and full **OPS-PILOT-1** remain **BLOCKED / PARTIAL** until pilot customer + alerting runbooks.

### A.1 GOSME execution facts (12 December 2026)

Evidence: [`GOSME-POST-PR83-DEPLOY-2026-12-12.md`](../operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md), [`CHATGPT-HANDOFF-GOSME-PUBLISH-PHASE-B-2026-12-12.md`](../operations/CHATGPT-HANDOFF-GOSME-PUBLISH-PHASE-B-2026-12-12.md).

| Capability | Status (12 Dec 2026) | Evidence |
|------------|----------------------|----------|
| SiteSpec → static renderer (`packages/sitespec-renderer`) | **DONE — VERIFIED** | PHPUnit; prod Docker `/opt/sitespec-renderer`; publish smoke |
| Publish API (immutable release + subdomain registry) | **LIVE — VERIFIED** | Staging + prod API; `site_*` tables on Central PG prod |
| R2 + KV mirror (control plane) | **LIVE — VERIFIED** | `SITE_PUBLISH_R2_ENABLED` prod; smoke E2E |
| Edge delivery `https://{slug}.gosme.my/` | **LIVE — VERIFIED** | Worker `gosme-site-delivery-production` |
| Staging browse `demo-{slug}.gosme.my` | **LIVE — VERIFIED** | Dual-env Worker; owner **GOSME-STAGING-BROWSE** |
| Production API on vm100 | **LIVE — VERIFIED** | Docker `vividworks-laravel-production` (Phase B/C) |
| GrapesJS editor | **NOT STARTED** (prod/staging path) | **OD-8 = N**; spike optional only |
| OPS-PILOT-1 alerting (G-ALERT) | **PARTIAL** | n8n API health + runbook; publish pager **NOT STARTED** — `GOSME-G-ALERT-RUNBOOK-2026-12-12.md` |
| Authorized customer pilot (non-smoke) | **PARTIAL — VERIFIED** | Technical prod pilot `gosme-pilot-khairul-dec12` (2026-12-12); external customer sign-off **NOT STARTED** |

### Estimates vs facts

- Phase 1 audit included a **rough planning estimate** (~25–35% toward “free plan → live customer website”). That figure is **not** repeated here and is **not** an official KPI, budget metric, or governance record.
- This roadmap uses Phase 1 **classifications** (DONE — VERIFIED, PARTIAL, NOT STARTED, BLOCKED, NOT VERIFIED, DECISION REQUIRED) unless superseded by owner acceptance of a milestone.

---

## B. Product completion definition

Definitions below match **documented product intent** ([WORKFLOW-FREE-PLAN-TO-WEBSITE.md](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md), Nov 30 roadmap **Fasa D–E**) without expanding scope (e.g. paid Grow billing, W2 async, custom domains at launch) unless explicitly called out as **DECISION REQUIRED**.

### Free-plan MVP

**Practical completion when all are true (staging-first unless owner gates production):**

| Criterion | Measurable signal |
|-----------|-------------------|
| Account lifecycle | Register → email verified → login with Sanctum token |
| Onboarding | `POST /api/onboarding` creates tenant + **`free`** subscription |
| Project | Verified user creates owned `project` |
| One AI generation | `POST /api/ai/design-generations` on **staging** with W1 ON yields persisted SiteSpec with structural + semantic **PASS** (or documented equivalent callback completion) |
| Marketing bridge | Primary CTAs use configured SaaS URLs (not only `/akan-datang`) for the agreed environment profile |

**Explicitly out of Free-plan MVP (unless owner promotes):** public customer URL, GrapesJS, Grow entitlements, production W1 ON.

### First live customer website

**Practical completion when all are true:**

| Criterion | Measurable signal |
|-----------|-------------------|
| SiteSpec source | Generation (or approved import) for a real pilot project |
| Render | Deterministic SiteSpec 1.1 → HTML/CSS/JS artefact produced by repo-owned renderer |
| Preview | Authenticated preview URL shows rendered output before publish |
| Publish | One **immutable release** deployed to customer hosting slot |
| Access | Pilot customer can open site via **`{slug}.gosme.my`** over HTTPS (**URL pattern OWNER DECIDED**; DNS/TLS **NOT STARTED**) |
| Rollback | **PUB-ROLLBACK-1** accepted — procedure restores prior release; owner-approved RTO documented and demonstrated |

### Pilot-ready product

| Criterion | Measurable signal |
|-----------|-------------------|
| End-to-end journey | Documented runbook: signup → generate → (optional edit) → preview → publish |
| Support | Owner-approved support/recovery workflow for pilot cohort |
| Observability | **NOT VERIFIED** baseline — minimum: generation failures, publish failures, and API health visible to ops |
| Limits | **ENT-FREE-1** accepted for quotas in **OD-3** scope (generation; pages per owner config; edit quota only if not deferred — see §F **ENT-FREE-1**) |
| Production posture | PMR-compliant: W1 prod policy explicit; no accidental OpenRouter spend |

### Public SaaS launch

| Criterion | Measurable signal |
|-----------|-------------------|
| Launch mode recorded | **OD-11** decided **before** **LAUNCH-READY-1** — production AI (mode A) vs restricted launch (mode B) |
| Marketing production CTAs | Point to production SaaS surfaces |
| Launch checklist | Section I complete with owner sign-off rows |
| Deferred scope | Post-launch items (custom domains, W2, advanced WhatsApp) listed in Section H |

#### Production customer path and E2E (**OD-1** — not assumed verified)

Production identity/onboarding E2E is **NOT VERIFIED** for public customers per Phase 1 audit (A6 ops gates ≠ fresh customer E2E). **PROD-I1-2-GATE** applies **only** when **OD-1** places production API in scope for the launch profile.

| Requirement | Mandatory for public launch? | Condition |
|-------------|------------------------------|-----------|
| **OD-11** recorded (mode A or B) | **Yes** | Always — **before** **LAUNCH-READY-1** |
| **PROD-I1-2-GATE** — documented production E2E | **Conditional** | **Yes** when launch uses **production** `api.vividworks.my` for customer register/login/onboard (typical when marketing prod CTAs point to prod SaaS) |
| **I2 on production** in E2E script | **Conditional** | Only if **OD-1** includes I2 activation on production |
| **I4.28 authorization + Gate 2 execution** | **Conditional** | **Mode A only** — authorization ≠ execution; fresh evidence required before **LAUNCH-READY-1**; **not** performed by this roadmap |
| **Gate 2 / production W1 ON** | **Conditional** | Claimed **only** after Gate 2 **execution verified** under approved I4.28 process (**Mode A**). **Mode B:** prod W1 stays **OFF** — no Gate 2 |
| Staging-only customer journey at launch | **Alternative** | Only when **OD-1** **explicitly documents and owner approves** staging-only launch scope — **PROD-I1-2-GATE** **not** required; limitations recorded in launch profile |

**Intended launch sequence (common prefix):** `PILOT-SIGNOFF` (or **OD-12** waiver) → **OD-11** recorded → **OD-1** launch scope recorded.

| Branch | Additional steps before **LAUNCH-READY-1** |
|--------|---------------------------------------------|
| **Mode B** | No Gate 2. **PROD-I1-2-GATE** only if **OD-1** requires production API; else staging-only exception documented. Prod W1 **OFF**; no production AI claimed. |
| **Mode A** | (1) **OD-11 mode A** intent. (2) Separate **I4.28** owner authorization obtained. (3) **Gate 2 execution** completed per governance. (4) Production W1 / operating path **verified** with fresh evidence. (5) **PROD-I1-2-GATE** if **OD-1** requires production API (independent of Gate 2). Then **LAUNCH-READY-1** may include production AI capability. |

→ **LAUNCH-READY-1** → controlled go-live.

#### Production AI launch strategy (**DECISION REQUIRED** — not decided in this document)

| Mode | Preconditions (all before **LAUNCH-READY-1** accepts prod AI) | Customer capability at launch |
|------|----------------------------------------------------------------|-------------------------------|
| **A — Production AI enabled** | **OD-11 mode A** recorded; **I4.28** authorization **obtained**; **Gate 2 executed and verified** (evidence — **not** assumed from authorization alone); operating path matches governance | After **LAUNCH-READY-1**: new production users may invoke design-generation with **production W1 forwarding ON** under approved controls — **only if** verification evidence supports it |
| **B — Restricted launch (production W1 remains OFF)** | **OD-11 mode B** recorded; **no** Gate 2; prod W1 **OFF** | Identity/onboarding/projects/publish of existing SiteSpec as scoped; **no** live production AI — **`POST /api/ai/design-generations`** does not deliver production AI (e.g. `unknown` / no OpenRouter spend) |

**Default assumption:** Production **W1 OFF** (PMR v1.12); **OD-11 mode B** is default. **OD-11 mode A** alone is **not** authorization. **I4.28 authorization alone** is **not** Gate 2 completion. This roadmap **does not** execute Gate 2 or modify I4.28.

---

## C. Workstream roadmap

Priority scale: **P0** (blocks next milestone), **P1** (blocks first live site), **P2** (pilot polish), **P3** (post-MVP).  
**Blocks first live site?** **Y** / **N** / **Partial**

---

### 1. Marketing website and SaaS CTA integration

| Field | Content |
|-------|---------|
| **Current status** | **DONE — VERIFIED** marketing site; **PARTIAL** SaaS bridge (`VITE_SAAS_*`, `/akan-datang`) |
| **Remaining work** | Env-driven register/login/dashboard URLs; staging profile first; replace or bypass placeholder for primary CTAs; optional inquiry email automation (Nov 30 Fasa E) |
| **Dependencies** | Staging API URLs; **DECISION REQUIRED** SaaS host domain |
| **Deliverables** | Build profiles (`staging` / `production`); updated CTA routing; E2E doc link from marketing entry points |
| **Acceptance criteria** | From marketing (staging profile): click “Bina Website” (or equivalent) → lands on working register URL; `npm test` + marketing-verify CI green on merge commit |
| **Priority** | **P0** |
| **Blocks first live site?** **Partial** — required for acquisition; not sufficient alone |

---

### 2. SaaS identity, onboarding and tenancy

| Field | Content |
|-------|---------|
| **Current status** | **PARTIAL** — Laravel I1/I2/I3 **DONE — VERIFIED** in code; marketing disconnected; prod customer E2E **NOT VERIFIED** |
| **Remaining work** | STG-E2E-1; production path sign-off if in MVP; SPA or separate app shell for post-login UX (**DECISION REQUIRED**) |
| **Dependencies** | Email delivery on target env; Central PG (**governance DONE — VERIFIED**; live state **NOT VERIFIED** in audit) |
| **Deliverables** | Recorded E2E IDs; PHPUnit remains green; optional I1 production re-verification post-A6 |
| **Acceptance criteria** | Scripted flow: register → verify → onboard → project passes on **staging** with HTTP expectations from existing feature tests |
| **Priority** | **P0** |
| **Blocks first live site?** **Y** |

---

### 3. Subscription and entitlement model

| Field | Content |
|-------|---------|
| **Current status** | **PARTIAL** — onboarding creates **`free`** only; `grow/pro/elite` in generation payload validation only (**NOT STARTED** as subscription product) |
| **Remaining work** | **ENT-FREE-1** quota **enforcement** for design-generation ( **OD-3** table **APPROVED** 2026-12-14); optional account lifecycle (suspend/delete). **Edit quota** → **ENT-EDIT-1** (deferred in **OD-3**). |
| **Dependencies** | I2 data model; **OD-3** table — [`GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md`](../governance/GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md) |
| **Deliverables** | Entitlement middleware; `laravel/config/free-plan-entitlements.php` (**DONE** 2026-12-14); PHPUnit using approved values per quota dimension in scope |
| **Acceptance criteria** | See §F **ENT-FREE-1**. Distinct from I2 **`free` subscription** row. F1 **technical** `page_count` ∈ {1,2,3} remains API contract — **ENT-FREE-1** applies **owner-approved page quota** within that contract, not silent replacement. |
| **Priority** | **P1** (Phase **2** — **not** a prerequisite for **STG-E2E-1**) |
| **Blocks first live site?** **N** for first publish — **PARTIAL** for fair pilot operations; **does not** block obtaining SiteSpec via staging E2E |

---

### 4. AI generation and SiteSpec lifecycle

| Field | Content |
|-------|---------|
| **Current status** | **PARTIAL** — F1 API **DONE — VERIFIED**; staging W1 **ON**; prod W1 **BLOCKED**; W2 **BLOCKED** |
| **Remaining work** | STG-E2E through marketing; document `sync_completed` vs callback path; OpenRouter reconciliation (**NOT VERIFIED** — I4.29 manual) |
| **Dependencies** | Staging n8n W1; no prod forward without I4.28 |
| **Deliverables** | E2E record; generation row + SiteSpec JSON artifact in DB |
| **Acceptance criteria** | On staging: one generation reaches `completed` (or accepted callback) with validators PASS; prod unchanged (forwarding OFF) |
| **Priority** | **P0** (staging path) |
| **Blocks first live site?** **Y** (need SiteSpec in DB) |

---

### 5. Template Lab and template management

| Field | Content |
|-------|---------|
| **Current status** | **PARTIAL** — `ActiveTemplateCatalogue` (6 IDs); marketing previews **DONE — VERIFIED** |
| **Remaining work** | Project↔template association persistence; taxonomy/packs (**NOT STARTED**); versioning/pinning |
| **Dependencies** | I3 projects; generation `template_id` / `active_templates` contract |
| **Deliverables** | API or project fields for selected template; catalogue sync tests |
| **Acceptance criteria** | Project creation stores template choice; design-gen rejects unknown template IDs (existing behaviour extended) |
| **Priority** | **P2** (product UX; parallel once projects exist) |
| **Blocks first live site?** **N** — **not** on the serial critical path. **Alternative:** first live site may use SiteSpec from **STG-E2E-1** (or owner-approved import/fixture) with `active_templates` passed on the generation request per today’s API; **TMPL-ASSOC-1** improves repeatability but is **not mandatory** for the first published site |

---

### 6. GrapesJS visual editor

| Field | Content |
|-------|---------|
| **Current status** | **NOT STARTED** (production/SaaS customer path). **OD-8 = N** — not on first-publish critical path. Optional **isolated spike** only per **GRAPES-SPIKE-ONLY**. |
| **Remaining work** | Spike-only: GrapesJS eval; SiteSpec ↔ editor adapter design. **No** authorized prod/staging install. |
| **Dependencies** | Stable SiteSpec from **STG-E2E-1** or owner-approved import/equivalent (Phase 1) — **not** Phase 3 **TMPL-ASSOC-1**; SaaS app host (**OD-2**). First-publish requirement: **OD-8** only — editor **not** mandatory unless owner decides |
| **Deliverables** | Editor route; persist edited SiteSpec or parallel document model |
| **Acceptance criteria** | User opens editor from project; saves change; reload shows change; authz matches project owner |
| **Priority** | **P2** (or **P1** if owner mandates edit-before-publish) |
| **Blocks first live site?** **N** unless **OD-8** mandates edit-before-publish; may run **parallel** with Phase 5 renderer |

---

### 7. SiteSpec-to-HTML static renderer

| Field | Content |
|-------|---------|
| **Current status** | **DONE — VERIFIED** (MVP publish path). **PARTIAL** for extended golden fixtures / BM catalogue coverage. |
| **Remaining work** | Hardening: more fixtures; performance; packaging in CI only as needed |
| **Dependencies** | Canonical SiteSpec in DB; template/theme mapping |
| **Deliverables** | Library or service + CLI/test harness; rendered HTML artefacts |
| **Acceptance criteria** | Given N approved SiteSpec fixtures, renderer output passes snapshot/structural tests; no runtime DB required in static output |
| **Priority** | **P1** |
| **Blocks first live site?** **N** (MVP met); **Y** only if expanded renderer scope is gated |

---

### 8. Preview, publishing and customer hosting

| Field | Content |
|-------|---------|
| **Current status** | **LIVE — VERIFIED** (GOSME MVP): publish, rollback/unpublish APIs, Worker + R2/KV, `{slug}.gosme.my` and `demo-{slug}.gosme.my`. **PARTIAL**: **PREVIEW-URL-1** in-platform preview UX. |
| **Remaining work** | **PREVIEW-URL-1**; pilot customer sign-off; **G-ALERT** / **G-RTO** runbooks; custom apex (**OD-7** deferred) |
| **Dependencies** | Renderer; **OD-6** hosting stack (**OPEN**); customer URL pattern **decided** — see [gosme.my decision](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md) |
| **Deliverables** | Publish API; hosting integration; ops runbook |
| **Acceptance criteria** | **PREVIEW-URL-1** / **PUB-IMMUTABLE-1** / **HOST-SUBDOMAIN-1** / **PUB-ROLLBACK-1** gates (§F) — including mandatory rollback with owner RTO |
| **Priority** | **P1** |
| **Blocks first live site?** **Y** (includes **PUB-ROLLBACK-1**) |

---

### 9. WhatsApp conversion features

| Field | Content |
|-------|---------|
| **Current status** | **NOT STARTED** product flows; SiteSpec `primary_whatsapp` **PARTIAL** (schema only) |
| **Remaining work** | `wa.me` / prefilled messages from rendered site; enquiry flows per product spec |
| **Dependencies** | Rendered customer site |
| **Deliverables** | CTA blocks in renderer; optional Laravel analytics |
| **Acceptance criteria** | Click-to-chat opens WhatsApp with prefilled text on mobile and desktop |
| **Priority** | **P3** (pilot) / **P2** if pilot requires WA |
| **Blocks first live site?** **N** (unless owner requires for pilot) |

---

### 10. Operations, monitoring, backup and support

| Field | Content |
|-------|---------|
| **Current status** | **PARTIAL** — I4/PMR runbooks **DONE — VERIFIED**; product monitoring **NOT VERIFIED**; backup docs exist, drill freshness **NOT VERIFIED** |
| **Remaining work** | SaaS MVP dashboards/alerts; publish failure paging; pilot support playbook; Restic/DB restore drill record |
| **Dependencies** | **PUB-IMMUTABLE-1** and **HOST-SUBDOMAIN-1** accepted (Phase 6) — publish/hosting must exist before pilot ops validation |
| **Deliverables** | Pilot ops runbook; drill record; alerting design or implementation per scope |
| **Acceptance criteria** | §F **OPS-PILOT-1** — **full** (runbook + drill + alert evidence) or **partial** only with **OD-13** owner approval; **PILOT-SIGNOFF** must not imply alerting verified when partial |
| **Priority** | **P2** |
| **Blocks first live site?** **N** — internal/technical first publish may proceed without full pilot ops; **Y** for **PILOT-SIGNOFF** (prerequisite per OPS-PILOT-1 gate) |

---

### 11. Pilot and public launch preparation

| Field | Content |
|-------|---------|
| **Current status** | **NOT VERIFIED** |
| **Remaining work** | Pilot customer selection; acceptance script; launch gate checklist; production Gate 2 decision if needed |
| **Dependencies** | First live website milestones (§I); **OPS-PILOT-1** before **PILOT-SIGNOFF**; **LAUNCH-READY-1** default expects **PILOT-SIGNOFF** unless **OD-12** waiver |
| **Deliverables** | Signed pilot acceptance; launch readiness review |
| **Acceptance criteria** | Pilot customer confirms site live; owner sign-off on Section I checklist for launch tier chosen |
| **Priority** | **P1–P2** |
| **Blocks first live site?** **Y** for “pilot acceptance”; **N** for internal first publish |

---

## D. Phased execution plan

Sequence follows Phase 1 critical path (staging E2E → renderer → hosting) with Nov 30 intent (marketing + staging AI before full product). **GrapesJS (Phase 4):** may start once stable SiteSpec exists from Phase 1 (**STG-E2E-1** or approved import); **TMPL-ASSOC-1** (Phase 3) is **not** required; parallel with Phase 5; mandatory before first publish only if **OD-8** says so.

| Phase | Name | Goal | Key milestones |
|-------|------|------|----------------|
| **1** | Staging SaaS journey | Prove connected platform on staging | **STG-E2E-1**; marketing CTA bridge (staging profile) |
| **2** | SaaS MVP foundation | Production policy + entitlements | **ENT-FREE-1**; I1/I2 prod **DECISION**; account lifecycle — **parallel** to Phase 1 once underway; **never** blocks **STG-E2E-1** |
| **3** | Template Lab & SiteSpec | Consistent template + SiteSpec | Project template association; versioning rules |
| **4** | Visual editor | Optional human edit | GrapesJS + adapter + save/revisions |
| **5** | Renderer & preview | See site before publish | Static renderer; preview URL |
| **6** | Publishing & hosting | First public customer URL | Publish workflow; **`*.gosme.my`**; immutable release + rollback |
| **7** | Conversion & ops | WA + inquiries + ops | WhatsApp in renderer; monitoring/support |
| **8** | Pilot | Real customer | Acceptance testing; remediation |
| **9** | Public launch | Controlled go-live | **Mode B (default):** OD-11 B; W1 OFF; no prod AI; **PROD-I1-2-GATE** iff **OD-1** prod API else staging-only scope doc → **LAUNCH-READY-1** → go-live. **Mode A:** OD-11 A intent → I4.28 auth → Gate 2 exec (not auth alone) → **GATE2-EXEC-1** evidence → **PROD-I1-2-GATE** iff **OD-1** prod API → **LAUNCH-READY-1** → go-live. **PROD-I1-2-GATE** ≠ **GATE2-EXEC-1**. Detail: §D Phase 9 bullets. |

### Phase 1 — Staging SaaS journey

- **Milestones:** STG-E2E-1 (register → verify → onboard → project → design-gen on staging W1); MKT-STG-BRIDGE (CTAs + `VITE_SAAS_*`).
- **Out of scope:** Renderer, publish, prod W1, W2.

### Phase 2 — SaaS MVP foundation

- **Sequence:** **May run in parallel** once Phase 1 is underway — **no** serial dependency on Phase 1 completion and **no** dependency that blocks **STG-E2E-1**. Onboarding already creates a **`free` subscription** (I2 — **DONE — VERIFIED** in code); **ENT-FREE-1** adds **owner-approved quota enforcement** per **OD-3**, distinct from “subscription row exists.”
- **Milestones:** ENT-FREE-1 (quota enforcement per **OD-3**); PROD-I1-2-GATE (documented production E2E if in scope); SPA-HOST-DECISION implemented in routing.
- **Out of scope:** Grow billing, Gate 2 ON without I4.28.

### Phase 3 — Template Lab and SiteSpec

- **Milestones:** TMPL-ASSOC-1; SITESPEC-VERSION-POLICY doc + tests for breaking changes.

### Phase 4 — Visual editor

- **Milestones:** GJS-MVP-1 (load/save SiteSpec); GJS-AUTOSAVE-1.
- **Start when:** Stable SiteSpec from **STG-E2E-1** or owner-approved import/equivalent — **not** contingent on **TMPL-ASSOC-1** (Phase 3 optional).
- **Parallel:** May run alongside Phase 5 renderer.
- **First publish:** **OD-8** — GrapesJS is **not** a mandatory first-publish dependency unless owner explicitly requires edit-before-publish.

### Phase 5 — Renderer and preview

- **Milestones:** RENDER-MVP-1; **PREVIEW-URL-1** (authenticated in-platform preview; **no** separate customer-facing temp domain required).

### Phase 6 — Publishing and customer hosting

- **Milestones:** PUB-IMMUTABLE-1; HOST-SUBDOMAIN-1 (`*.gosme.my`); PUB-ROLLBACK-1.

### Phase 7 — Customer conversion and operations

- **Dependencies:** Phase **6** complete (publish + hosting available).
- **Milestones:** OPS-PILOT-1 (**required before Phase 8 sign-off**); WA-CTA-1 (if in pilot scope).

### Phase 8 — Pilot

- **Dependencies:** First live website checklist (§I) accepted; **OPS-PILOT-1** accepted.
- **Milestones:** PILOT-1 customer engagement; **PILOT-SIGNOFF**.

### Phase 9 — Public launch

- **Dependencies:** **PILOT-SIGNOFF** accepted — **or** documented **OD-12** waiver (owner only; not assumed). **OD-11** + **OD-1** scope recorded before **LAUNCH-READY-1**.

**Mode B — default restricted launch**

1. **OD-11** Mode B recorded.
2. Production W1 remains **OFF**; no production AI capability claimed.
3. **PROD-I1-2-GATE** only if **OD-1** includes production API; otherwise owner-approved **staging-only** scope and limitations documented.
4. **LAUNCH-READY-1** → controlled go-live. **No Gate 2.**

**Mode A — production AI launch**

1. **OD-11** Mode A **intent** recorded (not authorization).
2. Separate **I4.28** owner authorization obtained (authorization ≠ Gate 2 completion).
3. Gate 2 **execution** through approved governance process.
4. Production W1 and operating path **verified** with fresh evidence (**GATE2-EXEC-1**).
5. **PROD-I1-2-GATE** if and only if **OD-1** includes production API (separate gate from **GATE2-EXEC-1**).
6. **LAUNCH-READY-1** → controlled go-live.

This document does not execute Gate 2 or modify I4.28.

**Change from Nov 30 roadmap ordering:** Nov 30 bundled “renderer; GrapesJS; hosting” under Fasa D without phasing. This roadmap **splits renderer/hosting before pilot**; GrapesJS is **parallel/conditional** after Phase 1 SiteSpec (**OD-8** for edit-before-publish only).

---

## E. Critical path and parallel work

### Serial dependencies — first live customer website (technical publish path)

Does **not** require **TMPL-ASSOC-1** if SiteSpec is already available via **STG-E2E-1**, owner-approved **import**, or equivalent documented source (see Section I checklist).

```text
STG-E2E-1 (+ MKT-STG-BRIDGE as needed) → SiteSpec in DB → RENDER-MVP-1 → PREVIEW-URL-1 → PUB-IMMUTABLE-1 → HOST-SUBDOMAIN-1 → PUB-ROLLBACK-1
```

**PUB-ROLLBACK-1** is **mandatory** for first live customer website completion (Section B, §F, §I).

**TMPL-ASSOC-1:** optional parallel / Phase 3 — **not** on this serial chain.

### Serial dependencies — pilot customer sign-off

```text
(first live website path incl. PUB-ROLLBACK-1 accepted) → OPS-PILOT-1 → PILOT-SIGNOFF
```

**OPS-PILOT-1** follows Phase **6** (publish/hosting). It is a **prerequisite** for **PILOT-SIGNOFF** (§F).

### Serial dependencies — public launch (intended sequence)

```text
PILOT-SIGNOFF (or OD-12) → OD-11 + OD-1 scope recorded
  Mode B: → [PROD-I1-2-GATE if OD-1 prod API] | [staging-only doc if not] → LAUNCH-READY-1 → go-live
  Mode A: → I4.28 authorization → Gate 2 execution verified → [PROD-I1-2-GATE if OD-1 prod API] | [staging-only doc if not] → LAUNCH-READY-1 → go-live
```

**OD-11** before **LAUNCH-READY-1**. **PROD-I1-2-GATE** is **not** universal — only when **OD-1** includes production API. **Mode A** requires Gate 2 **execution verified** before **LAUNCH-READY-1** may accept production AI; authorization alone is insufficient.

**OD-12:** Owner may waive **PILOT-SIGNOFF** before public launch with written scope/limitations — **not** the default; checklist records waiver if used.

Marketing bridge runs **with** STG-E2E-1 where acquisition is in scope; **Phase 2 / ENT-FREE-1** does **not** precede or block STG-E2E-1.

### Safe parallel work

| Work | Parallel with |
|------|----------------|
| Template gallery / catalogue maintenance | Phases 1–3 |
| GrapesJS spike (Phase 4) | Phase 5 renderer |
| **Phase 2 ENT-FREE-1** / **PROD-I1-2-GATE** prep | Independent parallel track — **no** edge to Phase 5 renderer |
| Marketing inquiry email (Fasa E) | Phases 1–2 |
| OpenRouter manual reconciliation (I4.29) | Any |
| PR housekeeping (#49, #58, …) | Any (**DECISION REQUIRED**) |
| Traefik I4.8B execution | Staging/proxy only — not prod W1 |

### Milestones requiring owner decisions

| Milestone | Decision |
|-----------|----------|
| STG-E2E-1 / MKT-STG-BRIDGE | SaaS app URL and auth model (SPA domain, cookies vs bearer) |
| PROD-I1-2-GATE | **OD-1** launch scope — production customer API and whether I2/I3 steps are in the E2E script |
| **OD-13** | Written approval to accept **OPS-PILOT-1 partial** (alerting deferred) |
| GJS-MVP-1 vs RENDER-MVP-1 order | Editor required before first publish? |
| HOST-SUBDOMAIN-1 | **OD-6** hosting stack (**OPEN**); URL pattern **decided** — `*.gosme.my` ([decision doc](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md)) |
| **OD-11** | Production AI at launch (mode A) vs restricted launch (mode B) |
| **OD-4** / **I4.28** | Mode A: authorization **and** Gate 2 execution evidence (distinct steps) |
| **OD-12** | Waive **PILOT-SIGNOFF** before public launch (non-default) |
| W2 activation | Async vs sync-only through pilot |

### Work that must remain deferred (unless authorised)

| Item | Reason |
|------|--------|
| Production W1 ON | PMR v1.12 / I4.28 |
| W2 publish workflow | I4.31 — inactive |
| Custom domains + full SSL automation | Section H |
| Grow/pro/elite commercial billing | Post free-plan MVP |
| Supabase as live DB path | Disengaged per AGENTS.md — Central PG only |

```mermaid
flowchart LR
  subgraph criticalPath [Critical path — renderer and publish]
    P1[Phase 1 STG E2E] --> P5[Phase 5 Renderer]
    P3[Phase 3 Template] -. optional .-> P5
    P4[Phase 4 Editor] -. optional .-> P5
    P5 --> P6[Phase 6 Publish plus PUB-ROLLBACK-1]
    P6 --> P7[Phase 7 OPS-PILOT-1]
    P7 --> P8[Phase 8 PILOT-SIGNOFF]
  end
  P2[Phase 2 Entitlements ENT-FREE-1]
  P8 --> OD11[OD-11 recorded]
  P8 -. OD-12 waiver non-default .-> OD11
  OD11 -->|Mode B default| MB[Mode B prod W1 OFF]
  OD11 -->|Mode A intent| MA[Mode A intent not authorization]
  MB --> OD1{OD-1 prod API}
  MA --> I428[I4.28 authorization obtained]
  I428 --> G2V[Gate 2 execution verified]
  G2V --> OD1
  OD1 -->|Yes| PG[PROD-I1-2-GATE accepted]
  OD1 -->|No staging-only| SDOC[Staging-only scope documented]
  PG --> LR[LAUNCH-READY-1]
  SDOC --> LR
  LR --> GoLive[Phase 9 controlled go-live]
```

**Note:** **Phase 2** (`ENT-FREE-1`, production policy) is an **independent parallel workstream** — no arrow to Phase 5; it does **not** block **STG-E2E-1** or the renderer/publish critical path.

---

## F. Milestone acceptance gates

Each gate is **testable**; owner signs acceptance in Section I checklist.

| ID | Milestone | Acceptance criteria (all required) |
|----|-----------|-----------------------------------|
| **STG-E2E-1** | Staging SaaS journey | (1) New user registers on staging API. (2) Email verification completes (test inbox). (3) Onboarding returns 201 with tenant + `free` subscription. (4) Project 201. (5) Design-generation returns success with delivery not `unknown` stub on staging; SiteSpec validators PASS. (6) Evidence log: user id, project id, generation id, timestamp. (7) No production env change. |
| **MKT-STG-BRIDGE** | Marketing → staging SaaS | (1) Staging build has `VITE_SAAS_*` set. (2) Primary CTA does not only route to `/akan-datang`. (3) `npm test` pass. (4) marketing-verify CI pass on integrating commit. |
| **ENT-FREE-1** | Free entitlements | (0) **OD-3** table signed before acceptance listing each enforced dimension and **numeric approved values** (no assumed defaults). Dimensions: **(a) AI generation quota** — max completed design-generations per subscription/account per owner period; **(b) page quota** — owner-approved max `page_count` (must be ⊆ F1 technical {1,2,3}; technical validator unchanged); **(c) edit quota** — **only if** owner includes edits in Free-plan scope for this gate — else **deferred** to **ENT-EDIT-1** / Section H (not accepted under ENT-FREE-1). (1) Exceeding **(a)** returns documented 4xx. (2) Exceeding **(b)** returns documented 4xx. (3) Exceeding **(c)** if in scope returns documented 4xx. (4) PHPUnit **parameterized** to approved **OD-3** values for **every dimension listed in (0)**. **Not a prerequisite for STG-E2E-1.** I2 **`free` subscription** creation alone does not satisfy this gate. |
| **TMPL-ASSOC-1** | Template on project | (1) Create project with template id from catalogue. (2) Generation payload uses project template. (3) Unknown template id rejected. |
| **RENDER-MVP-1** | Renderer | (1) ≥3 fixture SiteSpecs render without error. (2) Output is static HTML/CSS/JS. (3) Automated snapshot or structural test in CI. |
| **PREVIEW-URL-1** | Preview | (1) **Authenticated in-platform** preview (or equivalent architecture) returns HTTP 200 for authorized project member. (2) Non-owner receives 403. (3) Preview matches renderer output hash. **No** separate customer-facing temporary domain required. |
| **PUB-IMMUTABLE-1** | Publish | (1) Publish creates immutable release id. (2) Public URL **`{slug}.gosme.my`** serves published artefact. (3) Republish creates new id; old id still retrievable for rollback. |
| **HOST-SUBDOMAIN-1** | Hosting | (1) HTTPS valid on **`*.gosme.my`** (wildcard DNS + TLS per [domain decision](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md)). (2) Documented DNS/TLS implementation steps completed (**implementation NOT STARTED** until owner authorizes). |
| **PUB-ROLLBACK-1** | Rollback | (0) Owner-approved **RTO target** documented (numeric/timebound) before acceptance — **this roadmap does not set an RTO value**. (1) Rollback command restores previous release. (2) Exercise demonstrates **`{slug}.gosme.my`** serves rolled-back content within the documented RTO. |
| **GJS-MVP-1** | Editor MVP | (1) Load project SiteSpec in editor. (2) Save persists. (3) Reload shows edit. (4) Unauthorized user denied. |
| **OPS-PILOT-1** | Pilot ops | **Prerequisite:** Phase 6 publish/hosting milestones accepted. **Full acceptance** (all required): (1) Published **runbook** for failed generation and failed publish recovery. (2) **Backup/restore drill** with evidence (restore + republish). (3) **Publish-failure alerting:** synthetic publish failure produces alert — **test evidence** attached. **Partial acceptance (only with OD-13):** (1) and (2) satisfied; (3) **NOT VERIFIED** — owner **written approval** (**OD-13**) to defer alerting; **outstanding risk** recorded in ops doc; checklist marks `OPS-PILOT-1 partial — alerting NOT VERIFIED`. Partial acceptance **does not** satisfy full **OPS-PILOT-1** and **must not** be documented as full. **No** assumed owner approval. |
| **PROD-I1-2-GATE** | Production customer E2E | **Required iff** **OD-1** includes production API in launch customer path — **independent of Mode A/B** and **independent of Gate 2**. **Not required** when **OD-1** approves staging-only scope (exception documented). (1) Documented script on **`api.vividworks.my`**: register → verify → login (and onboarding/project if **OD-1** includes I2/I3). (2) Fresh evidence log — **not** A6 checklist alone. (3) Does **not** by itself authorize production W1; production AI additionally requires **Mode A** + I4.28 + Gate 2 verification before **LAUNCH-READY-1** accepts prod AI. |
| **GATE2-EXEC-1** | Gate 2 execution (**Mode A only**) | **Required iff** **OD-11 mode A** before **LAUNCH-READY-1** may claim production AI. (1) **I4.28** owner authorization recorded. (2) Gate 2 **execution** completed through approved governance process — **not** assumed from authorization. (3) Production W1 forwarding state and operating path **verified** with fresh evidence per applicable PMR/I4 records. (4) This roadmap does **not** execute or verify — owner/ops evidence only. |
| **PILOT-SIGNOFF** | Pilot customer | (0) **OPS-PILOT-1** — **full** acceptance, **or** partial with **OD-13** on file. (0b) Written sign-off **must state** whether publish-failure alerting was verified; if partial/OD-13, **must not** claim alerting verified. (1) Pilot customer URL accessible. (2) Written acceptance from owner + customer. |
| **LAUNCH-READY-1** | Public launch | (0) **PILOT-SIGNOFF** **or** **OD-12** waiver. (1) **OD-11** recorded **before** acceptance. (2) **OD-1** launch scope recorded and owner-approved. (3) **PROD-I1-2-GATE** accepted **if and only if** **OD-1** requires production API; if staging-only scope approved, exception and limitations documented (**PROD-I1-2-GATE** N/A). (4) **If Mode B:** prod W1 **OFF**; no production AI capability claimed in launch profile. (5) **If Mode A:** **GATE2-EXEC-1** satisfied with evidence — production AI **not** accepted on intent or authorization alone. (6) Section I “Public SaaS launch” rows checked. (7) PMR posture reviewed. (8) Production CTA profile documented. No criterion marked verified without evidence. |

---

## G. Risks and owner decisions

| ID | Topic | Status | Notes |
|----|--------|--------|-------|
| **OD-1** | Production **I1/I2** scope and activation timing — drives whether **PROD-I1-2-GATE** is mandatory | **APPROVED (GOSME)** 2026-12-14 | Launch-scope doc; **PROD-I1-2-GATE** **PASS** 2026-12-14 |
| **OD-13** | Defer **OPS-PILOT-1** publish-failure alerting (partial acceptance) | **DECISION REQUIRED** | Non-default; outstanding risk; **PILOT-SIGNOFF** must not imply alerting verified |
| **OD-2** | SaaS **SPA hosting domain** and Sanctum/cookie strategy | **PARTIAL (GOSME)** 2026-12-14 | Hostname **`gosme.my`** — `GOSME-OD-2-SAAS-HOST-2026-12-14.md`; CORS/cookies **OPEN** |
| **OD-3** | **Free-plan quota table** — AI generation max; page max (within F1 {1,2,3}); whether edit quota is in **ENT-FREE-1** or deferred to **ENT-EDIT-1** | **APPROVED** 2026-12-14 — `GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md` | **ENT-FREE-1** tests parameterized to approved values |
| **OD-12** | **Waive PILOT-SIGNOFF** before public launch | **DECISION REQUIRED** | Default: **PILOT-SIGNOFF** required for Phase 9; waiver is explicit, written, non-default |
| **OD-4** | **Mode A:** I4.28 authorization + Gate 2 **execution** timing/evidence | **DECISION REQUIRED** | Authorization ≠ execution; see **GATE2-EXEC-1** |
| **OD-11** | **Public launch mode** — production AI (A) vs restricted (B) | **APPROVED — Mode B (GOSME)** 2026-12-14 | Same launch-scope doc; **GATE2-EXEC-1** N/A until mode A |
| **OD-5** | **W2** async vs sync-only | **DECISION REQUIRED** | I4.31 — **BLOCKED** default |
| **OD-6** | **Customer hosting** — URL pattern vs infrastructure | **PARTIAL — OWNER DECIDED** | **URL:** `{slug}.gosme.my` / `*.gosme.my` ([decision](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md)). **Hosting stack** (origin/CDN/storage): **OPEN** — blocks **HOST-SUBDOMAIN-1** implementation |
| **OD-7** | **TLS / custom domains** | **PARTIAL — OWNER DECIDED** | **Platform** wildcard TLS for `*.gosme.my`: agreed direction; **DNS/TLS NOT STARTED**. **Third-party custom domains:** defer Section H unless pilot needs |
| **OD-8** | **GrapesJS before first publish?** | **APPROVED — N** (12 Dec 2026) | Recorded in `GOSME-OWNER-DECISIONS-2026-12-12.md`; spike only; **not** MVP publish blocker |
| **OD-9** | Stale **open PRs** (#49, #48, #58, …) | **DECISION REQUIRED** | Housekeeping |
| **OD-10** | **OpenRouter** invoice match | **NOT VERIFIED** | I4.29 manual |

**Risks (no owner decision yet):**

- Confusing staging vs production AI spend — mitigate via PMR v1.12 discipline.
- Workflow doc still references **Supabase staging** — may mislead implementers (see Section conflicts).
- Preview **503** in CI history — environmental; monitor marketing-verify.

---

## H. Deferred scope (not required for first live customer website)

| Item | Rationale |
|------|-----------|
| W2 async workflow activation | I4.31; sync staging path sufficient for first SiteSpec |
| **Production Gate 2 / W1 ON** | **Deferred by default** (PMR v1.12 — prod W1 **OFF**). Eligible only via **Mode A:** (1) **OD-11** Mode A intent, (2) separate **I4.28** authorization, (3) Gate 2 **execution** per governance, (4) **GATE2-EXEC-1** fresh evidence. **OD-11 intent alone** does not authorize W1 ON; **I4.28 authorization alone** does not establish Gate 2 completion. Staging W1 remains for build/E2E only. |
| Grow/pro/elite billing and paid entitlements | Beyond free-plan MVP definition |
| Third-party **custom domains** and automated BYO-domain SSL lifecycle | **Platform** `*.gosme.my` decided; bring-your-own-domain out of MVP unless pilot requires |
| Full industry taxonomy and template packs | Six templates sufficient for pilot |
| Advanced WhatsApp (quotation workflows, Business API) | Basic `wa.me` can follow renderer |
| GrapesJS full quota/AI-edit economy | If render-only first site accepted |
| **ENT-EDIT-1** (editor edit quota enforcement) | When **OD-3** excludes edits from **ENT-FREE-1** — requires **GJS-MVP-1** or later |
| CF hardening / marketing-only extras | Nov 30 Fasa E optional |
| I4.8B Traefik execution on prod | Separate ops authorization |
| n8n workflow changes without approval | I4 boundaries |

---

## I. Overall completion checklist

Update status as milestones are accepted: `[ ]` open · `[~]` partial · `[x]` accepted.

### Free-plan MVP (staging)

- [x] STG-E2E-1 accepted (includes I2 **`free` subscription** — does **not** require ENT-FREE-1) — `GOSME-STG-E2E-1-ACCEPTANCE-2026-12-14.md`
- [x] MKT-STG-BRIDGE accepted — `GOSME-MKT-CTA-BRIDGE-GOSME-2026-12-14.md`
- [x] ENT-FREE-1 accepted (owner-approved quotas per **OD-3** — Phase **2**, parallel; not required for STG-E2E-1) — #89 / deploy runbook §5.2

### First live customer website

- [x] SiteSpec source recorded (STG-E2E-1, import, or owner-approved equivalent) — dogfood + staging probe 2026-12-14
- [x] TMPL-ASSOC-1 accepted **or** waiver documented (not required if SiteSpec source above is sufficient) — waiver per LAUNCH-READY-1
- [x] RENDER-MVP-1 accepted — `renderer/RENDER-MVP-1-IMPLEMENTATION-2026-12-09.md`
- [x] PREVIEW-URL-1 accepted — `PREVIEW-URL-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- [x] PUB-IMMUTABLE-1 accepted — `PUB-IMMUTABLE-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- [x] HOST-SUBDOMAIN-1 accepted — `HOST-SUBDOMAIN-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- [x] PUB-ROLLBACK-1 accepted (owner RTO documented) — `PUB-ROLLBACK-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- [x] OD-6 **hosting stack** recorded (**URL pattern** `*.gosme.my` — [recorded](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md))
- [x] OD-8 editor decision recorded — **N** (`GOSME-OWNER-DECISIONS-2026-12-12.md`)

### Pilot-ready

- [x] GJS-MVP-1 accepted **or** owner waiver for render-only pilot — OD-8 N waiver
- [x] OPS-PILOT-1 — **full** (runbook + drill + alerting evidence) **or** checklist line: `OPS-PILOT-1 partial — alerting NOT VERIFIED` with **OD-13** written approval on file — **FULL** `GOSME-OPS-PILOT-1-ACCEPTANCE-2026-12-14.md`; Kuma deferred `GOSME-OD-13-REDUNDANCY-WAIVER-2026-12-14.md`
- [x] PILOT-SIGNOFF accepted (sign-off text matches OPS-PILOT-1 full vs partial alerting status) — dogfood 2026-12-14

### Public SaaS launch

- [x] **PILOT-SIGNOFF** accepted **or** **OD-12** waiver documented (non-default) — dogfood
- [x] **OD-11** launch mode (A or B) recorded (**before** LAUNCH-READY-1) — **Mode B** GOSME 2026-12-14
- [x] **OD-1** launch scope recorded and owner-approved — `GOSME-LAUNCH-SCOPE-OD-1-OD-11-2026-12-14.md`
- [x] PROD-I1-2-GATE accepted **if and only if** **OD-1** requires production customer API — GOSME **PASS** 2026-12-14
- [ ] **If Mode B:** production W1 OFF confirmed; no production AI claimed — superseded by Mode A amendment 2026-12-14
- [x] **If Mode A:** I4.28 authorization recorded; **GATE2-EXEC-1** / Gate 2 execution verified with evidence (**not** authorization alone) — `GOSME-GATE2-EXEC-1-ACCEPTANCE-2026-12-14.md`
- [x] LAUNCH-READY-1 accepted (all mode-specific rows above satisfied) — `GOSME-LAUNCH-READY-1-ACCEPTANCE-2026-12-14.md`
- [x] PMR v1.12 posture unchanged or explicitly updated via governance (not via this doc) — unchanged

---

## J. Governance and document control

| Item | Statement |
|------|-----------|
| **This document** | **Proposed** replacement for planning use only. **Untracked** until owner commits. |
| **Authority for production** | [PMR v1.12 ACCEPTED](../governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md), [I4 closeout index](../operations/I4-CLOSEOUT-INDEX-2026-12-09.md), and linked I4.26–I4.31 records **remain authoritative** for W1/W2, deploy posture, and Sanctum policy. |
| **Customer site domain** | [OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md) — **RECORDED**; does not amend PMR v1.12. |
| **Plan 3 e-commerce architecture** | [PLAN-3 baseline v1.0](../architecture/PLAN-3-TECHNICAL-ARCHITECTURE-BASELINE-v1.0-2026-12-10.md) — **planning approved**; separate from free-plan → first static site critical path until owner sequences work. |
| **Phase 1 audit** | [VIVIDWORKS-CURRENT-STATE-AUDIT-2026-12-09.md](./VIVIDWORKS-CURRENT-STATE-AUDIT-2026-12-09.md) is the implementation baseline; not modified by Phase 2. |
| **PMR v1.11** | Immutable Gate 3 era; not superseded for historical acceptance. |
| **Nov 30 roadmap** | Superseded for **status** by Phase 1 audit; retained for **intent** references only. |

| Version | Date (MYT) | Author | Change |
|---------|------------|--------|--------|
| 0.1 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2 | Initial completion roadmap from Phase 1 baseline |
| 0.2 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2A | Critical path, Phase 1/2 deps, prod AI launch modes, gate precision |
| 0.3 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2B | Rollback path, Mermaid 6–9, P1/P2 parallel, ENT-FREE-1 / OPS-PILOT-1 alignment |
| 0.4 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2C | Phase 2 standalone dependency, OD-11 launch order, OPS-PILOT-1 full/partial acceptance, OD-13 and production E2E scope |
| 0.5 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2D | Mode A Gate 2 execution dependency and conditional PROD-I1-2-GATE launch sequencing |
| 0.6 (proposed) | 2026-12-09 | Cursor Cloud Agent — roadmap Phase 2E | Phase 9 launch summary, Section H Gate 2 deferral, GrapesJS dependency alignment |
| 0.7 (proposed) | 2026-12-10 | Cursor Cloud Agent — domain architecture update | Owner `gosme.my` / `*.gosme.my`; OD-6/OD-7 partial; PREVIEW-URL-1 / HOST-SUBDOMAIN-1 / publish gates aligned ([decision](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md)) |

---

## Source document conflicts and gaps

| Gap | Detail |
|-----|--------|
| **Database platform** | [WORKFLOW-FREE-PLAN-TO-WEBSITE.md](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md) (30 Nov) describes **Supabase staging**; **AGENTS.md** and PMR post-4M state **Central PostgreSQL** as canonical. Roadmap assumes **Laravel + Central PG** per current governance. |
| **Nov 30 “MVP siap”** | Defined as A1–A2 + D (marketing + staging E2E AI) — **aligned** with Phase 1 here as Phase 1–2; does **not** include first **published** website; this roadmap extends to publish/pilot explicitly. |
| **PMR v1.12 repo line** | References governance through older SHA; tip **`713494f`** — cosmetic doc drift only. |
| **W2 as “recommended prod path”** in WORKFLOW | **BLOCKED** by I4.31 unless owner reverses; roadmap uses **staging W1 sync** for build phase. |
| **Production app pin** | I4.30 Gate 1 commit on vm100 vs newer `main` laravel — **NOT VERIFIED** in Phase 1; implementation must not assume prod runs latest `main` without deploy gate. |
| **Plan 3 vs current Laravel DB** | Today: single SaaS API DB per environment on Central PG (`vividworks_staging_db` / `vividworks_production_db`). Plan 3: per-customer commerce DB + central registry — **future**; see [Plan 3 baseline](../architecture/PLAN-3-TECHNICAL-ARCHITECTURE-BASELINE-v1.0-2026-12-10.md). |

---

*End of proposed roadmap — await Guru and owner review before implementation or commit.*