# GOSME — Day 4: Customer pilot E2E report

**Audit timestamp (UTC):** 2026-12-12T07:51:33Z – 07:52:42Z  
**Authorization:** Owner authorized **Day 4** execution (2026-12-12).  
**Repo commit (docs baseline):** `30251a2` + Day 4 artifacts on `main`  
**Production mutation:** **Yes — controlled pilot only** (publish + unpublish on production stack; slug cleaned up to **unpublished** / edge **404** at end)

---

## 1. Pilot scope

| Item | Value |
|------|--------|
| **Pilot type** | **Technical production pilot** — not a named external customer sign-off |
| **Slug** | `gosme-pilot-khairul-dec12` (non-smoke naming) |
| **Public URL** | `https://gosme-pilot-khairul-dec12.gosme.my/` |
| **SiteSpec source** | Existing I2 prod E2E fixture generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf` |
| **Project** | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` |
| **Runtime** | `vividworks-laravel-production` (Docker on vm100) |
| **Customer PII** | **None** — fixture user/generation only |
| **Post-pilot state** | **Unpublished**; edge **404** verified |

**Classification:** **VERIFIED** for publish → browse → unpublish on production. **NOT VERIFIED** for **PILOT-SIGNOFF** (no external customer acceptance).

---

## 2. E2E results

| Step | Result | Timing |
|------|--------|--------|
| `GET /api/health` (prod) | **200** | — |
| `SiteReleasePublisher::publish` + `SitePublicationActivator::activate` | **OK** | **~7.4 s** control plane |
| Release id | `4e87bce8-6763-4dd0-b370-403b7eeb9e60` | — |
| Edge browse `GET` site URL | **200** attempt **1** | **~0 s** KV (immediate) |
| `X-Vividworks-Delivery-Env` | `production` | — |
| `unpublish` | **OK** | **~4.5 s** control plane |
| Edge after unpublish | **404** attempt **12** | **~56 s** KV propagation |

Machine-readable log: `docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh` → JSON report (agent run: `/opt/cursor/artifacts/gosme-pilot-e2e-report.json`).

---

## 3. Staging browse (sanity, read-only)

| URL | HTTP |
|-----|------|
| `https://api-staging.vividworks.my/api/health` | **200** |
| `https://demo-spae2e-demo.gosme.my/` | **200** (existing staging delivery) |

No new staging publish executed in Day 4.

---

## 4. Findings

| ID | Finding | Class |
|----|---------|--------|
| D4-01 | Production pilot slug live + HTTPS **200** with production delivery header | **VERIFIED** |
| D4-02 | Unpublish clears public site after KV delay | **VERIFIED** |
| D4-03 | KV unpublish slower than publish (~56 s vs immediate) | **WARNING** (expected eventual consistency) |
| D4-04 | External customer **PILOT-SIGNOFF** | **NOT STARTED** |
| D4-05 | New AI generation in pilot (prod W1 OFF) | **NOT RUN** — used fixture SiteSpec |

---

## 5. Tooling added

```bash
GOSME_PILOT_SLUG=gosme-pilot-khairul-dec12 \\
  ./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```

---

## 6. Recommended next steps (Day 5 / owner)

1. Optional: repeat pilot with **real** customer project after explicit data authorization + slug allocation.
2. Record **G-RTO** + complete **G-ALERT** for publish failures (Day 5).
3. If KV unpublish SLA matters for support, document **~60 s** edge propagation in pilot runbook.

---

## 7. References

- `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`
- `docs/governance/GOSME-OWNER-DECISIONS-2026-12-12.md`
- `docs/operations/GOSME-DAY3-MONITORING-DEPLOY-REPORT-2026-12-12.md`