# GOSME ACC — K5 staging browser execution record

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Mode** | Staff SPA **local** (`127.0.0.1:4322`) proxying `/api` → `https://api-staging.vividworks.my` |
| **Authorization** | G1-5 staging API enabled + owner temp-password choice |
| **Overall** | **VERIFIED** (four roles; Ops `/staff` recheck after throttle env `0`) |

---

## 1. Prerequisites (checklist §1)

| # | Item | Status |
|---|------|--------|
| E1 | Staff SPA against staging API | ☑ local dev + `STAFF_API_PROXY_TARGET` |
| E2 | Platform API flag on staging | ☑ (G1-5) |
| E3 | Migrations + tables | ☑ |
| E4 | SUPER bootstrap | ☑ + three K5 fixture staff rows |
| E5 | Four role test users | ☑ staging fixture emails (password **OOB**) |
| E6 | Legacy L1 bearer key unchanged | ☐ not curl-tested this session |
| E7 | URLs | API `api-staging.vividworks.my`; SPA `127.0.0.1:4322` |

---

## 2. Results summary

| Role | Login | Nav / guards | Evidence |
|------|-------|--------------|----------|
| SUPER | PASS | All routes sampled PASS | `k5-staging-role-matrix-super-demo.mp4`, `k5/k5-super-*.png` |
| OPS role | PASS | Staff read-only UI; `/staff` 4 rows after `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=0` | `k5-ops-staff-after-throttle-fix.mp4` |
| BILLING | PASS | Nav excludes staff/audit/inquiries; direct URL blocked | `k5r-billing-*.png` |
| SUPPORT | PASS | Read inquiries; no export button; filtered audit | `k5r-support-*.png`, restricted demo mp4 |

**Fixtures applied:** K5 test users required `email_verified_at` before platform login (same password as bootstrap user).

**Throttle follow-up (2026-12-18):** `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=0` on Coolify staging + deploy `54fe345`. Burst 15× `GET /staff` → 15×200. **Restore** to `6` (or `60`) after K5 window before prod cutover.

---

## 3. Artifacts (agent VM, not in git)

| Artifact | Path |
|----------|------|
| SUPER demo video | `/opt/cursor/artifacts/k5-staging-role-matrix-super-demo.mp4` |
| Restricted roles video | `/opt/cursor/artifacts/k5-staging-role-matrix-restricted-demo.mp4` |
| Ops staff recheck (post-throttle) | `/opt/cursor/artifacts/k5-ops-staff-after-throttle-fix.mp4` |
| Screenshots | `/opt/cursor/artifacts/k5/`, `/opt/cursor/artifacts/k5/k5r-*` |

---

## 4. Password reset (ops reference)

Platform staff login uses the **User** password (linked `platform_staff` row).

| Method | When |
|--------|------|
| **A — E-mel** | `POST /api/forgot-password` then `POST /api/reset-password` (staging mail: Resend; link uses `FRONTEND_URL`) |
| **B — Container tinker** | `Hash::check` / set `$user->password` on staging Coolify container (preferred for fixture accounts) |
| **C — Owner temp** | Single staging-only password for K5 window; rotate after matrix (this run) |

Never commit passwords or tokens.