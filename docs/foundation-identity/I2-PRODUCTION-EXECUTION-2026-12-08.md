# I2 — Production execution (G5)

**Date:** 8 December 2026 (MYT)  
**Owner:** Khairul — «merge 46, boleh terus ke g5» (explicit prod I2 approval)  
**Target:** `https://api.vividworks.my` + Central PG `vividworks_production_db`

---

## Gates recorded

| # | Gate | Status |
|---|------|--------|
| G1–G3 | I2 main + staging I2/I3 proof | **Done** (prior sessions) |
| G4 | Hub Restic / backups | **Owner attest** (4M) |
| G5 | Owner approval prod I2 migrate | **Done** 8 Dec 2026 (chat) |
| G6 | Pre-migrate logical backup | **Done** — hub `/var/backups/vividworks/pre-i2-g6-20261208T051917Z.dump` (SHA-256 `988651676fcb6bc044f213d680f0a2b2ea72abf498118ab276d54239753bb2da`) |
| G7 | vm100 artifact includes I2 | **Done** — deployed `main` @ **`c1679af`** (I2; **no I3** on prod F1) |
| G8 | Prod API on vm100 (not Coolify) | **Verified** — `/var/www/vividworks-api` |

---

## Actions on vm100

| Step | Result |
|------|--------|
| Tar deploy `laravel/` from commit `c1679af` | **Done** (`.env` preserved) |
| `composer install --no-dev` | **Done** |
| `php artisan migrate --force` | **Done** — batch **3**: 4 I2 migrations |
| Cache clear + `php8.4-fpm` reload | **Done** |

**Migration count:** **8 → 12**

---

## Post-deploy smoke (read-only)

| Check | Expected | Result |
|-------|----------|--------|
| `GET /api/health` | 200 | **200** `storage: postgres` |
| `POST /api/ai/design-generations` (anon, empty body) | 422 (F1 public, no I3) | **422** |
| vm100 `migrations` count | 12 | **12** |
| `POST /api/onboarding` route | Present | **Yes** (`route:list`) |
| I3 on F1 invoke | **Out of scope** | `design-generations` **not** behind Sanctum (pre-I3 routes) |
| I2 tables | tenants, memberships, subscriptions, projects | **Created** |

---

## Out of scope (unchanged)

- I3 production F1 gate — see [I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md](./I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md)  
- Marketing SaaS registration CTA  
- Production deploy of commits `0701c68+` until separate I3 G5

---

## Rollback pointers

- DB: restore hub dump `pre-i2-g6-20261208T051917Z.dump` to `vividworks_production_db` (owner decision).  
- Code: redeploy prior vm100 artifact snapshot (pre-8 Dec I1-only tree).