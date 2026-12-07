# I2 — repository consolidation report

**Date:** 8 December 2026 (MYT)  
**Task:** Port staging I2 into canonical `vividworks-site` — **code + tests only**  
**Status:** PR ready for owner review — **no deploy, no migrate on shared DB**

---

## 1. Source comparison

| Source | I2 code | Notes |
|--------|---------|--------|
| `vividworks-site` `main` (pre-PR) | **None** | 8 migrations only |
| Staging API container | **Full I2** | Batch 4 applied; routes live |
| `haizamk/stitch-vividworks` `development-stitch` | **Full I2** | Used to verify file parity (GitHub) |
| This branch | **Ported** | Matches stitch schema + staged behaviour deltas documented |

Staging was **not** accessed for this port (no SSH / no DB) per task boundary; stitch GitHub + prior read-only audit artifacts used.

---

## 2. Files ported / created / modified

See [I2-IMPLEMENTATION-CHANGELOG.md](./I2-IMPLEMENTATION-CHANGELOG.md).

**Count:** 4 migrations, 4 models, 2 controllers, 2 support classes, 1 route file modified, 1 test file added, 4 new docs + 6 prior spike docs retained.

---

## 3. Decisions preserved

- **D-PROJECT-COL** — `projects.project_id` (text, unique) + `public_id` (uuid); generator `vw_{slug8}_{ulid}`.
- **D-TENANT-RES** — `PersonalTenantResolver`; no `X-Tenant-Id`.
- **D-PHASE-SUB** — `free` / `active` on onboarding.
- **D-EMAIL-V** — **`verified`** on onboarding and projects (stricter than current staging deploy).
- **D-ONBOARD-PHASE** — separate from register; no auto tenant on register.
- **F1** — no FK to `projects`; no payload changes.

---

## 4. Differences from staging

| Area | Staging | This repo |
|------|---------|-----------|
| Onboarding auth | Sanctum only | Sanctum + **verified** |
| Unverified onboard | Could create tenant | **403**, no rows |
| Onboarding race | Single pre-check | Pre-check + in-transaction recheck |

---

## 5. Design review

See [I2-IDEMPOTENCY-AND-CONSTRAINT-REVIEW.md](./I2-IDEMPOTENCY-AND-CONSTRAINT-REVIEW.md).

**Outstanding (proposal only):** DB unique for one personal tenant per user; partial unique active subscription per tenant; advisory lock for concurrent onboard.

---

## 6. Tests

See [I2-TEST-RESULTS.md](./I2-TEST-RESULTS.md) — **105/106** passed (1 pre-existing skip).

---

## 7. I0 documentation

Recommend formal I0 amendment (D-PROJECT-COL / D-TENANT-RES → APPROVED) — **not** included in this PR code.

---

## 8. Boundary confirmation

| Check | Status |
|-------|--------|
| No `artisan migrate` on staging/production | ✅ |
| No staging/prod DB access this task | ✅ |
| No vm100 SSH | ✅ |
| No deployment | ✅ |
| No I3 / F1 contract changes | ✅ |

---

## 9. Next gate (owner)

1. Review PR.  
2. Approve **staging deploy** from `vividworks-site` build (Coolify source alignment).  
3. **Do not** run prod I2 migrate until separate Production I2 gate.

---

## 10. Related documents

Spike (7 Dec): `I2-STAGING-AUDIT-REPORT.md`, `I2-DATABASE-MIGRATION-SPIKE.md`, `I2-API-CONTRACT-PROPOSAL.md`, `I2-F1-COMPATIBILITY-REPORT.md`, `I2-STAGING-ACCEPTANCE-CHECKLIST.md`, `I2-MIGRATION-ROLLBACK-PLAN.md`.