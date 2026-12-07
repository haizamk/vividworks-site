# Central PG production monitoring log (4M parallel window)

Append one row per daily check. Baseline from cutover + first automated week.

| Date (Asia/Kuala_Lumpur) | Day | API health | DB host | migrations | generations | WG | SQL errors (approx) | Notes |
|--------------------------|-----|------------|---------|------------|---------------|-----|---------------------|-------|
| 2026-12-04 23:11 | 0 (baseline) | 200 | 10.77.0.1 | 5 | 1 | active | 0 | Post-4L cutover |
| 2026-12-05 09:00 | 1 | 200 | 10.77.0.1 | 5 | 1 | active (hub handshake ~36s) | 0 | Timer `vividworks-centralpg-4m-daily-7d`; hub counts 5/1/0 inquiries; no rollback triggers |
| 2026-12-05 21:10 | 2 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active | 0 | Post–B2 backup; `wg-quick@wg0` active; inquiries=0; ChatGPT handoff doc added |
| 2026-12-05 21:25 | 3 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active | 0 | Staging on hub: **12** mig / **50** gen; OVH restic timer enabled; **5** snapshots; pre–PR #21 merge check |
| 2026-12-05 21:30 | 4 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active (hub peers &lt;2m) | 0 | Staging **12/50** hub-only; Coolify SSH denied; **6** restic snaps; backup Result=success; 1 supabase .env backup |
| 2026-12-05 21:42 | 5 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active | 0 | Staging **12/50** via `VIVIDPREVIEW_SSH_USER`+docker; ssh-preview helper; timer enabled |
| 2026-12-06 09:00 | 6 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active (latest handshake: 25 seconds ago) | 0 | staging **12/50** via Coolify SSH; restic timer active |
| 2026-12-07 07:46 | 7 | 200 (prod + staging) | 10.77.0.1 | 5 | 1 | active (latest handshake: 22 seconds ago) | 0 | staging **12/50** via Coolify SSH; restic timer active; **4M week complete** (days 0–7) |
| 2026-12-07 23:21 | 7 (post-A6) | 200 (prod + staging) | 10.77.0.1 | 8 | 1 | active (latest handshake: 26 seconds ago) | 0 | Ops loop: prod **I1** migrations **8** after A6; marketing `marketing-prod/v2026.12.07.2`; staging **12/50** |
| 2026-12-07 23:45 | 8 | 200 (prod + staging) | 10.77.0.1 | 8 | 1 | active (latest handshake: 37 seconds ago) | 0 | Weekly extension (owner housekeeping done); staging **12/50** via Coolify SSH; restic timer active; Personal secrets: `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` only (no `SUPABASE_*`) |

<!-- Days 0–8 logged (7 = 4M minimum + post-A6); owner sign-off before Supabase decommission -->