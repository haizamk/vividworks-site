# GOSME ACC — G1-5 staging ops execution checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Plan** | `GOSME-PHASE-K-G1-5-STAGING-OPS-PLAN-v1.0.md` |
| **Execution authorization** | Owner: *«Ok tutup pr105 dan kemudian mulakan checklist g1-5»* (Cursor, 2026-12-17) |
| **Scope** | Staging **api-staging.vividworks.my** only — **no production** |

**Env note:** Laravel platform API gate uses the env key in `laravel/.env.example` (platform block) / `config/platform.php`. Plan PDF wording may differ; ops must match live `.env` key names. Routes load via `laravel/bootstrap/app.php`.

---

## A. Prerequisites (plan §3)

| # | Gate | Status | Evidence |
|---|------|--------|----------|
| 1 | S7 §6 signed | ☑ | PDF manifest |
| 2 | G1-2 – G1-4 ack | ☑ | Gate prep PDF |
| 3 | G1-6 / P3 policy | ☑ | Option A + CI mirror |
| 4 | G1-5 plan approved (P4) | ☑ | Signed plan PDF |
| 5 | Explicit staging ops authorization | ☑ | Owner message above |
| 6 | Hub dump gate (if required) | ☐ | Run `hub-production-db-dump-gate.sh` **before migrate** when owner confirms |

---

## B. Pre-migration (plan §4)

| # | Check | Status | Notes |
|---|-------|--------|-------|
| B1 | Staging image/commit = approved `main` | ☐ | After Origin **#105** merge — redeploy staging Laravel to merge commit |
| B2 | Review staging `.env` **key names** | ☐ | Needs Coolify UI or host with container access (preview SSH user: **no docker.sock**) |
| B3 | Backup policy acknowledged | ☐ | Owner confirms snapshot before migrate |
| B4 | Maintenance window / rollback contact | ☐ | Owner-scheduled |
| B5 | RR / legacy consumers unchanged | ☑ | No retirement in this window |

**Read-only agent run (2026-12-17):** `./scripts/gosme-g1-5-staging-precheck.sh` — see execution record.

| Probe | Result |
|-------|--------|
| `GET /api/health` | **200** `storage: postgres` |
| `GET /api/inquiries` (no bearer) | **401** (legacy route live) |
| Platform staff login POST | **404** (API not exposed — likely flag off and/or pre–ACC image) |

---

## C. Migration (plan §5) — **PENDING**

| Step | Action | Done |
|------|--------|------|
| 5.1 | Maintenance note | ☐ |
| 5.2 | Platform migrations on **staging** DB only | ☐ |
| 5.3 | `migrate:status` logged | ☐ |
| 5.4 | Smoke /health before bootstrap | ☐ |

---

## D. Bootstrap superuser (plan §6) — **PENDING**

| Step | Action | Done |
|------|--------|------|
| 6.1 | `gosme:platform-bootstrap-superuser` on staging container | ☐ |
| 6.2 | Credentials OOB | ☐ |
| 6.3 | Staff login smoke | ☐ |

---

## E. Feature flag (plan §7) — **PENDING**

| Step | Action | Done |
|------|--------|------|
| 7.1 | Platform API `enabled` env **true** on staging only | ☐ |
| 7.2 | Platform routes + legacy L1/L2 coexistence curls | ☐ |
| 7.3 | Rollback steps documented in Coolify | ☐ |

---

## F. Verification (plan §8) — **PENDING**

Platform auth sample, legacy coexistence, K5 browser matrix deferred until E complete.

---

## G. Blockers

| ID | Blocker | Mitigation |
|----|---------|------------|
| G1 | Preview SSH user cannot access Docker | Coolify UI redeploy / one-shot `docker exec` as ops user |
| G2 | Staging image may lag `main` (pre–#105 / #104) | Redeploy `vividworks-laravel-staging-api` after merge |
| G3 | Migrate/bootstrap need container shell | Owner or ops with Coolify exec |

---

## Automated precheck (safe)

```bash
./scripts/gosme-g1-5-staging-precheck.sh
```