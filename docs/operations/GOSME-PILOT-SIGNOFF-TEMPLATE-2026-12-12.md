# GOSME — PILOT-SIGNOFF template (external customer)

**Status:** **TEMPLATE** — complete when a real customer pilot is authorized  
**Prerequisite:** Technical path **VERIFIED** (`gosme-pilot-khairul-dec12`, Day 4)

---

## Pilot record

| Field | Value |
|-------|--------|
| Customer / project name | _fill_ |
| Production slug | _e.g. `kedaiabc` → `https://kedaiabc.gosme.my/`_ |
| Project id | _fill_ |
| Generation id (SiteSpec source) | _fill_ |
| Owner data authorization | **Yes / No** — date |
| Pilot run script output | Attach JSON from `prod-gosme-pilot-e2e.sh` |

---

## Acceptance checklist

- [ ] Customer confirmed site loads over HTTPS on `{slug}.gosme.my`
- [ ] Content matches approved SiteSpec / generation
- [ ] Unpublish or rollback procedure explained to customer
- [ ] Support contact documented
- [ ] **G-RTO** targets accepted (`GOSME-G-RTO-RUNBOOK-2026-12-12.md` §2)

---

## Sign-off

| Role | Name | Date |
|------|------|------|
| Customer | | |
| VividWorks owner (Khairul) | | |

---

## Rerun pilot E2E

```bash
GOSME_PILOT_SLUG='<slug>' \\
GOSME_PILOT_GENERATION_ID='<uuid>' \\
GOSME_PILOT_PROJECT_ID='<project>' \\
GOSME_PILOT_KEEP_PUBLISHED=1 \\   # optional: leave {slug}.gosme.my live after sign-off
./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```