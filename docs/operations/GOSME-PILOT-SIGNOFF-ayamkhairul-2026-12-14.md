# GOSME — PILOT-SIGNOFF **ayamkhairul** (owner production pilot)

**Date (UTC):** 2026-12-14  
**Prerequisite:** **OD-11 Mode A**, **GATE2-EXEC-1**, **GATE3** verified; tenant project reset prior to this run  
**Site:** **https://ayamkhairul.gosme.my/**

---

## Pilot record

| Field | Value |
|-------|--------|
| Customer / project name | **Ayam Segar Khairul** |
| Production slug | **`ayamkhairul`** → `https://ayamkhairul.gosme.my/` |
| Project id | `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` |
| Generation id (SiteSpec source) | `147aff11-a2b1-4426-b399-2ab64edf2a07` |
| Tenant user | `haizamk@gmail.com` (`01a2748b-3e6b-71ee-b44c-9cfac4047c7e`) |
| Active release id (at publish) | `ddf91daa-c806-4701-b402-598d7c0f34d3` |
| Owner data authorization | **Yes** — owner pilot on production |
| Generation outcome | **`completed`** / **`sync_completed`** (~13s, W1 prod) |
| Pilot run UTC | `2026-12-14T13:54:08Z` (create) → `13:55:51Z` (publish) |

---

## Acceptance checklist

- [x] Site loads HTTPS on `ayamkhairul.gosme.my` (edge **200**, `x-vividworks-delivery-env: production`)
- [x] Journey: register → onboard → wizard → W1 prod generation → publish
- [x] Prior pilot slug `khairul-haizam` unpublished and publication row removed (slug freed)
- [x] **G-RTO** runbook referenced (`GOSME-G-RTO-RUNBOOK-2026-12-12.md`)
- [x] **ENT-FREE-1** — first generation consumed for tenant (second generation expected **422** `quota.generation`)
- [ ] External non-owner customer sign-off — **N/A** (owner-operated pilot); add separate record when a second customer is authorized

---

## Sign-off

| Role | Name | Date (UTC) |
|------|------|------------|
| VividWorks owner / pilot operator | Khairul Haizam | 2026-12-14 |
| External customer | — | N/A (owner pilot) |

---

## Cross-references

| Doc | Note |
|-----|------|
| `GOSME-OD-11-MODE-A-AMENDMENT-2026-12-14.md` | Production W1 ON |
| `GOSME-GATE2-EXEC-1-ACCEPTANCE-2026-12-14.md` | Gate 2 execution |
| `GOSME-LAUNCH-STATE-2026-12-14.md` | Consolidated launch posture after Mode A + owner pilot |