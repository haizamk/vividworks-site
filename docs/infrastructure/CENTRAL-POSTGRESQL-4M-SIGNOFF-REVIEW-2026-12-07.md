# Central PG — 4M sign-off review (owner worksheet)

**Tarikh semakan:** 7 December 2026 (~07:47 MYT)  
**Reviewer (agent):** evidence gather only — **bukan** kelulusan decommission.  
**Rujukan:** [§5 checklist](./CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md#sign-off-before-supabase-decommission-owner), [monitoring log](./CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md), [sign-off draft](./CENTRAL-POSTGRESQL-4M-SIGNOFF-DRAFT-2026-12-05.md).

---

## Live snapshot (sign-off session)

Read-only probe (`run-centralpg-4m-check.sh`, 2026-12-07 07:47 MYT):

| Signal | Value |
|--------|--------|
| `prod_api` / `staging_api` | **200** / **200** |
| `vm100_db` | **10.77.0.1/32**, mig/gen **8 / 1** post-A6 (was **5 / 1** at 07:47), `sql_errors=0` |
| `staging_db` | **10.77.0.1/32**, **12 / 50** |
| WireGuard | Active (handshake ~43s) |
| `hub_restic_timer` | **active** |

---

## §5 checklist — item by item

| # | Owner checkbox (parallel-window §5) | Evidence status | Notes / gap |
|---|-------------------------------------|-----------------|-------------|
| 1 | Parallel window met (≥ **7** daily checks; or **14–30** if conservative) | **✅ Evidence met (minimum 7)** | Days **0–7** in [monitoring log](./CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md) (2026-12-04 → 2026-12-07 MYT). **Owner:** confirm **7 days** enough vs extend weekly monitoring days 8–30 per parallel-window table. |
| 2 | No rollback invoked; no unresolved DB incidents | **✅ Evidence met** | No rollback scripts run; all logged days show **no rollback trigger**; SQL errors **0** on sampled vm100 checks. |
| 3 | Hub backup path for `vividworks_production_db` documented | **✅ Evidence met** | [CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md](./CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md); Phase **B2** + restic timer **active** in 4M days 3–7. |
| 4 | Final parity: migrations / generations / inquiries acceptable vs last Supabase snapshot | **⚠️ Partial** | **Stable on Central PG:** prod **8/1** after A6 I1 (identity tables on hub); staging **12/50** (Coolify) consistent days 3–7. **Gap:** optional read-only Supabase count (parallel-window § “Optional parity”) **not re-run** at end of 4M. Pre-cutover drills documented (4D/4H: e.g. 12 mig / 49 gen). **Owner:** accept stable counts **or** schedule one read-only Supabase compare before decommission **execute**. |
| 5 | Rollback drill **understood** (not necessarily executed in prod) | **⚠️ Owner attestation** | Artifacts: `vm100-rollback-centralpg-to-supabase.sh`, `coolify-staging-rollback-centralpg-to-supabase.sh`, `.env.supabase-backup-*`. Hub **restore drills** in Phase 4D/4H/B2 docs. **Owner:** confirm team knows when/how to rollback without running prod rollback now. |
| 6 | Staging cutover decision recorded (separate from prod decommission) | **✅ Evidence met** | Phase **4N** complete — [execution log §4N](./CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md); staging API on Central PG since 4 Dec 2026; Supabase staging project **rollback only**. **Owner:** acknowledge 4N record satisfies this row. |

---

## Rollback inventory (unchanged — required until execute sign-off)

| Asset | Status |
|-------|--------|
| Supabase prod `ihjmwiytiqajejnnvroi` | **Active** (rollback) |
| Supabase staging `tnvjesekmmnvbfevlwmd` | **Active** (rollback) |
| vm100 `.env.supabase-backup-20261204T151032Z` | **Kept** (per 4L) |
| Coolify staging `.env.supabase-backup-*` | **Kept** (per 4N notes) |

---

## Outstanding (bukan blocker 4M minimum, tetapi sebelum execute decommission)

| Item | Owner action |
|------|----------------|
| Duplicate Cursor secret `SUPABASE_STAGING_POSTGRES_PASSWORD` | Unbind per [CURSOR-SECRETS-SUPABASE-UNBIND-2026-12-07.md](../operations/CURSOR-SECRETS-SUPABASE-UNBIND-2026-12-07.md) (canonical: `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`) |
| Restic **restore drill** on hub since last B2 snapshot growth | Consider one drill per [BACKUP-ARCHITECTURE-OVH.md](./CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md) before cancel Supabase |
| Weekly monitoring days **8–30** | Pilih: teruskan cadangan parallel-window atau stop at day 7 minimum |
| Production I1 (A6) | ✅ **Complete** 7 Dec — [execution](../foundation-identity/I1-A6-PRODUCTION-EXECUTION-2026-12-07.md); decommission DB masih berasingan |

---

## Cadangan keputusan (owner — tick satu setiap baris)

Copy ke PR / nota bila anda sign-off:

| Keputusan | Pilihan |
|-----------|---------|
| **A. Parallel window minimum** | [ ] 7 hari 4M mencukupi untuk *planning* decommission · [ ] Mahu 14–30 hari lagi monitor mingguan |
| **B. Parity** | [ ] Terima kiraan stabil Central PG tanpa Supabase re-compare · [ ] Jalankan satu parity read-only dulu |
| **C. Rollback** | [ ] Saya faham script + backup `.env`; tiada rollback diperlukan setakat ini |
| **D. Staging 4N** | [ ] Cutover staging direkodkan; Supabase staging kekal rollback sehingga fasa execute |
| **E. Execute decommission Supabase** | [ ] **Belum** — hanya planning · [ ] **Lulus** execute (fasa berasingan + checklist Phase 2) |

**Jangan** padam projek Supabase atau buang backup `.env` sehingga **E** diluluskan secara eksplisit.

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 07:47 | Initial owner worksheet after day 7 probe |
| 0.2 | 2026-12-07 ~08:00 | Owner decisions recorded in [OWNER-SIGNOFF](./CENTRAL-POSTGRESQL-4M-OWNER-SIGNOFF-2026-12-07.md) |
| 0.3 | 2026-12-07 ~23:30 | Post-A6 snapshot: prod **8** migrations; A6 complete; Cursor unbind runbook link |