# Supabase decommission — execution log (superseded)

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)

---

## Outcome (owner revision, same day)

Owner merged **PR #31**, kemudian:

> Supabase **kekal tanpa pause**; tiada hubungan operasi dengan Supabase lagi; **terus database sendiri** (Central PG).

| Action | Result |
|--------|--------|
| Staging `pause_project` (PR #31) | Staging reached **INACTIVE** |
| `restore_project` `tnvjesekmmnvbfevlwmd` | **OK** — staging **COMING_UP** / active again |
| Production pause | **Not pursued** (owner: biarkan projek) |
| Agent / MCP Supabase | **Disengaged** — see [post-4M ops](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md) |

Pre-flight 7 Dec: prod + staging API **200** on Central PG (unchanged).

---

## Archived attempt (audit only)

| Project | Ref | MCP action | Note |
|---------|-----|------------|------|
| vividworks-staging | `tnvjesekmmnvbfevlwmd` | `pause_project` then `restore_project` | Reverted per owner |
| vividworks-production | `ihjmwiytiqajejnvroi` | `pause_project` | Permission denied; never required |

---

## Rollback artifacts (retained)

| Artifact | Action |
|----------|--------|
| vm100 `.env.supabase-backup-20261204T151032Z` | **Kept** |
| Coolify `.env.supabase-backup-*` | **Kept** |
| `vm100-rollback-centralpg-to-supabase.sh` | **Kept** |

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | Staging pause; prod blocked on MCP |
| 0.2 | 2026-12-07 | Owner: no pause; restore staging; ops disengaged from Supabase |