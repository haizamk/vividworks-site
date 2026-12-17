# GOSME ACC — K1 security / access engineering checklist

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Scope** | Repository-only K1 (matrix conformance, local verify) — **no** staging ops |
| **Source** | Implementation Scope §3 **K1**; MDR Phase K workstreams |

---

## In scope (engineering)

| # | Item | Artifact |
|---|------|----------|
| K1-1 | Laravel `PlatformRole` / `PlatformPermission` unit coverage | `PlatformRolePermissionTest.php` |
| K1-2 | Canonical matrix fixture shared with staff SPA | `platform-staff/fixtures/platform-role-matrix.json` |
| K1-3 | SPA loads matrix from fixture (no drift) | `rolePermissionFixtures.ts` |
| K1-4 | Cross-stack matrix test | `PlatformRolePermissionMatrixFixtureTest.php`, Vitest canonical test |
| K1-5 | Local verify script | `scripts/gosme-k1-matrix-verify-local.sh` |
| K1-6 | PR template / review hook | `.github/pull_request_template.md` (Section 1) |

## B1 remediation

Workstream **B1** recorded **no additional remediation PR** after readiness pass. Re-open only if new gap found with owner authorization.

## Out of scope

- Staging browser matrix (`GOSME-PHASE-K-STAGING-ROLE-MATRIX-CHECKLIST-v1.0.md`).
- Legacy bearer retirement or route removal.
- Production/staging env or flag changes.

---

## Automated verify

```bash
./scripts/gosme-k1-matrix-verify-local.sh
```

Regenerate fixture after `PlatformRole` edits:

```bash
php laravel/bin/export-platform-role-matrix.php
```