# GOSME — launch scope (**OD-1**) and launch mode (**OD-11**)

**Date (UTC):** 2026-12-14  
**Owner:** Khairul — **APPROVED** (chat: continue OD-11 / OD-1 after **PILOT-SIGNOFF** dogfood)  
**Prerequisites met:** **PILOT-SIGNOFF** dogfood — `GOSME-PILOT-SIGNOFF-VIVIDWORKS-DOGFOOD-2026-12-14.md`  
**Authority:** [Roadmap §D Phase 9](../roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md), [PMR v1.12](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md)

This record **does not** authorize Gate 2, production W1 ON, or **`LAUNCH-READY-1`** by itself. It fixes **launch profile** and **next gates**.

---

## OD-11 — public launch mode

| Field | Decision |
|-------|----------|
| **Mode** | **B — Restricted launch** |
| **Production W1 forwarding** | **OFF** (PMR v1.12 baseline — `UnknownDesignInvokeStub`) |
| **Claim at launch** | Publish + `https://{slug}.gosme.my/` delivery; identity/onboarding/projects per **OD-1**; **no** live production AI / OpenRouter spend |
| **Mode A / Gate 2** | **Out of scope** until separate **OD-11 mode A** intent + **I4.28** + **GATE2-EXEC-1** |
| **Status** | **APPROVED** |

---

## OD-1 — production customer path & activation scope

### In scope at launch (owner-approved)

| Surface | Scope |
|---------|--------|
| **Marketing** | `https://vividworks.my` — prod build may target **`VITE_LARAVEL_API_URL=https://api.vividworks.my`** when CTAs enabled (`deploy/production/production-build.env.example`) |
| **Production API** | `https://api.vividworks.my` — **I1 / I2 / I3** as deployed on vm100 (identity, onboarding, projects, F1 routes with prod guards) |
| **Staging API** | `https://api-staging.vividworks.my` — build/E2E, **staging W1 ON** (not customer prod AI) |
| **GOSME delivery** | Production `{slug}.gosme.my`; staging browse `demo-{slug}.gosme.my` per **GOSME-STAGING-BROWSE** |
| **Publish path** | Immutable release publish + activate + unpublish — **VERIFIED** (dogfood `vividworks.gosme.my`) |
| **Ops** | **OPS-PILOT-1 FULL**, **G-RTO**, **G-ALERT** publish path + Gmail — per 2026-12-14 records |
| **Editor (GrapesJS)** | **Out of scope** — **OD-8 N**, **GRAPES-LAST-BEFORE-FULL-PROD** |

### Explicitly out of scope at launch

| Item | Note |
|------|------|
| Production **AI design-generation** (W1 forward) | **OD-11 B** — `delivery_classification=unknown` / stub acceptable |
| **Gate 2** re-enable | Deferred |
| Third-party **custom domains** | Roadmap §H |
| **`*.staging.gosme.my`** | **GOSME-NO-STAGING-SUBDOMAIN** |
| Full **ENT-FREE-1** quota enforcement | Pending **OD-3** |

### Customer journey (launch profile)

| Step | Environment |
|------|-------------|
| Register / verify / login / password reset | **Production** API + marketing routes (when CTAs live) |
| Onboarding / project | **Production** API (**I2** on prod — Dec 2026 deploy) |
| Design generation (AI) | **Staging** only for real OpenRouter/W1; prod returns **non-forwarding** posture per PMR |
| Preview browse | **`demo-{slug}.gosme.my`** (staging edge) |
| Go-live site | **`{slug}.gosme.my`** (production edge) |

**SaaS host URLs (`VITE_SAAS_*`):** still **OD-2 OPEN** — until decided, marketing may use vividworks.my auth pages or placeholder CTAs per build env.

---

## Gates after this record (not satisfied here)

| Gate | Required for **LAUNCH-READY-1**? | Status |
|------|----------------------------------|--------|
| **PROD-I1-2-GATE** | **Yes** — **OD-1** includes production API for customer register/login/onboard | **NOT STARTED** (A6 owner E2E ≠ fresh public customer script) |
| **OD-2** SPA hosting / Sanctum cookies | When marketing enables full SaaS CTAs | **OPEN** |
| **OD-3** free-plan quotas | **ENT-FREE-1** | **OPEN** |
| **LAUNCH-READY-1** checklist §I | All mode-B rows + evidence | **PARTIAL** |

---

## Owner sign-off

| Decision | Owner | Date (UTC) |
|----------|-------|------------|
| **OD-11 Mode B** | Khairul Haizam | 2026-12-14 |
| **OD-1** launch scope (this document) | Khairul Haizam | 2026-12-14 |

---

## Cross-references

| Doc | Update |
|-----|--------|
| `GOSME-OWNER-DECISIONS-2026-12-12.md` | OD-11 / OD-1 rows |
| `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md` | Launch layer / B9 pointer |
| Roadmap §I checklist | OD-11 / OD-1 rows — recorded |