# GOSME — technical pilot rerun (follow-up)

**Date (UTC):** 2026-12-12 08:07–08:09  
**Authorization:** Owner chose fixture-only rerun (same I2 generation as Day 4)  
**Slug:** `gosme-pilot-followup-dec12`  
**URL:** `https://gosme-pilot-followup-dec12.gosme.my/` (unpublished; edge **404** after run)

---

## Results

| Step | Result |
|------|--------|
| Control-plane publish + activate | **OK** (~7.1 s) |
| Edge browse | **200** attempt 1 |
| Control-plane unpublish | **OK** (~3.9 s) |
| Edge after unpublish | **404** attempt 12 (~**56 s** KV propagation) |

Fixture: generation `249469d8-635e-45bb-9dc1-ea611d0b7bcf`, project `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j`.

```bash
GOSME_PILOT_SLUG=gosme-pilot-followup-dec12 \\
  ./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```

Agent artifact: `gosme-pilot-followup-dec12-report.json` (not committed — local run output).