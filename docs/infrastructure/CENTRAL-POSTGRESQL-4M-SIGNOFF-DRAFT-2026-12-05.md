# Central PostgreSQL — 4M parallel window sign-off (DRAFT)

**Status:** **Incomplete** — monitoring days **5–7** not yet executed (as of 2026-12-05 21:30 Asia/Kuala_Lumpur).  
**Purpose:** Prepare owner review; **not** authorization to decommission Supabase.

---

## Daily evidence summary

| Day | Date (MYT) | Prod API | Staging API | Prod mig/gen | Staging verification | Rollback trigger? |
|-----|------------|----------|-------------|--------------|----------------------|-------------------|
| 0 | 2026-12-04 23:11 | 200 | (not logged) | 5 / 1 | — | No |
| 1 | 2026-12-05 09:00 | 200 | — | 5 / 1 | — | No |
| 2 | 2026-12-05 21:10 | 200 | 200 | 5 / 1 | — | No |
| 3 | 2026-12-05 21:25 | 200 | 200 | 5 / 1 | Hub read-only **12 / 50** | No |
| 4 | 2026-12-05 21:30 | 200 | 200 | 5 / 1 | Hub read-only **12 / 50**; app direct **unavailable** (SSH) | No |
| 5 | *pending* | — | — | — | — | — |
| 6 | *pending* | — | — | — | — | — |
| 7 | *pending* | — | — | — | — | — |

See live rows in `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md`.

---

## Day 4 detail (2026-12-05 21:30 MYT)

| Check | Result |
|-------|--------|
| Production API | HTTP **200** (~0.78s) |
| Staging API | HTTP **200** (~0.80s) |
| Production DB (vm100 app path) | `10.77.0.1/32`, `vividworks_production_db`, **5** migrations, **1** generation |
| Staging DB (hub read-only) | `vividworks_staging_db`, **12** migrations, **50** generations |
| Staging DB (Coolify container) | **Verified** via preview-deploy SSH user + `sudo docker` — **12 / 50**, DB `10.77.0.1/32` (see `COOLIFY-VPS-SSH-ACCESS-2026-12-05.md`) |
| vm100 `wg-quick@wg0` | **active** |
| Hub WireGuard | 2 peers; handshakes **&lt; 2 min** |
| SQL errors (prod, today UTC) | **0** |
| Supabase `.env` backup files (vm100) | **1** file present |
| OVH backup timer | **enabled** |
| Last backup service | **Result=success** (2026-12-05 ~20:59 MYT) |
| Restic snapshots | **6**; latest postgres tags include prod + staging dumps (20261205T125720Z) |
| Restore drill (hub) | **OK** post-`d101a48` (staging snapshot **12 / 50**) — not re-run this session |

---

## Rollback readiness

| Path | Artifact |
|------|-----------|
| Production | `.env.supabase-backup-*` on vm100; `vm100-rollback-centralpg-to-supabase.sh` |
| Staging | `coolify-staging-rollback-centralpg-to-supabase.sh` |
| Supabase projects | **Still active** (rollback only) |

---

## Outstanding risks

1. **4M week incomplete** — days 5–7 checks still required before decommission planning.
2. ~~**Staging SSH**~~ **Resolved (2026-12-05)** — use **preview-deploy SSH user**, not `coolify@` (no such Unix user). Key unchanged.
3. **Duplicate Cursor secret** — `SUPABASE_STAGING_POSTGRES_PASSWORD` still **bound** alongside canonical `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` (app bindings); pod injects canonical only.
4. **I1/I2 production** — not in scope; F1 production schema on Central PG only.

---

## Recommendation (DRAFT)

| Question | Recommendation |
|----------|----------------|
| Ready for **Supabase production decommission planning**? | **No** — complete 4M days **5–7**, restore/rollback tabletop, and owner sign-off per `CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md`. |
| Ready to **continue** production on Central PG? | **Yes** — no rollback triggers observed through day 4. |
| Unbind `SUPABASE_STAGING_POSTGRES_PASSWORD`? | **Await Khairul approval** — canonical name documented; no automatic unbind. |

**Do not decommission Supabase** in this window.