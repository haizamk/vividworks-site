# GOSME ACC — G1-5 staging ops execution record

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 17 December 2026 |
| **Branch** | `cursor/g1-5-staging-execution-1e6e` |
| **Commit deployed** | `b7e4ac5fb142ead9e532c228ab665fcb7af52d6c` (**#105** on `main`) |
| **Authorization** | Owner: merge **#105** + run steps **2–4** (staging ops) |

---

## Step 2 — Redeploy api-staging

| Action | Result |
|--------|--------|
| `docker build` `vividworks-laravel-production:b7e4ac5…` on preview VPS | **OK** |
| `coolify-staging-api-redeploy.sh` | Container recreated; health **200** |
| Host | `https://api-staging.vividworks.my` |

---

## Step 3 — Migrate / bootstrap / flag

| Action | Result |
|--------|--------|
| `hub-production-db-dump-gate.sh` | **Skipped** — staging-only window (production DB untouched) |
| `php artisan migrate --force` | **4** migrations applied (platform staff/audit + account_status + grapes draft) |
| Bootstrap super ops role | **OK** — `staff_id=01a28633-8db8-72b7-bde5-9d62fd2c83c3` |
| Designated user on staging | Created + verified email for bootstrap (password **OOB** / reset via owner) |
| Platform API enabled on Coolify `.env` | **true** + `docker compose` recreate; config **on** |

---

## Post-G1-5 hygiene (2026-12-18)

| Action | Result |
|--------|--------|
| Restore platform rate limit | `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=**60**` (was `0` for K5) |
| Legacy L1 spot-check | `scripts/gosme-g1-5-staging-legacy-coexistence.sh` |

---

## Step 4 — Post-check

**Script:** `./scripts/gosme-g1-5-staging-precheck.sh`  
**Log:** `/opt/cursor/artifacts/g1-5-staging-precheck-post-deploy.log`

| Probe | HTTP |
|-------|------|
| `/api/health` | **200** |
| Platform login `{}` | **422** (was **404**) |
| `/api/inquiries` no bearer | **401** |

---

## Remaining (not in steps 2–4)

- K5 browser role-matrix (`GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md`)
- Formal maintenance note / B3 snapshot / §F full verification matrix
- Staff SPA deploy to staging origin (separate from API flag)