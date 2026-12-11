# AUTH-UI-STG Phase F — Staging deployment & acceptance

**Date (UTC):** 2026-12-11  
**Authorization:** Owner-approved Phase F (`VIVIDWORKS AUTH-UI-STG — PHASE F`)  
**Canonical commit:** `3cf55c744c89d79138c10996aa91ccf71d393413` (PR #63 merge on `main`)  
**Production:** Not accessed, not deployed, not migrated.

**Final verdict:** **PHASE F COMPLETE — STAGING ACCEPTED**

---

## F0 — Pre-deployment verification

| Check | Result |
|-------|--------|
| Origin `main` @ `3cf55c744c89d79138c10996aa91ccf71d393413` | **Verified** (`git fetch origin main`) |
| GitHub mirror deploy source | `haizamk/vividworks-site` `main` |
| Mirror contained merge commit before sync | **Behind** at `17abbc9a38445bc88e7b0e09df73b90ed5152ba0` |
| Mirror fast-forward (no force-push) | **Done** via `.github/scripts/push-to-github.sh` → mirror `main` @ `3cf55c7` |
| API Coolify app | `vividworks-laravel-staging-api` UUID `cuasxybecmgbxocno5unto0x` |
| Frontend Coolify app | `vividworks-saas-staging-ui` UUID `6rsop9mwkmgnvccmmzd06z3r` |
| Both build from | `haizamk/vividworks-site` / `main` (`Dockerfile.laravel` API, `Dockerfile` SPA) |
| `APP_ENV` in API container | `staging` |
| `DB_DATABASE` / `current_database()` | `vividworks_staging_db` |
| Staging FQDNs | `https://api-staging.vividworks.my`, `https://app-staging.vividworks.my` |

**Note:** Coolify row `COOLIFY_ENVIRONMENT_NAME=production` is the Coolify project label; application names and FQDNs above identify **staging** resources.

---

## F1 — Staging database backup (Central PG hub)

| Item | Value |
|------|--------|
| Database | `vividworks_staging_db` on Central PostgreSQL hub (Restic/OVH procedure) |
| Procedure | `sudo VW_PG_BACKUP_DIR=/var/backups/central-postgresql VW_PG_CONFIG_DIR=/etc/central-pg-backup /usr/local/sbin/vividworks-ovh-restic-backup.sh` on hub |
| Restic snapshot ID | `38e87417` |
| Tag / stamp | `postgres,daily,20261211T054938Z` |
| Object path | `/postgres/vividworks_staging_db_20261211T054938Z.dump` |
| Size | **112.353 KiB** |
| Snapshot time (UTC) | **2026-12-11 13:49:57** |

No credentials or connection strings recorded.

---

## F2 — Staging API deployment

| Item | Value |
|------|--------|
| Coolify deployment UUID | `a64c2df3-3c65-41b4-9bec-5aba7a382ff6` |
| Deployed commit | `3cf55c744c89d79138c10996aa91ccf71d393413` |
| Container name prefix | `cuasxybecmgbxocno5unto0x-20261211T054…` |
| Health | `GET https://api-staging.vividworks.my/api/health` → **HTTP 200** `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `SOURCE_COMMIT` in container | `3cf55c744c89d79138c10996aa91ccf71d393413` |
| CORS preflight | `OPTIONS /api/login` with `Origin: https://app-staging.vividworks.my` → **204**, `Access-Control-Allow-Origin: https://app-staging.vividworks.my` |

---

## F3 — Staging migration

| Preflight | Result |
|-----------|--------|
| DB identity | `APP_ENV=staging`, `vividworks_staging_db` |
| Backup from F1 | `38e87417` present before migrate |
| Migration status before | `2026_12_11_043900_normalize_user_emails_to_lowercase` **Pending** |
| Collision preflight | **PASS — ZERO COLLISIONS** (`user_collisions=0`, `token_collisions=0`) |
| Deployed migration code | `password_reset_tokens` uses `orderBy('email')->lazy()` on deployed image |

**Execution:** `php artisan migrate --force` in staging API container → migration **DONE** (~51 ms).

| Post-migration check | Result |
|----------------------|--------|
| Row in `migrations` table | **Yes** |
| `users` non-normalized email count | **0** |
| `password_reset_tokens` non-normalized email count | **0** |
| Users with uppercase letters in `email` | **0** |

No user email addresses printed in logs or this report.

---

## F4 — Staging frontend redeployment

| Item | Value |
|------|--------|
| Coolify deployment UUID | `7cd18e64-966c-4602-9adc-6a10b98491ae` |
| Deployed commit | `3cf55c744c89d79138c10996aa91ccf71d393413` |
| `SOURCE_COMMIT` | `3cf55c744c89d79138c10996aa91ccf71d393413` |
| `VITE_SITE_URL` | `https://app-staging.vividworks.my` |
| `VITE_LARAVEL_API_URL` | `https://api-staging.vividworks.my` |
| Routes (HTTP) | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` → **200** each |
| Bundle | Main asset `index-DMpLWwtb.js` on `/login`; lowercase normalization present in shipped SPA (UI + API verified below) |

`vividworks.my` production marketing containers unchanged.

---

## F5 — Authentication smoke tests

**Identity:** owner-approved staging account (`Vividworks11@gmail.com` logical identity; stored as lowercase after migration). Password used from owner context only — **not** recorded here.

### API (Bearer / Sanctum)

| Test | Result |
|------|--------|
| Login with lowercase email | **200**, token issued |
| Login with mixed-case email | **200**, token issued |
| Login with uppercase email | **200**, token issued |
| Register duplicate logical email (uppercase variant) | **422** validation (duplicate) |
| Logout after login | **HTTP 200** |

### UI (no form submit that sends email; no password typed in browser automation)

| Route | Note visible | Auto-lowercase on type/paste |
|-------|--------------|------------------------------|
| `/login` | **Yes** (Malay copy) | **Yes** |
| `/register` | **Yes** | **Yes** |
| `/forgot-password` | **Yes** | **Yes** |
| `/reset-password` (fake token, lowercase prefilled email) | **Yes** | Email field **read-only**; prefilled lowercase only |

**Artifacts:** screenshots and demo video under `/opt/cursor/artifacts/` (`auth-ui-stg-*.png`, `auth-ui-stg-login-lowercase-demo.webm`).

### Skipped (documented)

| Test | Reason |
|------|--------|
| Additional verification email | Owner limit: max one verification email already consumed in prior Phase A/E testing |
| Additional password-reset email | Owner limit: max one reset email already consumed; no further `POST /api/forgot-password` for live send |
| Live forgot/reset casing via email link | Covered indirectly by API login casing + UI field normalization; end-to-end email flows not re-triggered |

---

## F6 — Summary

| Phase | Outcome |
|-------|---------|
| F0 | SHA + mirror + staging identity verified |
| F1 | Fresh Restic backup `38e87417` |
| F2 | API @ `3cf55c7`, healthy, CORS OK |
| F3 | Email normalization migration applied; DB checks pass |
| F4 | SPA @ `3cf55c7`, routes 200, env vars correct |
| F5 | API casing + UI note/lowercase pass; email sends not repeated |

**Production:** not touched.