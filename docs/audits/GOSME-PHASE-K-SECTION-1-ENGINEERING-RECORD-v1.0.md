# GOSME ACC — Section 1 engineering record

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Scope** | E-CI-* , E-DOC-* , E-K1-1 , E-K3-1 , E-EXPRESS (repo only) |

---

## Delivered

| ID | Item |
|----|------|
| E-CI-1 | `marketing-verify.yml` + `laravel-platform-verify.yml` extended |
| E-CI-2 | `npm run test:platform-staff-spa` + `scripts/run-staff-spa-vitest.mjs` |
| E-CI-3 | Customer sample PHPUnit in `laravel-platform-verify` |
| E-DOC-1 | README L1 host clarification; M3 runbook platform PUT row; `GOSME-EXPRESS-VS-LARAVEL-L1-INQUIRIES.md` |
| E-DOC-2 | MDR Decision 9 aligned with §9.3 (no `--force`) |
| E-K1-1 | `.github/pull_request_template.md` + K4 checklist link |
| E-K3-1 | `LegacyPlatformInquiryParityTest`, `scripts/gosme-inquiry-parity-local.sh` |
| E-EXPRESS | Documented Express vs Laravel L1 (no code removal) |
| E-MERGE | Branch rebased on `main`; PR **#104** updated (owner merge) |

---

## Verification

Platform PHPUnit **122** / staff SPA Vitest **32** / marketing `npm test` **60** — VM **0** fail.