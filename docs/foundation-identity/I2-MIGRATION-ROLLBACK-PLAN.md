# I2 staging — migration & rollback plan

**Date:** 7 December 2026 (MYT)  
**Scope:** **Staging only** — production **forbidden**  
**Phase:** Plan only — **no migrate executed** in audit task

---

## 1. Current state

| Item | Staging |
|------|---------|
| I2 migrations | **Already applied** (batch 4, 4 Dec 2026 deploy window) |
| Rollback need | Only if **re-run** from clean DB or **destructive** fix |

**Implication:** Primary work is **repo consolidation**, not first-time migrate. Rollback plan applies to **future** staging operations or failed forward migrate.

---

## 2. Forward migration sequence (fresh staging DB)

Prerequisites: I1 batch 3 applied (`users`, sanctum tables).

```
1. 2026_12_01_100000_create_tenants_table
2. 2026_12_01_100100_create_tenant_memberships_table
3. 2026_12_01_100200_create_subscriptions_table
4. 2026_12_01_100300_create_projects_table
```

Command (only after owner approval):

```bash
php artisan migrate --force
```

**Scope flag:** Run only inside staging Laravel container on Coolify — never vm100.

---

## 3. Dependency order

```mermaid
flowchart TD
  users[users I1]
  tenants[tenants]
  memb[tenant_memberships]
  subs[subscriptions]
  proj[projects]
  users --> tenants
  tenants --> memb
  users --> memb
  tenants --> subs
  tenants --> proj
  users --> proj
```

F1 tables (`generations`, …) — **no dependency** on I2 migrations.

---

## 4. Backup requirements (before any forward migrate on staging)

| Step | Action |
|------|--------|
| 1 | Hub Restic snapshot includes `vividworks_staging_db` (routine timer) |
| 2 | Optional: `pg_dump` staging DB to encrypted store (owner policy) |
| 3 | Record migration count + `generations` count (50) + I2 row counts |
| 4 | Confirm rollback `.env.supabase-backup-*` still on Coolify if Central PG rollback ever needed |

---

## 5. Rollback sequence (destructive — staging only)

**Warning:** Drops I2 data. Does **not** touch F1/I1 if down() order correct.

Reverse order:

1. `2026_12_01_100300_create_projects_table` → `drop projects`
2. `2026_12_01_100200_create_subscriptions_table` → `drop subscriptions`
3. `2026_12_01_100100_create_tenant_memberships_table` → `drop tenant_memberships`
4. `2026_12_01_100000_create_tenants_table` → `drop tenants`

Methods:

- Preferred: `php artisan migrate:rollback --step=4` (if batch intact)
- Emergency: manual `DROP TABLE` in dependency order with FK checks

**Never** `migrate:fresh` on shared staging without owner disaster approval — destroys **50** F1 generations.

---

## 6. Destructive operations — prohibited without gate

- `migrate:fresh`, `db:wipe`, `truncate` on staging production DB
- Dropping F1 tables
- Removing legacy `generations` rows for “cleanup”
- Supabase decommission or Central PG role changes

---

## 7. Recovery verification (after rollback)

| Check | Expected |
|-------|----------|
| `migrate:status` | I2 migrations **Pending** |
| `generations` count | **50** (unchanged) |
| `users` count | Unchanged |
| `POST /api/onboarding` | **404** or route missing |
| `GET /api/health` | **200** |

---

## 8. Production

| Rule |
|------|
| **No** I2 migrate on vm100 until dedicated Production I2 gate (mirror A6 pattern). |
| Prod rollback `.env.supabase-backup-*` retained per post-4M ops. |
| Expected prod state until gate: **8** migrations, **no** I2 tables |

---

## 9. Implementation approval gates

1. **Gate S1:** Owner approves spike docs + repo port  
2. **Gate S2:** Staging deploy from `vividworks-site` + smoke D1–D7  
3. **Gate P1 (later):** Production I2 — separate checklist  

**Audit task ends at Gate S1 documentation — no S2 execution.**