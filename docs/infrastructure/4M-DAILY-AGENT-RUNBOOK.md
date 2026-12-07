# 4M parallel window — daily agent runbook

**Window:** production on Central PG with Supabase kept for rollback only.  
**Do not** decommission Supabase or unbind staging secrets without owner sign-off.

---

## When to run

| Monitoring log day | Earliest run (MYT) | Notes |
|-------------------|-------------------|--------|
| 6 | **2026-12-06** ~09:00 | Do not backfill before this calendar day |
| 7 | **2026-12-07** ~09:00 | After day 7, update sign-off draft summary |
| 7† (post-A6) | **2026-12-07** evening | Optional recheck after prod I1 migrate (`migrations=8`); ops loop logged |
| 8+ (weekly) | **~09:00 MYT** once per week | Owner opted in post–housekeeping; use `--suggest-row 8` then 9, 10, … |

Days **0–5** are already recorded in `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md`.

---

## One-command check

From the repository working tree (Cursor Cloud Agent `vividworks-site` environment):

```bash
bash docs/infrastructure/scripts/run-centralpg-4m-check.sh
```

With a suggested log row (replace `6` with the next day number):

```bash
bash docs/infrastructure/scripts/run-centralpg-4m-check.sh --suggest-row 6
```

**Required secrets:** `CURSOR_VM100_SSH_*`, `VIVIDPREVIEW_SSH_USER`, `VIVIDPREVIEW_SSH_KEY`.  
**Optional (hub handshake + Restic timer):** `CURSOR_CENTRAL_PG_SSH_*`.

---

## After each run

1. Confirm `prod_api=200`, `staging_api=200`, `vm100_db` and `staging_db` show **`10.77.0.1`**, no rollback signals.
2. Append the `suggested_monitoring_row` line to `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md` (or write an equivalent row from the printed fields).
3. Update `CENTRAL-POSTGRESQL-4M-SIGNOFF-DRAFT-2026-12-05.md` summary table for that day.
4. On **day 7**, refresh the draft recommendation; still **no** Supabase decommission without owner checklist in `CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md`.

---

## Scheduled wake-ups

Cloud Agent timer **`vividworks-centralpg-4m-daily-7d`** (cron `0 1 * * *` UTC ≈ 09:00 Asia/Kuala_Lumpur) should prompt the agent to execute this runbook until day 7 is logged.

---

## SSH references

- Production app path: vm100 (`CURSOR_VM100_SSH_*`)
- Staging Coolify: `VIVIDPREVIEW_SSH_USER` + `VIVIDPREVIEW_SSH_KEY` — **not** `coolify@` ([COOLIFY-VPS-SSH-ACCESS-2026-12-05.md](../operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md))
- Helper: `.github/scripts/ssh-preview-vps.sh`