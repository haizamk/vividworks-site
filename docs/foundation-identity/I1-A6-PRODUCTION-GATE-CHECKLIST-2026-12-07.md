# I1 — Production deploy gate (A6) checklist

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Target:** `https://api.vividworks.my` + Central PG `vividworks_production_db`  
**Milestone:** P0 — Production I1 closed (per [PRODUCTION-READINESS-AUDIT-2026-11-30.md](../PRODUCTION-READINESS-AUDIT-2026-11-30.md) §13)

Staging proof already exists: [I1-STAGING-VERIFY-2026-11-30.md](./I1-STAGING-VERIFY-2026-11-30.md), [I1-A2-PASSWORD-RESET-DELIVERY-2026-12-06.md](./I1-A2-PASSWORD-RESET-DELIVERY-2026-12-06.md), [I1-PASSWORD-RESET-A5-2026-12-05.md](./I1-PASSWORD-RESET-A5-2026-12-05.md).

---

## Preconditions (before `artisan migrate` on production)

| # | Gate | Status |
|---|------|--------|
| G1 | 4M sign-off + APIs on Central PG | **Done** 7 Dec 2026 |
| G2 | Hub Restic backups + restore drill OK | **Done** 7 Dec 2026 |
| G3 | Supabase **not** in active `.env` (rollback files only) | **Done** (4L / 4N) |
| G4 | Owner **explicit** approval for prod identity migrations | **Pending** — tick before migrate |
| G5 | Logical backup **immediately before** migrate (hub restic or `pg_dump` prod DB) | **Pending** |
| G6 | Resend **production** domain + from-address verified for verify/reset mail | **Verify** |
| G7 | vm100 `APP_URL`, `FRONTEND_URL`, mail vars match production URLs | **Verify** on host |
| G8 | Marketing prod build includes `VITE_LARAVEL_API_URL=https://api.vividworks.my` + `/reset-password` route | **Verify** before reset E2E |

---

## Execute sequence (controlled maintenance)

1. **Announce** short maintenance window (optional; API stays up if migrate is non-breaking).
2. **Backup** — record restic snapshot id or dump path in this doc.
3. On vm100 app tree: deploy Laravel artifact from approved `main` commit (same as staging I1 code path).
4. `php artisan migrate --force` — **identity / I1 migrations only**; do **not** enable I2 until separate gate.
5. `php artisan config:clear` (and `config:cache` only if already practice on vm100).
6. **Smoke (automated):** `./vendor/bin/phpunit` — I1 suites green against **staging** in CI; prod: curl health + optional read-only `migrate:status`.
7. **Smoke (owner inbox):** register **test user** → verify e-mail link → login → forgot/reset on **production** URLs (no public marketing CTA required).
8. Document pass/fail in new section below; merge ops note PR.

**Rollback:** restore pre-migrate dump to `vividworks_production_db` **or** redeploy previous Laravel tag **only** with owner decision — do not use Supabase `.env` without incident record.

---

## Out of scope (A6)

- I2 tenant / subscription / projects migrations on production
- I3 F1 `verified` middleware on production F1 routes
- W2 publication
- Changing Supabase projects
- Removing `.env.supabase-backup-*`

---

## Execution record

| Field | Value |
|-------|--------|
| Approved by | |
| Migrate at (MYT) | |
| `main` commit | |
| Backup snapshot / dump | |
| Post-migrate migrations count | |
| Owner E2E (register/verify/login/reset) | |
| Notes | |

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | Initial gate after 4M + Supabase disengagement |