# GOSME ACC — Phase K G1-5 Staging Ops Readiness Outline (NOT AUTHORIZED)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Criterion** | **K-Gate 1 G1-5** — staging migrate / bootstrap / `PLATFORM_ADMIN_ENABLED` plan |
| **Status** | **OUTLINE ONLY** — **no operations authorized** |

This document **prepares** what an ops-ready G1-5 checklist would contain. It does **not** authorize running migrations, bootstrap, or enabling the platform flag on staging or production.

---

## 1. Purpose

Close **G1-5** engineering gap identified in `GOSME-PHASE-K-K-GATE-1-READINESS-REPORT-v1.0.md`: move from gate-prep narrative to a **sequenced, owner-gated** staging runbook — separate from residual risk acceptance (RR).

---

## 2. Prerequisites before any staging ops (owner gates)

| # | Prerequisite | Current status |
|---|--------------|----------------|
| P1 | **K-Gate 0** — implementation scope signed | **PENDING** |
| P2 | **G1-2 – G1-4** owner acknowledgement | **PENDING** |
| P3 | **G1-6** green tests on integration branch | **PENDING** |
| P4 | Explicit **owner authorization** message for staging ops (not implied by RR ACCEPT) | **NOT GIVEN** |
| P5 | Hub DB dump / rollback gate per `hub-production-db-dump-gate.sh` policy for prod-touching work | N/A until authorized |

---

## 3. Proposed checklist sections (to author when authorized)

| Section | Content (draft headings only) |
|---------|-------------------------------|
| **3.1** | Target environment: Coolify app id `cuasxybecmgbxocno5unto0x`, `api-staging.vividworks.my` |
| **3.2** | Pre-migrate: image tag, env keys review (**names only**), backup confirmation |
| **3.3** | Migrations: Laravel platform migrations scope (from ACC branch); **no** production vm100 |
| **3.4** | Bootstrap: `PlatformBootstrapSuperAdmin` — **owner-triggered**, credentials out of band |
| **3.5** | Feature flag: `PLATFORM_ADMIN_ENABLED` on **staging only** — rollback步骤 |
| **3.6** | Smoke: platform health, staff login, inquiry read via platform path (not legacy L1) |
| **3.7** | Legacy coexistence window: L1/L2 still reachable; no retirement in G1-5 |
| **3.8** | Sign-off: owner date + rollback contact |

---

## 4. Explicit exclusions (remain unauthorized)

- Production vm100 migrate / bootstrap / flag
- `ADMIN_TOKEN` removal or L1/L2 route disable
- Admin SPA production DNS cutover
- Changing production Laravel `.env` DB URLs on live hosts

---

## 5. Related evidence

| Topic | Report |
|-------|--------|
| Staging env keys | E5 §14–§15, RR-07 ACCEPT (custody UNKNOWN) |
| API compatibility | E7 |
| Internal callers | E8 |

**Next engineering step (when owner authorizes):** Expand §3 into `GOSME-PHASE-K-G1-5-STAGING-OPS-CHECKLIST-v1.0.md` with command placeholders and owner gates — **not** part of this outline task.