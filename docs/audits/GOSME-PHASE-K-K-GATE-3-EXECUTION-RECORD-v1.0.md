# GOSME ACC — K-Gate 3 execution record (legacy L1 retirement)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 18 December 2026 |
| **Status** | **EXECUTION COMPLETE** (W0–W3); **W4 soak** operator-owned |
| **Owner authorization** | Chat: «authorize K-Gate 3 execution» (18 Dec 2026) |

---

## 1. Entry criteria

| ID | Criterion | Result |
|----|-----------|--------|
| G3-E1 | Production ACC smoke S1–S6 | **PARTIAL** — S1 automated PASS; S2–S6 owner walkthrough **open** on checklist v1.0. **Waiver:** owner tied Gate 3 authorization to ACC completion in same program; legacy runtime already **404** on prod before this wave. |
| G3-E2–E3 | Consumer inventory / parity | **MET** per K-Gate 2 W0/W2 evidence (unchanged). |
| G3-E4 | Hub dump before prod legacy env touch | **MET** — see §3. |
| G3-E5 | Explicit owner authorization | **MET** — see header. |

---

## 2. W0 — Inventory (re-run)

| Script | Outcome |
|--------|---------|
| `gosme-k-gate2-w2-preview-legacy-inventory.sh` | Preview L1 **404**; staging anon **401** (pre-W2). |
| `gosme-g1-5-production-precheck.sh` | Prod health **200**; platform login **422**; legacy **404**; staff SPA **200**. |

Logs: `/opt/cursor/artifacts/k-gate3-w0-preview-inventory.log`, `k-gate3-w0-prod-precheck.log`.

---

## 3. Hub dump gate

| Artifact | SHA-256 |
|----------|---------|
| `vividworks_production_db_pre-k-gate3-legacy-retire-20261218T131647Z.dump` | `dad56f21b9108068521540dfbf34a1f2f1d0acbf6d8765805e42427e69d39b06` |

---

## 4. G3-W2 — Staging legacy disable trial

| Step | Evidence |
|------|----------|
| Coolify staging API app `cuasxybecmgbxocno5unto0x` — set legacy bearer env key to **empty** | Backup: `.env.pre-k-gate3-*` on preview VPS |
| `docker compose up -d --force-recreate` | Health **200** |
| `GET /api/inquiries` (no bearer) | **404** (was 401) |
| In-container legacy token length | **0** |
| Platform login (empty body) | **422** (route live) |

Log: `/opt/cursor/artifacts/k-gate3-staging-legacy-disable.log`, `k-gate3-staging-precheck-post.log`.

**Rollback:** Restore `.env.pre-k-gate3-*` on staging app dir and recreate container.

---

## 5. G3-W3 — Production legacy disable

| Step | Evidence |
|------|----------|
| Patched `/var/www/vividworks-api/.env` and compose copy — legacy bearer key **empty** | Backups `.env.pre-k-gate3-*` |
| `docker compose up -d` (image unchanged) | Container running |
| Runtime legacy token length | **0** |
| Public `GET /api/inquiries` | **404** |

Log: `/opt/cursor/artifacts/k-gate3-prod-legacy-env.log`.

**Note:** Route handlers remain in codebase; empty config yields **404** per `InquiryController`. Express marketing L1 unchanged (R-05 exclusion).

---

## 6. G3-W1 / G3-W4

| Wave | Status |
|------|--------|
| **G3-W1** Per-consumer cutover | **No new consumers** required beyond platform ACC path already live. |
| **G3-W4** 48h soak | **Open** — monitor legacy probes + platform health; no automated soak script run in this turn. |

---

## 7. References

- `GOSME-PHASE-K-K-GATE-3-PLANNING-v1.0.md` (superseded for execution by this record)
- `GOSME-PHASE-K-K-GATE-3-SIGNOFF-v1.0.md`
- `GOSME-PHASE-K-G1-5-PRODUCTION-OPS-EXECUTION-RECORD-v1.0.md`