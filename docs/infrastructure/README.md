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

Phase 4B–4C are live: WireGuard hub/spoke and empty `vividworks_staging_db` with roles on `10.77.0.1`. Dump/restore and the production spoke are not started. Production cutover still needs an explicit owner gate.