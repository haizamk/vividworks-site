# I2 — Coolify source consolidation & concurrency (8 Dec 2026)

**Task B** from owner continuation plan.

---

## 1. Coolify repoint to `vividworks-site` — **BLOCKED** (documented)

| Field | Current (staging API) | Target |
|-------|----------------------|--------|
| `git_repository` | `haizamk/stitch-vividworks` | `haizamk/vividworks-site` |
| `git_branch` | `vividworks/development-stitch` | `main` |
| `base_directory` | `/laravel` | `/laravel` (OK) |
| `dockerfile_location` | `/Dockerfile` (repository top-level) | **Missing on `vividworks-site`** |

**Cause:** the top-level `vividworks-site` `Dockerfile` is **marketing Node** only. Staging Laravel image requires multi-stage **PHP + nginx** Dockerfile and `docker/` assets (present on `stitch-vividworks`, absent here).

**Safe interim:** Keep Coolify on stitch; sync I2/I3 commits to `vividworks/development-stitch` before redeploy (pattern used for `b8fefc2`).

**Unblock path (follow-up PR):**

1. Port `stitch-vividworks` `Dockerfile` + `docker/**` into `vividworks-site` (or `deploy/laravel-api/`).  
2. Point Coolify `git_repository` + `dockerfile_location`.  
3. Redeploy; smoke health + D1/D7 sample.

---

## 2. PostgreSQL parallel onboarding — **PASS** (staging)

| Item | Value |
|------|--------|
| Run | `i2conc20261208035856a2bd` |
| Parallel requests | 4× `POST /api/onboarding` same bearer |
| HTTP mix | One **201**, three **200**, single `tenant_id` |
| DB after | `memberships=1`, `tenants=1`, `subs=1` |
| Evidence | `/opt/cursor/artifacts/i2-staging-concurrency-i2conc20261208035856a2bd/` |

**Note:** Not a formal load test; sufficient for `lockForUpdate` smoke on Central PG staging.

---

## 3. Recommendations

| Priority | Action |
|----------|--------|
| P1 | Dockerfile port PR before Coolify repoint |
| P2 | Optional unique index on `subscriptions` (separate owner gate) |
| P3 | Automate stitch sync from `main` until repoint |