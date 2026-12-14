# GOSME — PILOT-SIGNOFF (dogfood customer — VividWorks)

**Template:** `GOSME-PILOT-SIGNOFF-TEMPLATE-2026-12-12.md`  
**OPS-PILOT-1:** **FULL** — `GOSME-OPS-PILOT-1-ACCEPTANCE-2026-12-14.md`  
**Verdict:** **DONE** — first authorized **external-format** customer sign-off (dogfood; owner-as-customer)  
**Next (launch):** **OD-11 / OD-1** → `GOSME-LAUNCH-SCOPE-OD-1-OD-11-2026-12-14.md`

---

## Pilot record

| Field | Value |
|-------|--------|
| Customer / project name | **VividWorks** (GOSME dogfood — Khairul Haizam) |
| Production slug | `vividworks` → **https://vividworks.gosme.my/** |
| Project id | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` (`I2 Prod E2E 20261208T073012Z` on hub Postgres) |
| Generation id | `249469d8-635e-45bb-9dc1-ea611d0b7bcf` (`completed`; Canonical SiteSpec — I4.17 / Gate 3 lineage) |
| Owner data authorization | **Yes** — 2026-12-14 (dogfood; sole completed prod generation at pilot time) |
| Post-pilot site state | **LIVE** (`GOSME_PILOT_KEEP_PUBLISHED=1`) |
| Release id | `ce5b545f-c700-4f2d-b22b-abe4a52bcb38` |
| Pilot E2E JSON | `docs/operations/evidence/gosme-pilot-signoff-vividworks-e2e.json` |
| Run UTC | `2026-12-14T10:58:36Z` — script exit **0** |

**Note on IDs:** Hub production had **one** `completed` generation at sign-off time; dogfood pilot uses that production project/generation with explicit owner authorization (not a separate smoke slug).

---

## Acceptance checklist

- [x] Site loads HTTPS on `vividworks.gosme.my` (edge **200**, attempt **7**, ~32 s KV)
- [x] `X-Vividworks-Delivery-Env: production`
- [x] Content matches approved SiteSpec / generation — **customer confirmed OK** (Khairul, **2026-12-14** via ops chat; generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf`)
- [x] Unpublish / rollback explained — `GOSME-G-RTO-RUNBOOK-2026-12-12.md`, Laravel unpublish API, edge ~60 s KV for takedown
- [x] Support contact — **vpsrush@gmail.com** (GOSME ops Gmail path **LIVE**)
- [x] **G-RTO** targets accepted — runbook §2 **APPROVED** 2026-12-12

---

## Sign-off

| Role | Name | Date (UTC) |
|------|------|------------|
| Customer (dogfood) | Khairul Haizam | 2026-12-14 |
| VividWorks owner | Khairul Haizam | 2026-12-14 |

---

## Rerun (keep site live)

```bash
GOSME_PILOT_SLUG=vividworks \
GOSME_PILOT_PROJECT_ID=vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j \
GOSME_PILOT_GENERATION_ID=249469d8-635e-45bb-9dc1-ea611d0b7bcf \
GOSME_PILOT_KEEP_PUBLISHED=1 \
./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```