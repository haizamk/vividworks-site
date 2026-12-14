# GOSME — owner decisions (5-day execution cycle)

**Date:** 12 December 2026 (UTC)  
**Owner:** Khairul  
**Status:** **RECORDED** — authoritative for this execution cycle  
**Repository:** `khairul-haizam/vividworks-site`  
**Evidence base:** `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`, `CHATGPT-HANDOFF-GOSME-PUBLISH-PHASE-B-2026-12-12.md` (audit 2026-12-12)

These decisions **do not** authorize production mutations by themselves; they guide documentation, pilot planning, and scope boundaries (including **OD-8** and staging browse).

---

## Decision register

| ID | Decision | Status |
|----|----------|--------|
| **GOSME-STAGING-BROWSE** | Staging **customer browse** URL remains **`https://demo-{slug}.gosme.my/`** (prefix `demo-` on production parent host `gosme.my`). Worker routes `demo-*` slugs to **staging** R2/KV. | **APPROVED** |
| **GOSME-NO-STAGING-SUBDOMAIN** | Do **not** restore or use **`*.staging.gosme.my`** for customer browse (ACM path declined). Interim Traefik/DNS removed 2026-12-12. | **APPROVED** |
| **OD-8** | **GrapesJS before first publish?** → **N**. First publish capability does **not** require a visual editor. | **APPROVED** |
| **GRAPES-SPIKE-ONLY** | Any GrapesJS work is an **isolated technical spike** only (e.g. branch `grapes-spike`). **Must not** ship on production API, customer staging edge, or `*.gosme.my` delivery path. | **APPROVED** |
| **GRAPES-NOT-MVP-BLOCKER** | GrapesJS is **not** a blocker for **GOSME MVP publish readiness** (render → publish → Worker delivery). | **APPROVED** |
| **GRAPES-LAST-BEFORE-FULL-PROD** | Install/setup **GrapesJS editor** as the **last** step before marketing site is **fully production-working** (after publish path stable); still **spike/isolated** until explicitly promoted — not on `*.gosme.my` delivery until owner promotes. | **APPROVED** (owner 2026-12-12) |
| **GOSME-BRAND-DOMAIN-ARCH** | **Official brand/domain architecture:** **GOSME** (`gosme.my`) = customer SaaS + sites `{slug}.gosme.my` / staging `demo-{slug}.gosme.my`; **VividWorks** (`vividworks.my`) = parent tech brand + APIs `api.vividworks.my` / `api-staging.vividworks.my`. No `*.staging.gosme.my`; no domain migration from this decision alone. | **APPROVED** (owner official 2026-12-12) |
| **OD-11** | Launch mode: **Mode B** recorded 2026-12-14; **amended to Mode A** same day — production W1 **ON** per `GOSME-OD-11-MODE-A-AMENDMENT-2026-12-14.md` | **APPROVED** |
| **OD-1** | **Launch scope:** prod API for I1/I2/I3 + GOSME publish/delivery; staging for real AI gen + `demo-{slug}` browse; GrapesJS / Gate 2 / custom domains out of scope. | **APPROVED** 2026-12-14 — same |
| **OD-2 (GOSME)** | SaaS web **`gosme.my`**; corporate **`vividworks.my`**; APIs unchanged. | **APPROVED (hostname)** 2026-12-14 — `GOSME-OD-2-SAAS-HOST-2026-12-14.md` |
| **OD-3** | Free plan (**`free`**) quotas: **1** design-generation / tenant (lifetime on free), **page_count** max **3**, **AI Edit** → **ENT-EDIT-1**. | **APPROVED** 2026-12-14 — `GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md` + `laravel/config/free-plan-entitlements.php` |
| **OD-13** | Defer Uptime Kuma UI monitors; n8n + Gmail primary for G-ALERT at launch | **APPROVED** 2026-12-14 — `GOSME-OD-13-REDUNDANCY-WAIVER-2026-12-14.md` |
| **LAUNCH-READY-1** | Controlled public launch **Mode B** (no prod AI) | **ACCEPTED** 2026-12-14 — `GOSME-LAUNCH-READY-1-ACCEPTANCE-2026-12-14.md` |
| **GATE2-EXEC-1** | Production W1 forwarding + verify `sync_completed` | **PASS** 2026-12-14 — `GOSME-GATE2-EXEC-1-ACCEPTANCE-2026-12-14.md` |

---

## Cross-references

| Document | Update |
|----------|--------|
| `docs/foundation-identity/I0-DECISION-RECORD-2026-11-27.md` | §GOSME / publishing extensions |
| `docs/governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md` | §8–9 staging browse + edge status |
| `docs/roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md` | §A.1 amendment; §6–8; **OD-8** row |
| `docs/operations/OPS-PILOT-1-PLAN-1-READINESS-2026-12-11.md` | GOSME production scope addendum |

---

## Recovery / alerting (Day 5 — documented, not approved numbers)

| ID | Status | Note |
|----|--------|------|
| **G-RTO** | **APPROVED** (2026-12-12) | Scenarios A–E in `GOSME-G-RTO-RUNBOOK-2026-12-12.md` §2 |
| **G-ALERT** | **LIVE (Gmail)** | B3 publish cron + n8n + vm100 webhook — `GOSME-N8N-GMAIL-PUBLISH-2026-12-14.md` |

## Explicit non-decisions (unchanged)

- **OD-2** Sanctum/CORS engineering for browser SPA on **gosme.my** — **OPEN** (hostname decided)
- **ENT-FREE-1** acceptance sign-off — **DONE** (2026-12-14) — merged **#89**; prod quota **422** verified post–CTA deploy (`GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md` §5.2)
- **OD-13** — **APPROVED** 2026-12-14 (Kuma deferred; see waiver doc)
- **Customer pilot slug** for Day 4 — technical pilot `gosme-pilot-khairul-dec12` executed; **PILOT-SIGNOFF** **DONE (dogfood)** `vividworks.gosme.my` — 2026-12-14