# I2 — Coolify source consolidation & concurrency (8 Dec 2026)

**Task B** from owner continuation plan.

---

## 1. Coolify repoint to `vividworks-site` — **DONE** (8 Dec 2026)

| Field | Value (staging API `cuasxybecmgbxocno5unto0x`) |
|-------|-----------------------------------------------|
| `git_repository` | `haizamk/vividworks-site` |
| `git_branch` | `main` |
| `base_directory` | `/` (top-level build context for `Dockerfile.laravel`) |
| `dockerfile_location` | `/Dockerfile.laravel` |

**Unblocked by:** PR #43 Dockerfile consolidation on `main` (`c1679af`).

**Redeploy (this session):** deployment `30nqb0yrvibdsoypla9swxfn`, image `cuasxybecmgbxocno5unto0x:c1679af86a25accc3014e81835ffce63129a04e4`, `GET /api/health` **200**.

**Interim stitch sync** (`b8fefc2` pattern) is **no longer required** for staging API builds.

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
| P1 | ~~Dockerfile port PR before Coolify repoint~~ **done** |
| P2 | Optional unique index on `subscriptions` (separate owner gate) |
| P3 | I3 PR merge + redeploy; run `I3-STAGING-ACCEPTANCE-CHECKLIST.md` |