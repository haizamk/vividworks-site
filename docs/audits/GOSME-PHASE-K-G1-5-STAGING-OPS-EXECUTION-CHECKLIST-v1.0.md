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
| B1 | Staging image/commit = approved `main` | ☑ | `b7e4ac5…` deployed 2026-12-17 |
| B2 | Review staging `.env` **key names** | ☑ | Platform API enabled key **true** (Coolify `.env`) |
| B3 | Backup policy acknowledged | ☐ | Hub production dump N/A; staging snapshot optional |
| B4 | Maintenance window / rollback contact | ☐ | Owner-scheduled |
| B5 | RR / legacy consumers unchanged | ☑ | No retirement in this window |

**Precheck:** `./scripts/gosme-g1-5-staging-precheck.sh` (post-deploy log in execution record v1.1)

| Probe | Before | After |
|-------|--------|-------|
| Health | **200** | **200** |
| Legacy inquiries | **401** | **401** |
| Platform login `{}` | **404** | **422** |

---

## C. Migration (plan §5) — **DONE** (staging)

| Step | Action | Done |
|------|--------|------|
| 5.1 | Maintenance note | ☐ (implicit ops window) |
| 5.2 | Platform migrations on **staging** DB only | ☑ | 4 migrations (incl. `platform_staff`, `platform_audit_events`, `account_status`) |
| 5.3 | `migrate:status` logged | ☑ | execution record |
| 5.4 | Smoke /health before bootstrap | ☑ | **200** |

---

## D. Bootstrap superuser (plan §6) — **DONE** (staging)

| Step | Action | Done |
|------|--------|------|
| 6.1 | Bootstrap artisan on staging container | ☑ | `staff_id=01a28633-8db8-72b7-bde5-9d62fd2c83c3` (SUPER_ ops role) |
| 6.2 | Credentials OOB | ☐ | Staging user created for designated email; password **not** in repo/chat |
| 6.3 | Staff login smoke | ☑ | Wrong password → **422** (route + auth) |

---

## E. Feature flag (plan §7) — **DONE** (staging)

| Step | Action | Done |
|------|--------|------|
| 7.1 | Platform API `enabled` env **true** on staging only | ☑ | Laravel platform enabled config → **on** in container |
| 7.2 | Platform routes + legacy L1/L2 coexistence curls | ☑ | login **422**; inquiries **401** |
| 7.3 | Rollback steps documented in Coolify | ☐ | Set enabled **false** + prior image tag per plan §9 |

---

## F. Verification (plan §8) — **DONE** (staging, 2026-12-18)

| Check | Result |
|-------|--------|
| Platform auth / K5 matrix | ☑ see `GOSME-PHASE-K-K5-STAGING-BROWSER-EXECUTION-RECORD-v1.0.md` |
| Legacy L1 coexistence | ☑ `./scripts/gosme-g1-5-staging-legacy-coexistence.sh` — anon **401**; bearer **200** |
| Throttle restored | ☑ `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=60` on Coolify staging |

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