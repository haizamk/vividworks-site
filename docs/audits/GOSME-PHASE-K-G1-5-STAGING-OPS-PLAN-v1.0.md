# GOSME ACC — G1-5 Staging Operations Plan (NOT AUTHORIZED)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Supersedes outline** | `GOSME-PHASE-K-G1-5-STAGING-OPS-READINESS-OUTLINE-v1.0.md` (outline retained) |
| **Status** | **OPS-READY PLAN — AWAITING OWNER APPROVAL** — **no execution authorized** |

---

## 1. Purpose and scope

Provide a **complete**, owner-gated staging runbook for **G1-5** / Implementation Scope **P4**. This plan **does not** authorize migrate, bootstrap, `PLATFORM_STAFF_API_ENABLED`, deploy, or production touch.

---

## 2. Target environment

| Item | Value |
|------|--------|
| **API host** | `api-staging.vividworks.my` |
| **Orchestration** | Coolify (preview VPS — see E1 verification) |
| **Coolify Laravel staging app id** | `cuasxybecmgbxocno5unto0x` (from outline — confirm at execution gate) |
| **Database** | Hub staging Postgres (Central PG policy — **no** production vm100) |
| **Dependencies** | Laravel API image from **`main`** ACC baseline; env keys reviewed **names only** before ops |

---

## 3. Prerequisites (owner gates — all required)

| # | Gate | Status at plan preparation |
|---|------|----------------------------|
| 1 | **S7** signed (`IMPLEMENTATION-SCOPE-APPROVAL` §6) | **PENDING** |
| 2 | **G1-2 – G1-4** owner acknowledgement | **PENDING** |
| 3 | **G1-6** / P3 CI policy satisfied or owner-approved alternative | **Open** |
| 4 | **This plan** owner-approved (P4) | **PENDING** — signature §10 |
| 5 | Explicit **staging ops authorization** message (separate from RR ACCEPT) | **NOT GIVEN** |
| 6 | Hub DB dump gate if policy requires (`hub-production-db-dump-gate.sh`) | N/A until authorized |

---

## 4. Pre-migration checklist

1. Confirm staging image tag / commit SHA matches approved **`main`** revision.
2. Review Laravel `.env` on staging (**key names only**): `PLATFORM_STAFF_API_ENABLED`, DB URL, Sanctum, feature flags.
3. Confirm staging backup / Restic or hub backup policy per ops docs (read-only verification).
4. Confirm rollback owner contact and maintenance window (owner-scheduled).
5. Record open **UNKNOWN** consumers (RR register) — no legacy retirement in this window.

---

## 5. Migration sequence (staging only)

| Step | Action | Rollback hook |
|------|--------|---------------|
| 5.1 | Maintenance note / traffic expectation (staging users only) | Abort before migrate |
| 5.2 | Run Laravel **platform** migrations only (ACC scope) — **not** production | Restore DB snapshot if taken |
| 5.3 | Verify migration table / schema version in run log | Document down migration policy (**manual** — no auto prod) |
| 5.4 | Smoke: `php artisan migrate:status` / health endpoint | Stop before bootstrap if fail |

**Explicit exclusion:** Production vm100 migrate **forbidden** in this plan.

---

## 6. platform superuser bootstrap (staging)

| Step | Action |
|------|--------|
| 6.1 | Owner-triggered `gosme:platform-bootstrap-superuser` (or documented equivalent) |
| 6.2 | Credentials delivered **out of band** — never in git or chat logs |
| 6.3 | Verify staff login via platform path (not legacy L1) |

---

## 7. Feature flag enablement (staging only)

| Step | Action |
|------|--------|
| 7.1 | Set `PLATFORM_STAFF_API_ENABLED=true` on **staging** Laravel only after migrate + bootstrap success |
| 7.2 | Verify platform staff API routes respond; legacy L1/L2 **remain** reachable (coexistence) |
| 7.3 | **Rollback:** set flag `false`; redeploy prior image if required — document exact Coolify steps at execution gate |

---

## 8. Verification

| Area | Checks |
|------|--------|
| Platform API | Health, staff auth, permission-denied paths per matrix sample |
| Inquiries | Platform read path; dual-stack ambiguity (RR-11) acknowledged |
| Legacy coexistence | L1/L2 still respond where env allows — **no** retirement |
| Browser role-matrix | Deferred to **K5** after separate staging authorization — reference `GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` |

---

## 9. Rollback and recovery

1. Disable `PLATFORM_STAFF_API_ENABLED` on staging.
2. Redeploy last known-good container image tag.
3. Restore database from pre-migrate snapshot **if** snapshot was taken (owner decision at gate).
4. File incident note in audit folder; **do not** change production.

---

## 10. Owner approval (P4 / G1-5)

I approve this **staging operations plan** for use when separate **staging execution** authorization is granted. Approval **does not** authorize execution.

| Owner | Khairul |
| Date | __________________ |
| Signature | __________________ |

---

## 11. Related evidence

E1 Coolify · E5 staging env · E7 API compatibility · E8 internal Laravel · G1-5 outline v1.0 · Master §8 G1-5.