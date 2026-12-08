# I3 — Production F1 auth gate checklist (draft)

**Date:** 8 December 2026 (MYT)  
**Target:** `https://api.vividworks.my` — `POST /api/ai/design-generations` only  
**Pattern:** After [I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md](./I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md)  
**Status:** **DRAFT — no production Laravel deploy or F1 gate change authorized**

`POST /api/ai/design-callback` stays **secret-token** auth on prod (unchanged).

---

## Preconditions

| # | Gate | Status |
|---|------|--------|
| G1 | I3 on canonical `main` + PHPUnit green | **Done** (PR #44, `0701c68`+) |
| G2 | Staging deploy from `vividworks-site` `main` + Coolify `Dockerfile.laravel` | **Done** — image `774e68a…` |
| G3 | Staging HTTP B1–B6 acceptance | **Done** — `I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md` |
| G4 | I2 on production (routes + 12 migrations) | **Blocked** — separate [I2 production gate](./I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md); prod today **8** migrations, F1 **public** |
| G5 | Owner **explicit** approval for prod I3 deploy | **Not requested** |
| G6 | Logical backup immediately before prod deploy (if migrate bundled) | **N/A until I2** — I3 is code-only if I2 already live; else coordinate with I2 G6 |
| G7 | n8n / W2 invoke paths reviewed for Bearer token | **Owner** — see [I3-N8N-AND-CALLBACK-BOUNDARY.md](./I3-N8N-AND-CALLBACK-BOUNDARY.md) |

**Recommendation:** Ship **I2 prod gate first**, then **I3** in the same or next deploy so SaaS users never see public F1 on prod.

---

## Expected production state today

| Item | Expected |
|------|----------|
| F1 invoke | **Public** (no `auth:sanctum`) |
| F1 callback | Token middleware |
| Migrations | **8** |
| Legacy `generations` rows | Unchanged read/callback behaviour |

---

## Execute sequence (when G5 approved)

1. Deploy Laravel artifact from approved `main` (includes I3 + `redirectGuestsTo` fix `774e68a`).  
2. If I2 not yet on prod: run I2 migrate sequence **first** (4 migrations → **12** total).  
3. `config:clear` / cache per vm100 practice.  
4. Smoke prod (read-only where possible):  
   - `GET /api/health` → **200**  
   - Anonymous `POST /api/ai/design-generations` (JSON, no `Accept`) → **401**  
   - Callback wrong secret → **401**  
5. Record commit + smoke in execution doc (new `I3-PRODUCTION-EXECUTION-*.md`).

---

## Out of scope

- Mandatory non-empty `project_id` on every invoke (future gate).  
- Marketing registration CTA.  
- Staging Coolify changes (already canonical SoT).

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-08 | Initial draft after staging B1–B6 |