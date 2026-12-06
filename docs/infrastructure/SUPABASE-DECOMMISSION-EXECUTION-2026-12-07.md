# Supabase decommission — execution log

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Owner approval:** Khairul — *«dah merged pr30 dan boleh padamkn terus supabase»* (execute **E**).

---

## Pre-flight (passed)

| Check | Result |
|-------|--------|
| `GET https://api.vividworks.my/api/health` | **200**, `storage: postgres` |
| `GET https://api-staging.vividworks.my/api/health` | **200**, `storage: postgres` |
| Central PG path | Active (4M + owner sign-off) |
| Hub restic drill | **OK** 7 Dec 2026 (planning gate #2) |

---

## Supabase projects

| Project | Ref | Action via Supabase MCP | Status |
|---------|-----|-------------------------|--------|
| **vividworks-staging** | `tnvjesekmmnvbfevlwmd` | `pause_project` | **PAUSING** (initiated 7 Dec 2026) |
| **vividworks-production** | `ihjmwiytiqajejnnvroi` | `pause_project` | **Blocked** — MCP: *You do not have permission to perform this action* |

**Nota:** MCP **tiada** `delete_project`; jeda/padam kekal memerlukan [Supabase Dashboard](https://supabase.com/dashboard) (org owner) untuk production, dan *Delete project* selepas jeda jika anda mahu bukan sekadar pause.

### Post-staging-pause verification

| API | After pause request |
|-----|---------------------|
| `api-staging.vividworks.my` | **200** (Central PG — dijangka) |
| `api.vividworks.my` | **200** |

---

## Owner follow-up (production)

1. Dashboard → **vividworks-production** (`ihjmwiytiqajejnvvroi`) → **Pause project** atau **Delete project** (kekal).
2. Semak `api.vividworks.my` health kekal **200**.
3. Beritahu agent bila production project **PAUSED** atau **deleted** untuk kemas kini doc.

---

## Rollback artifacts (retained)

| Artifact | Action |
|----------|--------|
| vm100 `.env.supabase-backup-20261204T151032Z` | **Kept** on server |
| Coolify staging `.env.supabase-backup-*` | **Kept** |
| `vm100-rollback-centralpg-to-supabase.sh` | **Kept** in repo |

Padam fail backup **hanya** selepas anda pasti tiada rollback diperlukan (fasa berasingan).

---

## Cursor secrets (manual)

- Unbind legacy `SUPABASE_STAGING_POSTGRES_PASSWORD` bila sesuai (canonical: `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`).
- Production Supabase secrets — unbind selepas projek dimatikan dan tiada rujukan dalam deploy.

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | Staging pause OK; production blocked on MCP — owner dashboard step |