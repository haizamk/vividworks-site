# VividWorks — Central PostgreSQL migration documentation

**Index (read in order):**

| Phase | Document | Purpose |
|-------|----------|---------|
| Baseline | [CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md](./CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md) | Central VPS facts and do-not-touch constraints |
| 1 | [CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md](./CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md) | Supabase dependency inventory |
| 2 | [CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md](./CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md) | Schema reconciliation, connectivity comparison, backup design |
| 3a | [CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md](./CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md) | WireGuard hub-and-spoke spec v1.1 |
| 3b | [CENTRAL-POSTGRESQL-STAGING-DRY-RUN-RUNBOOK-2026-12-03.md](./CENTRAL-POSTGRESQL-STAGING-DRY-RUN-RUNBOOK-2026-12-03.md) | Staging dry-run runbook v1.1 (not executed) |

Phase 3 documents are **v1.1** (Phase 3.1 corrections: restore roles, test service isolation, hub-and-spoke WireGuard, TLS staging vs production).

Execution log (live): [CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md](./CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md)

ChatGPT handoff (database → backup): [../operations/CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md](../operations/CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md)

Phase 4B–4N: **production** and **staging** on Central PostgreSQL. **Post-4M ops:** [CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md). **4M** (complete): monitoring log [CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md](./CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md), owner record [CENTRAL-POSTGRESQL-4M-OWNER-SIGNOFF-2026-12-07.md](./CENTRAL-POSTGRESQL-4M-OWNER-SIGNOFF-2026-12-07.md). Supabase (disengaged; audit): [SUPABASE-DECOMMISSION-EXECUTION-2026-12-07.md](./SUPABASE-DECOMMISSION-EXECUTION-2026-12-07.md). **A6:** [I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md](../foundation-identity/I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md). Rollback: `vm100-rollback-centralpg-to-supabase.sh`, `coolify-staging-rollback-centralpg-to-supabase.sh`. **Backups:** [CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md](./CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md) — Restic + Rclone → OVH Object Storage (Google Drive = 4D legacy only).