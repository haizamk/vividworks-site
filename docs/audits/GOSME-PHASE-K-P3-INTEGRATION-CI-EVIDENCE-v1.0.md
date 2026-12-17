# GOSME ACC — P3 / G1-6 Integration and CI Evidence

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Integration branch** | **`main`** |
| **Commit** | `d88ad81ec0c000010c9d2b622d8fc8b535510a9e` |

---

## 1. ACC merge (integration baseline)

| Check | Result |
|-------|--------|
| Origin PR **#103** | **Merged** 2026-12-17T05:42:24Z |
| Head SHA | `70fe87cc7b072533107d5e7f4b4a47452ccbb0d4` |
| Merge commit on `main` | `d88ad81ec0c000010c9d2b622d8fc8b535510a9e` |

**P3 distinction:** Baseline agreement on **`main`** **does not** alone satisfy **“PR / CI green”** in Implementation Scope §2 P3.

---

## 2. Origin CI (canonical forge)

| Check | Result |
|-------|--------|
| PR **#103** merge requirements API | **Merged** — no open requirements |
| Reported PR checks on merge path | **None reported** (per K-Gate **v1.7** §10.3) |
| **Origin integration CI for #103** | **NOT VERIFIED** |

---

## 3. GitHub mirror (`haizamk/vividworks-site`)

| Check | Result |
|-------|--------|
| Commit `d88ad81…` on mirror | **422** / no commit found at audit time — mirror **may lag** Origin |
| Latest `marketing-verify` on mirror | Run **#130** @ `297a86a…` (2026-12-15) — **not** ACC merge commit |

**GitHub Actions CI on ACC merge commit:** **NOT VERIFIED** on mirror at preparation time.

---

## 4. Cursor Cloud Agent VM — reproducible local evidence (**CONFIRMED**)

**Date:** 2026-12-17 UTC · checkout **`main`** @ `d88ad81` after `git fetch origin main`.

| Suite | Command | Result | Log |
|-------|---------|--------|-----|
| npm | `npm ci` + `npm test` | **60 / 60** pass | `/opt/cursor/artifacts/stage-a-npm-test.log` |
| Platform PHPUnit | `env -u PLATFORM_STAFF_API_ENABLED ./vendor/bin/phpunit tests/Unit/Platform tests/Feature/Platform` | **118** tests, **340** assertions, **0** failures | `/opt/cursor/artifacts/stage-a-phpunit-platform.log` |
| Full Laravel PHPUnit | `env -u PLATFORM_STAFF_API_ENABLED ./vendor/bin/phpunit` | **381** tests, **353** pass, **28** skipped, **0** failures | `/opt/cursor/artifacts/stage-a-phpunit-full.log` |

**Scope note:** VM evidence validates repository contracts; **not** staging/production runtime. **Does not** close **G1-6** without owner-approved CI alternative or Origin CI green.

---

## 5. P3 / G1-6 status summary

| Criterion | Status |
|-----------|--------|
| Integration baseline `main` @ ACC merge | **VERIFIED** |
| Implementation Scope §2 P3 “PR / CI green” | **NOT VERIFIED** |
| **G1-6** overall | **NOT COMPLETE** |