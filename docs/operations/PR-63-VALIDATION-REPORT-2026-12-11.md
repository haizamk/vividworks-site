# PR #63 — Validation report (AUTH-UI-STG)

**Date:** 2026-12-11  
**PR:** #63 (Origin — `vividworks-site`)  
**Branch:** `cursor/email-lowercase-normalize-cb10`  
**Validation HEAD (start):** `d9985a2244f066d85993652ebeadbbfb2783ce4f`  
**Validation HEAD (after fixes uncovered here):** _(see commit pushed with validation fixes)_

**Final verdict:** **PASS WITH CONDITIONS**

---

## 1. Environment

| Item | Value |
|------|--------|
| Host | Cursor Cloud Agent VM (configured `vividworks-site` environment) |
| OS | Linux (Cursor Cloud Agent image) |
| PHP | **8.3.6** (cli), Zend OPcache 8.3.6 |
| Composer | **2.7.1** |
| PHPUnit | **12.5.40** (from `laravel/vendor`) |
| Isolated DB (default) | SQLite `:memory:` per `laravel/phpunit.xml` |
| Isolated DB (PostgreSQL proof) | Local **PostgreSQL 19.0** on `127.0.0.1`, database `vividworks_phpunit` (created for this run only; not staging/production) |

**Not used:** staging hub Postgres, production, Coolify, VPS SSH to live DB.

---

## 2. Task A — Laravel PHPUnit

### Command

```bash
cd laravel && composer install && ./vendor/bin/phpunit --filter I1EmailNormalizationTest
```

Extended regression:

```bash
./vendor/bin/phpunit --filter 'I1PasswordResetTest|I1EmailNormalizationTest'
```

### Test class and methods discovered (`--list-tests`)

`Tests\Feature\Auth\I1EmailNormalizationTest`:

1. `test_register_stores_email_as_lowercase`
2. `test_register_rejects_duplicate_email_with_different_casing_when_legacy_row_exists`
3. `test_login_accepts_various_email_casing` (data provider × 3 cases)
4. `test_legacy_mixed_case_account_can_log_in_with_any_casing`
5. `test_reset_password_accepts_lowercase_email_for_legacy_mixed_case_user`
6. `test_forgot_password_with_mixed_case_input_for_legacy_user`

**Executed test count:** 8 runs (6 methods; login provider adds 2 extra executions).

### Initial run (HEAD `d9985a2`) — failed

All 6 methods **errored** during `RefreshDatabase` migration:

- `RuntimeException: You must specify an orderBy clause when using this function.`
- Source: `2026_12_11_043900_normalize_user_emails_to_lowercase.php` — `password_reset_tokens` loop used `lazy()` without `orderBy`.

After fixing migration + PHPUnit 12 `#[DataProvider]` attribute (annotation was ignored), results:

### Final SQLite results

| Metric | Value |
|--------|--------|
| Tests | **8** |
| Assertions | **24** |
| Failures | **0** |
| Errors | **0** |
| Skipped | **0** |
| Result | **OK** |

Artifact: `/opt/cursor/artifacts/phpunit-i1-email-normalization.log`

### PostgreSQL compatibility run

Same filter with env overrides (local DB only):

```bash
DB_CONNECTION=pgsql DB_HOST=127.0.0.1 DB_PORT=5432 \
  DB_DATABASE=vividworks_phpunit DB_USERNAME=vividworks_phpunit \
  DB_PASSWORD='<local-only>' \
  ./vendor/bin/phpunit --filter I1EmailNormalizationTest
```

| Metric | Value |
|--------|--------|
| Tests | **8** |
| Assertions | **24** |
| Result | **OK** |

Artifact: `/opt/cursor/artifacts/phpunit-i1-email-normalization-pgsql.log`

### Combined auth regression (SQLite)

```bash
./vendor/bin/phpunit --filter 'I1PasswordResetTest|I1EmailNormalizationTest'
```

**20 tests, 61 assertions, OK.**

---

## 3. Task B — Registration uniqueness review

Implementation (`RegisterController`):

1. `identity.email` middleware lowercases input.
2. Laravel `validate()` including `unique:users,email` (case-sensitive on PostgreSQL).
3. `User::findByEmail()` — rejects if logical identity exists (`LOWER(email)` match).
4. `User::create()` — email mutator stores lowercase.

| Scenario | Expected | Evidence |
|----------|----------|----------|
| Existing **lowercase** email | Rejected | `unique:users,email` fails first (422, `email` validation error). Covered by standard Laravel unique rule after normalization. |
| Existing **mixed-case legacy** email | Rejected | `test_register_rejects_duplicate_email_with_different_casing_when_legacy_row_exists` — **pass**. `findByEmail` runs after `unique` passes; message `E-mel ini sudah didaftarkan.` |
| Uppercase/mixed **new** register | Stored lowercase | `test_register_stores_email_as_lowercase` — **pass** |
| Duplicate logical identity | No second user | Legacy case test + `findByEmail` on login path |

**Validation message consistency:** Legacy case-only duplicates get **Malay** `E-mel ini sudah didaftarkan.` Exact lowercase duplicates typically hit Laravel `unique` first (English default message). Both return **422** with `errors.email` — acceptable but not identical copy.

**Concurrent registration:** Two parallel POSTs with the same email can race between `findByEmail` and `insert`. Mitigation: DB `UNIQUE` on `users.email` after migration normalizes rows; pre-migration case-only duplicates remain an ops concern.

**Database-level uniqueness:** Existing btree unique on `users.email` remains. **No** `citext` / functional unique index added (per scope — separate owner approval). Post-migration, all emails lowercase so unique index aligns with logical identity.

---

## 4. Task C — Staging migration preflight SQL (NOT EXECUTED)

**Owner has not authorized** read-only queries against staging/production. Prepared statements only:

**Users:**

```sql
SELECT LOWER(TRIM(email)) AS normalized_email, COUNT(*)
FROM users
GROUP BY 1
HAVING COUNT(*) > 1;
```

**Password reset tokens:**

```sql
SELECT LOWER(TRIM(email)) AS normalized_email, COUNT(*)
FROM password_reset_tokens
GROUP BY 1
HAVING COUNT(*) > 1;
```

If any row is returned, **do not** run `2026_12_11_043900_normalize_user_emails_to_lowercase` until duplicates are resolved manually.

**No migration executed.** No staging DB connection in this validation.

---

## 5. Validation fixes applied on branch (not merge)

Discovered during PHPUnit execution on this branch:

1. Migration: `orderBy('email')` before `lazy()` on `password_reset_tokens`.
2. Test: `#[DataProvider('loginEmailCaseProvider')]` for PHPUnit 12.

These are required for green CI/local PHPUnit and safe migration during `RefreshDatabase`.

---

## 6. Frontend tests (reference)

Already run on remediation commit:

- `npm test` — 15/15 (includes `shared/identityEmailInput.test.mjs`)

Not re-run in this validation turn (no SPA code changes).

---

## 7. Remaining limitations

1. **Staging collision preflight** not executed — owner must run SQL on hub Postgres before migrate.
2. **Origin/GitHub CI** may still not run Laravel PHPUnit automatically for this diff.
3. **Concurrent register race** — rare; DB unique is backstop after normalization.
4. **Duplicate error copy** — English (`unique`) vs Malay (`findByEmail`) depending on path.
5. **Production/staging deploy + `php artisan migrate`** — out of scope; separate approval.

---

## 8. Final verdict

**PASS WITH CONDITIONS**

| Condition | Owner action |
|-----------|----------------|
| C1 | Run collision SQL on **staging** (read-only) before API migrate |
| C2 | Include validation commits (migration `lazy()` fix + DataProvider attribute) in PR #63 before merge |
| C3 | After merge: deploy API, migrate staging, smoke login with lowercase email |
| C4 | Optional: wire Laravel PHPUnit into CI for auth paths |

Once C1–C2 are satisfied, PR #63 is **ready for owner merge review** from a validation standpoint.

---

## Artifacts

- `/opt/cursor/artifacts/phpunit-i1-list-tests.txt`
- `/opt/cursor/artifacts/phpunit-i1-email-normalization.log`
- `/opt/cursor/artifacts/phpunit-i1-email-normalization-pgsql.log`