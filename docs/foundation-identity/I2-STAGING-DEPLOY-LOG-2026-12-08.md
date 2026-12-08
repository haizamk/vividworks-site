# I2 staging deploy log — Gate S2 (partial)

**Date:** 8 December 2026 (MYT)  
**Authorization:** Owner “teruskan” after merge of I2 to `vividworks-site` `main` (`ff3bb4d`)  
**Production:** Not touched (8 migrations, no I2 routes on prod API).

---

## 1. What was done

| Step | Result |
|------|--------|
| `main` on Origin | `ff3bb4d` — I2 consolidated (PR #40 merge commit) |
| GitHub mirror | `haizamk/vividworks-site` `main` @ `ff3bb4d` |
| Stitch sync (interim Coolify source) | `haizamk/stitch-vividworks` `vividworks/development-stitch` **`b8fefc2`** — same I2 behaviour as canonical `main` |
| Coolify redeploy | `vividworks-laravel-staging-api` (`cuasxybecmgbxocno5unto0x`), deployment `d65bab56-ddb5-402e-9b95-b9a04e1a4f91` |
| New staging container | `cuasxybecmgbxocno5unto0x-20261207T163035`, image `cuasxybecmgbxocno5unto0x:b8fefc2` |

---

## 2. Post-deploy verification (read-only)

| Check | Expected | Observed |
|-------|----------|----------|
| `GET https://api-staging.vividworks.my/api/health` | 200 | **200** |
| `POST /api/onboarding` middleware | `verified` + throttle | **Yes** (`routes/api.php`) |
| Onboarding concurrency | `User::lockForUpdate`, tenant lock in `ensureFreeActiveSubscription` | **Present** |
| Hub DB | `10.77.0.1` / Central PG | **10.77.0.1/32** |
| `migrations` count | 12 | **12** |
| `generations` count (legacy F1) | 50 | **50** |
| Prod `GET https://api.vividworks.my/api/health` | 200, no I2 gate | **200** |

**Not run this session:** manual D1–D7 API smoke (register → verify → onboard → project). PHPUnit D-scenarios remain for staging HTTP test pass or owner manual sign-off.

---

## 3. Coolify source-of-truth note

Staging **still builds from** `haizamk/stitch-vividworks` @ `vividworks/development-stitch`, not directly from `khairul-haizam/vividworks-site`. Until Coolify git source is repointed, **sync I2 fixes to stitch** (as in `b8fefc2`) before each staging redeploy.

**Follow-up (owner):** Repoint Coolify app to `haizamk/vividworks-site` `main` (or monorepo `laravel/` build context) to end dual-repo drift.

---

## 4. Explicitly not done

- No `artisan migrate` on staging (schema already at batch 4).
- No vm100 / production deploy or migrate.
- No partial unique index on `subscriptions`.
- No I3 / F1 auth changes.

---

**Gate:** S2 — deploy + infra checks **done**; acceptance checklist [I2-STAGING-ACCEPTANCE-CHECKLIST.md](./I2-STAGING-ACCEPTANCE-CHECKLIST.md) D/E rows still need HTTP smoke or owner tick.