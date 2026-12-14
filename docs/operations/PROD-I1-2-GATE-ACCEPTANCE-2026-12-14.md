# PROD-I1-2-GATE — production customer E2E acceptance

**Date (UTC):** 2026-12-14  
**Owner:** Khairul — authorized with **OD-1** launch scope  
**API:** `https://api.vividworks.my`  
**Run id:** `20261214T111048Z`  
**Script:** `docs/infrastructure/scripts/prod-i1-i2-gate-e2e.sh`

**Verdict:** **PASS** — fresh user (not Dec-8 I2 fixture journey)

No passwords, bearer tokens, or verification URLs are stored in this repository.

---

## Steps

| Step | HTTP | Evidence |
|------|------|----------|
| Health | **200** | `ok:true`, `storage:postgres` |
| Register | **201** | `user_id` `01a2743f-8593-721b-91cb-525b30b74fe2` |
| Verify email | **200** | Gmail delivery from `noreply@mail.vividworks.my`; signed link clicked once |
| Login | **200** | `email_verified: true` |
| Onboarding | **200** | `Onboarding sudah lengkap` / tenant `01a2743f-bd62-7238-ac99-7b85a38595df` |
| Create project | **201** | `project_id` `vw_prodi12g_01m9t40488vz62p6xd40vhpmxe`; template `minimal-clean` |
| Design generation (Mode B check) | **200** | `delivery_classification: unknown` (prod W1 **OFF**) |

Machine-readable: `docs/operations/evidence/prod-i12-gate-20261214T111048Z.json`  
Operator logs: `/opt/cursor/artifacts/prod-i12-gate-run-final.log` (agent VM)

---

## Relation to prior I2 prod E2E (2026-12-08)

The **I2-PRODUCTION-E2E** run proved I2 deploy on fixture user `01a2548f-…`. **PROD-I1-2-GATE** requires a **fresh** customer path for launch — satisfied by this run.

---

## Rerun

```bash
./docs/infrastructure/scripts/prod-i1-i2-gate-e2e.sh
# Complete verify via PROD_I12_VERIFY_URL from inbox, or one-shot after verify:
PROD_I12_STAMP=... PROD_I12_EMAIL=... PROD_I12_PASSWORD=... PROD_I12_USER_ID=... \
PROD_I12_SKIP_VERIFY=1 ./docs/infrastructure/scripts/prod-i1-i2-gate-e2e.sh
```