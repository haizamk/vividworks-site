# Central PostgreSQL — 4M parallel window sign-off (DRAFT)

**Status:** **4M minimum owner sign-off recorded** ([2026-12-07](./CENTRAL-POSTGRESQL-4M-OWNER-SIGNOFF-2026-12-07.md)) — **execute** decommission **not** approved; Supabase projects **remain active**.  
**Purpose:** Prepare owner review; **not** authorization to decommission Supabase.

---

## Daily evidence summary

| Day | Date (MYT) | Prod API | Staging API | Prod mig/gen | Staging verification | Rollback trigger? |
|-----|------------|----------|-------------|--------------|----------------------|-------------------|
| 0 | 2026-12-04 23:11 | 200 | (not logged) | 5 / 1 | — | No |
| 1 | 2026-12-05 09:00 | 200 | — | 5 / 1 | — | No |
| 2 | 2026-12-05 21:10 | 200 | 200 | 5 / 1 | — | No |
| 3 | 2026-12-05 21:25 | 200 | 200 | 5 / 1 | Hub read-only **12 / 50** | No |
| 4 | 2026-12-05 21:30 | 200 | 200 | 5 / 1 | Hub read-only **12 / 50**; Coolify SSH denied | No |
| 5 | 2026-12-05 21:42+ | 200 | 200 | 5 / 1 | Coolify **12 / 50**, `10.77.0.1`; `VIVIDPREVIEW_SSH_USER` env OK | No |
| 6 | 2026-12-06 09:00 | 200 | 200 | 5 / 1 | Coolify **12 / 50**, `10.77.0.1`; WG handshake ~25s; restic timer active | No |
| 7 | 2026-12-07 07:46 | 200 | 200 | 5 / 1 | Coolify **12 / 50**, `10.77.0.1`; WG ~22s; restic timer active | No |
| 7† | 2026-12-07 23:21 | 200 | 200 | **8** / 1 | Post-A6 ops recheck (`run-centralpg-4m-check.sh --suggest-row 7`); prod I1 migrate complete | No |

See live rows in `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md`.

### Week summary (days 0–7)

Production and staging APIs stayed **200**; both environments used Central PG **`10.77.0.1`** throughout (prod **5/1** mig/gen through morning day 7; **8/1** after I1 A6 prod migrate — row 7†). Staging **12/50**. WireGuard and hub restic timer remained healthy on sampled days. **No** rollback triggers. Supabase projects and `.env.supabase-backup-*` **unchanged** (rollback path preserved).

**Next (owner):** Semak dan tick [4M sign-off review worksheet](./CENTRAL-POSTGRESQL-4M-SIGNOFF-REVIEW-2026-12-07.md) (§5 mapping); then decide execute vs planning-only.

---

## Day 5 detail (2026-12-05, post-SSH fix)

| Check | Result |
|-------|--------|
| Production API | HTTP **200** |
| Staging API | HTTP **200** |
| Production DB (vm100) | `10.77.0.1/32`, **5** migrations, **1** generation, `sql_errors=0` |
| Staging DB (Coolify) | **12** migrations, **50** generations, `10.77.0.1/32` via `ssh-preview-vps.sh` |
| Coolify SSH | **`VIVIDPREVIEW_SSH_USER`** + `VIVIDPREVIEW_SSH_KEY` on `51.79.159.241` (not `coolify@`) |
| Automation | `run-centralpg-4m-check.sh` uses both vm100 + preview VPS paths |

---

## Rollback readiness

| Path | Artifact |
|------|-----------|
| Production | `.env.supabase-backup-*` on vm100; `vm100-rollback-centralpg-to-supabase.sh` |
| Staging | `coolify-staging-rollback-centralpg-to-supabase.sh` |
| Supabase projects | **Still active** (rollback only) |

---

## Outstanding risks

1. ~~**4M week incomplete**~~ **Resolved** — days **0–7** logged (**2026-12-04** → **2026-12-07** MYT); no rollback triggers across the window.
2. ~~**Staging SSH**~~ **Resolved** — see day 5.
3. **Duplicate Cursor secret** — `SUPABASE_STAGING_POSTGRES_PASSWORD` still **bound** alongside canonical `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`; **await Khairul approval** to unbind.
4. **I1/I2 production** — not in scope; F1 production schema on Central PG only.

---

## Recommendation (DRAFT)

| Question | Recommendation |
|----------|----------------|
| Ready for **Supabase decommission *planning*** (not execution)? | **Yes** — 4M days **0–7** complete; use parallel-window owner checklist before any delete/unbind. |
| Ready to **execute** Supabase decommission? | **No** — explicit Khairul sign-off + rollback drill still required. |
| Ready to **continue** production on Central PG? | **Yes** — no rollback triggers through day **7**. |
| Unbind `SUPABASE_STAGING_POSTGRES_PASSWORD`? | **Await Khairul approval** — canonical name documented; no automatic unbind. |

**Do not decommission Supabase** in this window.