# GOSME ACC — K-Gate 2 execution record

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 18 December 2026 |
| **Owner authorization** | Khairul — execute K-Gate 2; close W1 + continue W2 (2026-12-18) |
| **Scope** | **W0–W2** — staging, docs, preview inventory — **no** K-Gate 3, **no** production |

---

## 1. Authorized waves

| Wave | Consumers | Environment | Status |
|------|-----------|-------------|--------|
| **W0** | R-06, R-13 | `api-staging.vividworks.my` | **COMPLETE** |
| **W1** | R-08, R-09 | Operator docs | **CLOSED** |
| **W2** | **R-04** | `preview.vividworks.my` / `vividpreview-site` | **COMPLETE** |

**Not in scope:** R-07 prod, R-15 automation, legacy retirement (K-Gate 3).

---

## 2. W0 — staging inquiry parity

| Step | Tool | Result |
|------|------|--------|
| Legacy L1 + platform list same IDs | `scripts/gosme-k-gate2-w0-staging-inquiry-parity.sh` | **PASS** — total **2**, `id_sets_match=True` |
| Legacy coexistence | `gosme-g1-5-staging-legacy-coexistence.sh` | anon **401**, bearer **200** |

---

## 3. W1 — operator documentation (**CLOSED**)

| ID | Action | Result |
|----|--------|--------|
| R-08 | M3 runbook: platform sandbox catalog | **DONE** |
| R-09 | README: staging L1 vs platform listing | **DONE** |

Owner: W1 closed — operators should prefer platform paths on staging; legacy remains until K-Gate 3.

---

## 4. W2 — preview marketing (R-04)

**Tool:** `scripts/gosme-k-gate2-w2-preview-legacy-inventory.sh`  
**Artifact:** `k-gate2-w2-preview-inventory.log`

| Finding | Value |
|---------|--------|
| Runtime | Node Express `vividpreview-site` (`storage: file`) |
| Legacy bearer env on container | **Absent** (`legacy_inquiries_env_key_present=0`) |
| `GET preview…/api/inquiries` (no bearer) | **404** (route hidden) |
| `GET api-staging…/api/inquiries` (no bearer) | **401** (Laravel legacy live) |
| `VITE_LARAVEL_API_URL` (build env host) | `api-staging.vividworks.my` |

**W2 decision:** **No preview legacy L1 cutover required** — R-04 legacy consumer **inactive** on preview. Hub/ACC operators continue via **staging Laravel** (W0 platform + legacy coexistence). Re-enable preview Express L1 only with explicit ops decision; if enabled later, use platform API on staging instead of adding bearer to preview container.

Inventory checklist C1–C5: satisfied for R-04 (see log).

---

## 5. Coexistence (unchanged)

Legacy L1/L2 remain on **staging Laravel**. Platform API enabled on staging. Preview marketing **does not** expose legacy L1 today.

---

## 6. Next (K-Gate 2 remaining)

| Wave | Consumers | Status |
|------|-----------|--------|
| **W3** | R-07, R-11 | **NOT STARTED** — owner gate + prod checklist |
| **W4** | R-01–R-03 | Repo/test path (optional) |
| **K-Gate 3** | Legacy retirement | **NOT AUTHORIZED** |