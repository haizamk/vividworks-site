# GOSME ACC — G1-5 production smoke checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 18 December 2026 |
| **Scope** | Production staff SPA + `api.vividworks.my` platform API — **no** legacy retirement |

**Automated (no credentials):**

```bash
./scripts/gosme-g1-5-production-precheck.sh
./scripts/gosme-g1-5-production-smoke-readonly.sh
```

---

## E. Environment

| ID | Check | Status | Notes |
|----|-------|--------|-------|
| E1 | Staff SPA HTTPS loads login | ☑ | Owner 2026-12-18 |
| E2 | Platform login route **422** empty body | ☑ | Agent precheck |
| E3 | Legacy L1 **404** without bearer | ☑ | Coexistence off (empty token) |
| E4 | `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=60` on production API | ☑ | 2026-12-18 ops |

---

## S. Platform superuser session (designated bootstrap identity)

| ID | Check | Status | Notes |
|----|-------|--------|-------|
| S1 | Login with owner password (OOB) | ☑ | Owner 2026-12-18 after reset |
| S2 | Overview renders | ☐ | Owner walkthrough |
| S3 | Inquiries list loads (may be empty) | ☐ | |
| S4 | Staff list shows bootstrap row | ☐ | |
| S5 | Audit list loads | ☐ | |
| S6 | Logout + re-login | ☐ | |

---

## Post-smoke ops

| Action | When |
|--------|------|
| Add billing / support staff roles for team | Owner creates via Staff UI; credentials OOB |
| Point runbooks to production staff origin | See `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` |
| Staging K5 temp credentials | Rotate or deactivate test users when done |

---

## References

- `GOSME-PHASE-K-G1-5-PRODUCTION-OPS-EXECUTION-RECORD-v1.0.md`
- `GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md` (staging parity template)