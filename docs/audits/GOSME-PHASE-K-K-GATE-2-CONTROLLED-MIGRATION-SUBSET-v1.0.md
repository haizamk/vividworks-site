# GOSME ACC — K-Gate 2 controlled migration subset (plan)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 18 December 2026 |
| **Status** | **EXECUTION** — owner authorized 2026-12-18 (W0/W1 subset A); see `GOSME-PHASE-K-K-GATE-2-EXECUTION-RECORD-v1.0.md` |
| **Inputs** | `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`, `GOSME-PHASE-K-K3-CONSUMER-MIGRATION-ENGINEERING-CHECKLIST-v1.0.md`, G1-5 staging baseline |

---

## 1. Gate posture

| Item | State |
|------|--------|
| K-Gate 0–1 | **COMPLETE** (reconciliation) |
| K1–K5 engineering + staging K5 | **DELIVERED** (`main` post #106) |
| Legacy L1/L2 on staging | **COEXIST** — anon **401**, configured bearer **200** (spot-check 2026-12-18) |
| Platform API on staging | **ENABLED**; throttle **60**/min (restored from K5 window) |
| **K-Gate 2 execution** | **AUTHORIZED** — W0/W1 subset A (staging + docs); prod **NOT** in scope |

---

## 2. Migration waves (recommended order)

| Wave | Environment | Consumers (IDs) | Rationale |
|------|-------------|-----------------|-----------|
| **W0** | Staging API only | **R-06**, **R-13** (same host) | Platform flag + staff already live; legacy L1 verified |
| **W1** | Operator / docs | **R-08**, **R-09**, **R-10**, **R-14** | Human procedures → platform URLs + Sanctum tokens |
| **W2** | Preview marketing stack | **R-04** | **COMPLETE** — legacy L1 inactive on preview; see execution record §4 |
| **W3** | Production API | **R-07**, **R-11** | vm100 + deploy scripts; **hub dump gate** + explicit prod checklist |
| **W4** | Repo / CI | **R-01**, **R-02**, **R-03** | Dev + PHPUnit dual-path retirement prep (no prod touch) |
| **Deferred** | Automation | **R-15** | n8n / GH org secrets — close E5/E6 unknowns first |

**Rule:** No wave starts without **parallel verification** (K3 steps 7–8) on the **same** environment class.

---

## 3. Subset A — first owner-approved cutover candidates

These rows are **technically ready** for platform auth **after** owner assigns staff roles and records cutover date.

| ID | Consumer | Legacy | Platform target | Permissions needed | Blocker |
|----|----------|--------|-----------------|-------------------|---------|
| **R-06** | Staging Laravel API operators | L1 `GET /api/inquiries` | `GET /api/platform/…/inquiries` | `inquiries.view` (+ export if used) | Assign staff user; parser `{ data }` |
| **R-08** | M3 grow-monthly runbook | L2 sandbox catalog PUT | Platform billing sandbox APIs | `billing.catalog.sandbox.write` | Confirm last live L2 use (E4) |
| **R-09** | README / manual curl | L1 | Platform inquiries list | Role with `inquiries.view` | Update docs to **api-staging** host |
| **R-02** | PHPUnit | L1/L2 tests | Dual-path already | N/A | Keep until K-Gate 3 test plan |

**Not in subset A:** **R-04** (preview Express), **R-07** (prod), **R-15** (automation UNKNOWN).

---

## 4. Per-consumer checklist (rollup)

Repeat `GOSME-PHASE-K-K3-CONSUMER-MIGRATION-ENGINEERING-CHECKLIST-v1.0.md` for each ID in the approved wave. Minimum evidence per consumer:

1. Before/after HTTP samples (status + shape, no secrets).
2. Row in ops runbook with cutover timestamp.
3. Owner sign-off column in inventory §3.

---

## 5. Entry criteria (owner — all required)

| # | Criterion |
|---|-----------|
| E1 | Signed **subset** table (§3) naming environments and consumer IDs |
| E2 | Staging **W0** parallel run complete for each consumer in subset |
| E3 | Residual **UNKNOWN** rows either accepted (RR register) or verified |
| E4 | No **K-Gate 3** retirement in same window |

---

## 6. Exit criteria (K-Gate 2 → K-Gate 3 prep)

| # | Criterion |
|---|-----------|
| X1 | All approved consumers use platform Sanctum on approved environments |
| X2 | Legacy L1/L2 still **enabled** (coexistence) until K-Gate 3 sign-off |
| X3 | External consumer inventory updated with **Last verified** dates |
| X4 | No open **P1** incidents on platform staff auth on migrated environments |

---

## 7. Agent vs owner

| Work | Owner | Agent (repo/ops read) |
|------|-------|------------------------|
| Authorize K-Gate 2 wave | ✓ | |
| Assign platform staff to operators | ✓ | |
| Execute consumer URL/token switch | ✓ | |
| Parity scripts, docs, checklists | | ✓ |
| Staging read-only probes | | ✓ (authorized) |
| Prod migrate / flag / bootstrap | | ✗ |

---

## 8. References

- `GOSME-PHASE-K-G1-5-STAGING-OPS-EXECUTION-RECORD-v1.0.md`
- `GOSME-PHASE-K-K5-STAGING-BROWSER-EXECUTION-RECORD-v1.0.md`
- `scripts/gosme-g1-5-staging-legacy-coexistence.sh`
- `scripts/gosme-k3-parity-local.sh`, `scripts/gosme-inquiry-parity-local.sh`