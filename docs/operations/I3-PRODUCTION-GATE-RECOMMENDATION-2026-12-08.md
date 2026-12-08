# I3 production gate — recommendation

**Date:** 8 December 2026 (MYT)  
**Inputs:** [I2 sign-off](./I2-PRODUCTION-OPERATIONAL-SIGNOFF-2026-12-08.md), [n8n readiness](./I3-N8N-WORKFLOW-READINESS-2026-12-08.md), [preflight](./I3-PRODUCTION-PREFLIGHT-2026-12-08.md), [I3 prod gate checklist](../foundation-identity/I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md)

**Fingerprints:** `main` **`461273f`** | prod **`c1679af`** | staging I3 **`774e68a`**

---

## 1. Criterion matrix

| # | Criterion | Classification | Notes |
|---|-----------|----------------|-------|
| C1 | I2 prod E2E E1–E8 | **PASS** | `461273f` execution record |
| C2 | I2 prod migrations (12) + routes | **PASS** | G5 + E2E preconditions |
| C3 | I3 on `main` + PHPUnit | **PASS** | Merged PR #44+; I3 test suite in repo |
| C4 | Staging I3 deploy | **PASS** | Image `774e68a` |
| C5 | Staging B1–B6 | **PASS** | `20261208T043636Z` run |
| C6 | I2 operational sign-off | **PASS** | This gate package |
| C7 | Owner G5 I3 prod deploy | **BLOCKED** | Not requested in this authorization |
| C8 | Prod deploy of I3 artifact | **BLOCKED** | Prod still `c1679af` |
| C9 | Prod post-deploy smoke (B1–B6) | **NOT VERIFIED** | Requires C7/C8 |
| C10 | n8n workflows calling `design-generations` | **PASS** | None found |
| C11 | W1 callback contract | **PASS** | Secret header unchanged |
| C12 | W2 production readiness | **BLOCKED** | Inactive; staging callback URL |
| C13 | Legacy `project_id` without `projects` row | **NOT VERIFIED** | Owner policy for prod traffic |
| C14 | I1 full regression on prod | **NOT VERIFIED** | Out of I2 E2E scope |
| C15 | F1 callback prod smoke | **NOT VERIFIED** | Not in I2 E2E |
| C16 | vm100 `VIVIDAI_*` env for live W1 | **NOT VERIFIED** | No config read this task |
| C17 | Marketing CTA / customer funnel | **BLOCKED** | Explicitly out of scope |

---

## 2. Verdicts (summary)

| Stream | Verdict |
|--------|---------|
| **I2 production sign-off** | **PASS** — operational for scoped SaaS journey |
| **W1 / callback readiness** | **PASS** for minimum I3 (no n8n graph changes required) |
| **W2** | **INACTIVE** — do not publish; not a gate blocker for I3 invoke-only |
| **I3 production preflight** | **PASS** (code + staging); **NOT VERIFIED** on prod |

---

## 3. Recommendation

### **READY FOR OWNER APPROVAL**

of the **next authorization step only**: explicit **I3 production G5** (deploy Laravel ≥ `774e68a` to vm100 + prod smoke B1–B6 + execution record).

This is **not** approval to deploy without a separate written G5. Until then:

### Deployment posture: **NOT READY** (execution blocked)

---

## 4. Outstanding requirements before I3 production deploy

1. **Written G5** — I3 prod deploy on vm100 (artifact SHA recorded).
2. **Deploy** — Minimum **`774e68a`** (I3 + API 401 guest fix); confirm no accidental partial tree.
3. **Prod smoke** — B1–B6 per [I3-PRODUCTION-GATE-CHECKLIST](../foundation-identity/I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md); new `I3-PRODUCTION-EXECUTION-*.md`.
4. **Legacy F1 decision** — Accept 403 for orphan `project_id` on prod or document exceptions.
5. **Direct F1 clients** — Inventory non-n8n callers of prod `design-generations` (scripts, future apps); ensure Bearer + owned project post-I3.
6. **Optional** — Fresh logical backup immediately before deploy (I2 G6 exists).
7. **W2** — Keep **off**; if ever enabled, retarget callback to `api.vividworks.my` and re-audit.
8. **Update stale checklist rows** — [I3-PRODUCTION-GATE-CHECKLIST](../foundation-identity/I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md) G4 still says “8 migrations” — align to post-I2 reality when editing next.
9. **Test user cleanup** — Separate authorization (I2 E2E rows remain).

---

## 5. Recommended next action

Khairul reviews this package, then issues **explicit I3 production G5** authorizing vm100 deploy + prod B1–B6 smoke only. No Coolify prod change required for API. Do **not** enable W2 or marketing SaaS CTA in the same window unless separately scoped.

---

## 6. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Consolidated gate recommendation |