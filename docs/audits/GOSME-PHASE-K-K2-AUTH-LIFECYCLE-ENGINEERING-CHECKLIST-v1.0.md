# GOSME ACC — K2 authentication lifecycle engineering checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Scope** | Repo verification for Phase K **K2** — **no** 2FA (OQ-6), no staff domain allowlist (OQ-5 deferred) |

---

## Laravel platform Sanctum

| # | Requirement | Automated evidence |
|---|-------------|-------------------|
| K2-1 | Login requires verified email + active user + active platform staff row | Platform staff auth feature tests |
| K2-2 | Token name uses `platform-staff:` prefix | Auth feature tests + `PlatformStaffTokenService` |
| K2-3 | Logout deletes **current** token only | Platform staff auth feature tests |
| K2-4 | User suspend deletes **all** Sanctum tokens | User suspension feature tests |
| K2-5 | Staff deactivate revokes **all** Sanctum tokens for user | Staff management deactivate test |
| K2-6 | Suspended user blocked on platform API | Suspended-user middleware tests |
| K2-7 | Feature flag off → platform API **503** | Auth + audit feature tests |

---

## Staff SPA session (client)

| # | Requirement | Automated evidence |
|---|-------------|-------------------|
| K2-8 | Bearer stored in `sessionStorage` only (`gosme.platform.staff.session`) | `platformStaffSession.test.ts` |
| K2-9 | No legacy `LEGACY_BEARER_TOKEN` in SPA | Repo grep / package scope |

---

## Explicitly out of scope (owner)

- 2FA (OQ-6 **C** rejected for Phase K).
- Staff email domain allowlist (OQ-5 **DEFERRED**).
- Production/staging credential rotation or bootstrap execution.

---

## Local verification

```bash
./scripts/gosme-k2-auth-verify-local.sh
npm run test:platform-staff-spa
```