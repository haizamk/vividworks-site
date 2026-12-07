# Supabase decommission — planning checklist (execute gated)

**Status:** **Superseded** — owner 7 Dec 2026: Supabase projek **kekal**; tiada decommission/pause; operasi hanya Central PG ([post-4M ops](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md)).  
**Do not** delete `.env.supabase-backup-*` on servers without a separate ops decision.

---

## Preconditions (before any execute PR / runbook)

| # | Gate | Evidence / action |
|---|------|-------------------|
| 1 | 4M minimum sign-off | **Done** — owner 7 Dis 2026 |
| 2 | OVH restic restore drill (hub) since B2 growth | **Done** 2026-12-07 ~07:52 MYT — snapshot `388f8759` (staging dump); drill DB **12** migrations / **50** generations; `vividworks-ovh-restic-restore-drill.sh` **OK** |
| 3 | Final optional Supabase read-only row counts | **Skipped** (owner accepted stable Central PG counts) |
| 4 | Explicit **execute** approval from Khairul | **Done** 7 Dec 2026 |
| 5 | n8n / VividAI no hidden Supabase dependency | Re-confirm per Phase 2 plan §8 |

---

## Execute sequence (when approved — separate change)

### Production (`ihjmwiytiqajejnnvroi`)

1. Confirm `GET https://api.vividworks.my/api/health` → 200, `storage: postgres`, host `10.77.0.1`.
2. Confirm latest hub restic snapshot includes `vividworks_production_db`.
3. Archive (not delete) vm100 `.env.supabase-backup-20261204T151032Z` to offline ops store if policy requires — **never** delete sole rollback until post-cancel cooling period agreed.
4. Remove Supabase pooler URL from **active** `.env` only after already on Central PG (already true).
5. Cancel Supabase project **only** after cooling window + owner written OK.

### Staging (`tnvjesekmmnvbfevlwmd`)

1. Confirm `api-staging` on Central PG; Coolify backup `.env.supabase-backup-*` inventoried.
2. Decommission staging Supabase **after** production decision or in same approved window.
3. Cursor: unbind legacy `SUPABASE_STAGING_POSTGRES_PASSWORD` **only** with owner OK (canonical `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`).

### Secrets & docs

- Rotate/remove Resend/API keys tied to Supabase dashboard only after project cancel.
- Update `HOST-LOCATION-CHECK`, execution log, roadmap — **in execute PR**.

---

## Out of scope (unchanged)

- Production I1 (A6), I2 schema port, RLS policy work.
- Marketing / preview deploy paths.

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | Initial planning checklist post–4M owner sign-off |