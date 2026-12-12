# Central PostgreSQL — post-4M operations baseline

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Status:** **4M minimum complete** — APIs on hub Postgres only.

---

## Database of record

| Environment | API host | DB | Laravel data |
|-------------|----------|-----|--------------|
| Production | `api.vividworks.my` | Central PG `10.77.0.1` / `vividworks_production_db` | F1 + **I1** (**8** migrations post-A6) |
| Staging | `api-staging.vividworks.my` | Central PG `10.77.0.1` / `vividworks_staging_db` | F1 + **I1** validated (A1, A2, A5) |

Agents and deploys **must** use `VIVIDWORKS_*` / hub paths — not Supabase pooler URLs.

---

## Supabase (disengaged — owner 7 Dec 2026)

| Policy | Detail |
|--------|--------|
| Live apps | **No** Supabase dependency; `.env` on vm100/Coolify point at Central PG |
| Projek cloud | Owner: **biarkan aktif** (tiada pause/padam wajib); **bukan** DB operasi |
| Agents | **Jangan** panggil Supabase MCP, semak kiraan, atau sunting projek untuk rutin |
| Rollback | `vm100-rollback-centralpg-to-supabase.sh` + `.env.supabase-backup-*` **kekal** on-host only |
| Cursor secrets | **Unbind** legacy `SUPABASE_*` di dashboard — runbook [LEGACY-SUPABASE-SECRETS-UNBIND-2026-12-07.md](../operations/LEGACY-SUPABASE-SECRETS-UNBIND-2026-12-07.md); canonical: `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` |

**PR #31 follow-up:** staging pernah **pausing** → **restore_project** 7 Dec 2026 (owner minta Supabase kekal tanpa pause). Lihat [execution log](./SUPABASE-DECOMMISSION-EXECUTION-2026-12-07.md) §revocation.

Historical planning: [SUPABASE-DECOMMISSION-PLANNING-2026-12-07.md](./SUPABASE-DECOMMISSION-PLANNING-2026-12-07.md) — **superseded** for execute; kept for audit trail.

---

## Ongoing ops (minimum)

| Area | Action | Cadence |
|------|--------|---------|
| API health | `GET …/api/health` → **200**, `storage: postgres` | On demand / after deploy |
| Hub backup | `vividworks-ovh-restic-backup.timer` on Central PG hub | Daily (03:20 UTC) |
| Restore confidence | Re-run `vividworks-ovh-restic-restore-drill.sh` after major schema change | Ad hoc |
| WireGuard | Handshake age on spokes | After hub/network change |

Tidak wajib: 4M daily log hari 8–30 (owner **7 hari mencukupi**).

**Spot check 7 Dec 2026 ~23:21 MYT (ops loop):** prod/staging API **200**; vm100 **8** migrations / **1** generation; staging **12** / **50**; hub restic timer **active**.

---

## Next product milestone (owner roadmap)

**A6 — Production I1** — **complete** 7 Dec 2026 ([gate checklist](../foundation-identity/I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md), [execution](../foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md)).

**Suggested next engineering gate:** **I2** (tenant / subscription / project) or **I3** (F1 auth guards) per [PROJECT-COMPLETION-ROADMAP-2026-11-30.md](../PROJECT-COMPLETION-ROADMAP-2026-11-30.md) — separate owner approval before prod migrate.

---

## References

- [4M owner sign-off](./CENTRAL-POSTGRESQL-4M-OWNER-SIGNOFF-2026-12-07.md)
- [Phase 4 execution log](./CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md)
- [Backup architecture OVH](./CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md)