# Central PostgreSQL — production parallel window (post-4L)

**Started:** 4 December 2026, ~23:10 Asia/Kuala_Lumpur (after Phase 4L cutover)  
**Goal:** Prove `api.vividworks.my` on Central PG before any Supabase production decommission.  
**Rollback:** `.env.supabase-backup-20261204T151032Z` on vm100 + `docs/infrastructure/scripts/vm100-rollback-centralpg-to-supabase.sh`

---

## What stays active

| System | Role during window |
|--------|---------------------|
| Central PG hub + vm100 WG spoke (`10.77.0.3`) | **Production** database path |
| Supabase project `ihjmwiytiqajejnnvroi` | **Rollback only** — keep credentials in backup `.env`; optional read-only parity checks |
| `api-staging.vividworks.my` | **Central PG** (`vividworks_staging_db`) since **4N** (4 Dec 2026); Supabase staging project kept for rollback only |

**Do not** delete Supabase projects, rotate away pooler passwords on Supabase, or remove backup `.env` files until sign-off below.

---

## Monitoring cadence (suggested)

| Frequency | Checks |
|-----------|--------|
| **Daily** (first 7 days) | API health, WG handshake, DB identity, Laravel log SQL errors, row counts vs expectation |

**Scheduled (owner request, 4 Dec 2026):** Cloud Agent timer **`vividworks-centralpg-4m-daily-7d`** — runs **every 24 hours** for **7 days** (~09:00 Asia/Kuala_Lumpur via cron `0 1 * * *` UTC). Each run SSH-checks vm100 + hub and records results; day 7 ends with a week summary for decommission sign-off.
| **Weekly** (days 8–30) | Same + hub disk/backups, hub `pg_stat_activity` spikes, review generation/inquiry growth |
| **Before decommission** | Owner sign-off checklist (§5) |

Runbook script on vm100 (deploy user): `docs/infrastructure/scripts/vm100-monitor-centralpg-production.sh`

---

## Pass / investigate / rollback signals

### Green (expected)

- `GET https://api.vividworks.my/api/health` → **200**, `storage: postgres`
- `php artisan db:show` → host **`10.77.0.1`**, database **`vividworks_production_db`**
- `wg show wg0` → `latest handshake` **&lt; 3 minutes** under normal traffic
- No sustained `SQLSTATE`, `connection refused`, or `FATAL` lines in `storage/logs/laravel.log` tied to DB

### Investigate (no rollback yet)

- Handshake **&gt; 5 minutes** but health still 200 — check hub route `10.77.0.3 dev wg0`, hub uptime
- Single 5xx on API — correlate with app/n8n, not necessarily Central PG
- `Open Connections` on `db:show` high but stable — note and watch

### Rollback triggers (owner decision)

- Repeated API **5xx** with DB errors in Laravel log after cutover
- **Cannot** reach `10.77.0.1:5432` from vm100 while Supabase backup `.env` still works
- Data divergence you cannot explain (restore from Supabase backup `.env` + investigate hub)

---

## Optional read-only Supabase parity

While backup `.env` exists, compare counts **without** switching production traffic:

```bash
cd /var/www/vividworks-api
BK=$(ls -1t .env.supabase-backup-* | head -1)
# manual: temporarily swap .env, psql counts, restore .env — or use pg_dump row counts from dashboard
```

Production app must keep using Central PG `.env` except during a controlled maintenance window.

---

## Baseline snapshot (4 Dec 2026, 23:11 Asia/Kuala_Lumpur)

| Check | Value |
|-------|--------|
| API health | **200** (~69 ms) |
| `wg-quick@wg0` | **active** |
| DB server | **10.77.0.1/32**, PG **18.6** |
| `migrations` / `generations` | **5** / **1** |
| Laravel SQL errors (today, approximate) | **0** |
| Hub prod peer handshake | **~1.5 min** |
| Hub listeners | `10.77.0.1:5432`, `127.0.0.1:5432` only |

---

## Sign-off before Supabase decommission (owner)

**Worksheet (evidence 2026-12-07):** [CENTRAL-POSTGRESQL-4M-SIGNOFF-REVIEW-2026-12-07.md](./CENTRAL-POSTGRESQL-4M-SIGNOFF-REVIEW-2026-12-07.md) — agent status per row; **owner** checks below when approving.

- [ ] Parallel window met (suggest **≥ 7 days** minimum; **14–30 days** if conservative — owner picks) — *evidence: days 0–7 logged; owner confirms 7 vs longer*
- [ ] No rollback invoked; no unresolved DB incidents — *evidence: met in 4M log*
- [ ] Hub backup path for `vividworks_production_db` documented (daily script or manual) — *evidence: OVH/restic docs + active timer*
- [ ] Final parity: migrations/generations/inquiries acceptable vs last Supabase snapshot — *evidence: **partial** — stable Central PG counts; optional Supabase re-compare*
- [ ] Rollback drill **understood** (not necessarily executed in prod) — *owner attestation*
- [ ] Staging cutover decision recorded (separate from prod decommission) — *evidence: Phase 4N execution log*

After sign-off: Phase 2 decommission planning (remove keys, cancel Supabase project) — **separate change**, not automatic.

---

## Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-04 23:11 Asia/Kuala_Lumpur | Initial parallel-window monitoring plan post-4L |
| 0.2 | 2026-12-04 23:23 Asia/Kuala_Lumpur | 7-day daily Cloud Agent monitor timer configured |