# OD-3 — Free plan (Starter RM0) quota table — GOSME launch

**Date (UTC):** 2026-12-14  
**Owner:** Khairul — **APPROVED** (continue launch track after **OD-11** / **OD-1** / **PROD-I1-2-GATE**)  
**Plan:** Laravel `plan_code` **`free`** (marketing name **Starter**, RM0 — `src/data/pricing.ts`)  
**Launch mode:** **OD-11 Mode B** (prod AI stub; **staging** carries real W1 spend)

**Config source (code):** `laravel/config/free-plan-entitlements.php`  
**Downstream gate:** **ENT-FREE-1** — enforcement in `FreePlanEntitlementEnforcer` + `FreePlanDesignGenerationQuotaTest` (branch `cursor/gosme-ent-free-1-2ef1`).

---

## Quota dimensions (ENT-FREE-1 scope)

| ID | Dimension | Enforce in ENT-FREE-1? | Approved value | Notes |
|----|-----------|------------------------|----------------|-------|
| **(a)** | AI design-generation quota | **Yes** | **1** per tenant | **Period:** lifetime on active **`free`** subscription (no monthly reset until plan upgrade). Count **accepted** `POST /api/ai/design-generations` rows per tenant (any terminal status after create). |
| **(b)** | Page quota (`page_count`) | **Yes** | **max 3** (min **1**) | Subset of F1 technical **{1,2,3}** — validator unchanged. Reject `page_count` **> 3** with documented **422**. |
| **(c)** | AI Edit quota | **No — deferred** | — | Marketing copy reserves **2× AI Edit**; enforcement → **ENT-EDIT-1** when GrapesJS / edit economy ships (**OD-8**, **GRAPES-LAST**). |
| — | GrapesJS manual edit economy | **Out of scope** | — | Not part of OD-3 / ENT-FREE-1 v1. |
| — | Projects per tenant | **Not in v1** | — | No numeric cap in OD-3; project policy unchanged until owner adds a row. |

---

## HTTP / product behaviour (when ENT-FREE-1 is implemented)

| Event | Expected |
|-------|----------|
| 2nd design-generation on **`free`** tenant | **422** (or documented **403**) with clear `errors` key — e.g. `quota.generation` |
| `page_count` 4+ on design-generation | **422** — `page_count` / quota message |
| Prod **`free`** invoke (Mode B) | May return `delivery_classification: unknown` — **still consumes** generation quota **(a)** once accepted |

---

## Alignment references

| Doc | Alignment |
|-----|-----------|
| `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` §2 | RM0, 1–3 pages, 1× Generate, 2× Edit (edit deferred here) |
| `src/data/pricing.ts` | Starter features `confirmed: true` for pages / aiGenerate / aiEdit |
| `GOSME-LAUNCH-SCOPE-OD-1-OD-11-2026-12-14.md` | Staging AI; prod publish path live |

---

## Owner sign-off

| Field | Value |
|-------|--------|
| Owner | Khairul Haizam |
| Date (UTC) | 2026-12-14 |
| ENT-FREE-1 implementation | **Next** — use config + this table; do not invent different numbers in code |

---

## Rejected / deferred alternatives

| Alternative | Why not |
|-------------|---------|
| Monthly reset for **(a)** on free | Marketing promises **1× AI Generate** total for Starter; lifetime simpler for MVP |
| Enforce **(c)** now without editor | No GrapesJS / edit API path in launch scope |
| `page_count` max **1** only | Conflicts with confirmed marketing **1–3 halaman statik** |