# Cursor environment — unbind legacy Supabase secrets

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Skop:** Cloud Agent environment `khairul-haizam/vividworks-site` — **bukan** nilai secret dalam git.

---

## Why

- Live APIs use **Central PostgreSQL** only ([post-4M ops](../infrastructure/CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md)).
- Staging DB automation secret (canonical): **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD`**.
- Legacy **`SUPABASE_STAGING_POSTGRES_PASSWORD`** (and other `SUPABASE_*` UI bindings) duplicate names and confuse agents.

**Owner (7 Dec 2026):** Supabase disengaged for ops; safe to unbind when convenient.

---

## Unbind (owner — Cursor dashboard)

**Personal secrets** (`Dashboard` → **Cloud Agents** → **Secrets** → **Personal**): if **no** names start with `SUPABASE_` and **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD`** is present, housekeeping is **done** — do not delete the SSH/backup rows in that list.

Otherwise:

1. Open [Cursor](https://cursor.com) → **Dashboard** → **Cloud Agents** → environment **vividworks-site** (or team secrets).
2. **Secrets** → locate bindings used only for Supabase pooler (names vary; common duplicate):
   - `SUPABASE_STAGING_POSTGRES_PASSWORD` — **unbind** (keep canonical `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`).
   - Other `SUPABASE_*` — unbind if listed and not required for a documented rollback task (agents must not use Supabase MCP).
3. **Do not** delete SSH or backup secret names documented in [AGENTS.md](../../AGENTS.md). Resend for prod API stays on vm100 `.env`, not Cursor.
4. Save; trigger a **new** agent run or wait for next pod — secrets apply on fresh environment.

---

## Verify (after unbind)

From a Cloud Agent: confirm the secrets UI no longer lists duplicate Supabase staging password binding; staging automation still uses **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD`** per [4M daily runbook](../infrastructure/4M-DAILY-AGENT-RUNBOOK.md).

---

## References

- [4M sign-off draft](../infrastructure/CENTRAL-POSTGRESQL-4M-SIGNOFF-DRAFT-2026-12-05.md) (duplicate secret row)
- [CHATGPT handoff DB→backup](../operations/CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md) §housekeeping
- [AGENTS.md](../../AGENTS.md) — Supabase MCP / unbind policy