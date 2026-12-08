# I2 — Production deploy gate checklist (draft)

**Date:** 8 December 2026 (MYT)  
**Target:** `https://api.vividworks.my` + Central PG `vividworks_production_db`  
**Pattern:** Mirror [I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md](./I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md)  
**Status:** **G5 executed** — see [I2-PRODUCTION-EXECUTION-2026-12-08.md](./I2-PRODUCTION-EXECUTION-2026-12-08.md)

---

## Preconditions (before `artisan migrate` on production)

| # | Gate | Status |
|---|------|--------|
| G1 | I2 on canonical `main` + PHPUnit green | **Done** (`9cdbe81`, PR #40) |
| G2 | Staging I2 deploy + D1–D7 acceptance | **Done** 8 Dec 2026 |
| G3 | Staging I3 **recommended** before prod F1 exposure | **Done** 8 Dec 2026 — B1–B6; see [I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md](./I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md) |
| G4 | 4M / Central PG backups current | **Owner attest** (hub Restic) |
| G5 | Owner **explicit** approval for prod I2 migrate | **Not requested** |
| G6 | Logical backup immediately before prod I2 migrate | **Not done** |
| G7 | vm100 Laravel artifact includes I2 code | **Not done** |
| G8 | Coolify/vm100 **not** conflated — prod API on vm100 per ops docs | Verify at execution |

---

## Expected production state today (do not change without gate)

| Item | Expected |
|------|----------|
| Laravel migrations on prod | **8** (I1 + F1 baseline) |
| I2 tables on prod | **Absent** |
| I2 routes on prod | **Absent** |
| `GET /api/health` | **200** |

---

## Execute sequence (when G5 approved)

1. Announce maintenance window (optional).  
2. Hub/pg dump — record path in execution doc.  
3. Deploy Laravel artifact from approved `main` commit (I2 code).  
4. `php artisan migrate --force` — **I2 batch only** (4 migrations).  
5. `config:clear` / cache per vm100 practice.  
6. Smoke: health 200; `migrate:status` → **12** migrations.  
7. **Do not** enable public marketing SaaS CTA until product gate.  
8. I3 on prod F1 — **separate** gate; staging proof complete — use [I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md](./I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md).

---

## Rollback

- Restore pre-migrate dump to `vividworks_production_db` **or** redeploy previous tag — **owner decision only**.  
- Do not reactivate Supabase `.env` without incident record.

---

## Out of scope (prod I2 gate)

- I3 F1 middleware on production (unless bundled explicitly in a later gate).  
- Partial unique index on `subscriptions` (optional hardening).  
- Marketing registration CTA.  
- W2 publication.

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-08 | Initial draft after staging I2 acceptance |