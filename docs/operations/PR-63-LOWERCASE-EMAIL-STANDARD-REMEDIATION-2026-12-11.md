# PR #63 — Lowercase email standard remediation

**Date:** 2026-12-11  
**PR:** https://cursor.com/codebase/khairul-haizam/vividworks-site/pull/63  
**Branch:** `cursor/email-lowercase-normalize-cb10`  
**Previous HEAD (pre-remediation):** `5dc21008f24ba236f78e18c15ef61d1a2bf3407a`  
**New HEAD:** `3542dde` (full: `3542dde` — run `git rev-parse HEAD` on branch for current tip after any follow-up commits)  

**Final verdict:** **PASS WITH CONDITIONS** — code remediation complete; owner must run Laravel PHPUnit locally/CI and staging migration preflight before merge/deploy.

---

## 1. Implementation summary

Global identity email standard: **trim + lowercase** on all user-facing auth paths, with UI live normalization and backend enforcement independent of the client.

Remediation adds:

- Reusable `IdentityEmailField` + `normalizeIdentityEmailInput` for Register, Login, Forgot Password, Reset Password.
- Malay warning note under every identity email input.
- Case-insensitive registration guard via `User::findByEmail()` before create.
- Documented read-only SQL preflight on migration file.
- PHPUnit feature tests (`I1EmailNormalizationTest`) and Node tests (`shared/identityEmailInput.test.mjs`).

PR #63 original middleware/mutator/findByEmail/login/forgot/reset behavior retained and verified in code review.

---

## 2. Frontend auto-lowercase behavior

| Mechanism | Detail |
|-----------|--------|
| Helper | `src/lib/identityEmailInput.ts` — `normalizeIdentityEmailInput()` |
| Component | `src/components/auth/IdentityEmailField.tsx` |
| On change | Normalizes controlled `value` immediately while typing |
| On paste | Merges selection + clipboard text, then normalizes |
| On blur | Re-normalizes (trims trailing/leading space) |
| API client | `identityApi.ts` still normalizes JSON payloads (defense in depth) |

Password fields unchanged.

---

## 3. Warning note locations

Constant: `IDENTITY_EMAIL_LOWERCASE_NOTE` in `src/lib/identityEmailInput.ts`  
Displayed by `IdentityEmailField` (text-xs/sm `text-muted`, below input).

Used on:

- `src/pages/LoginPage.tsx`
- `src/pages/RegisterPage.tsx`
- `src/pages/ForgotPasswordPage.tsx`
- `src/pages/ResetPasswordPage.tsx` (readonly email from reset link, still normalized for display)

---

## 4. Backend normalization behavior

| Layer | Behavior |
|-------|----------|
| `NormalizeIdentityEmail` middleware | Lowercases request `email` before controllers on register/login/forgot/reset |
| `User::normalizeEmail()` / mutator | Lowercases on Eloquent set |
| `User::findByEmail()` | `LOWER(email) = ?` lookup |
| Login | `findByEmail` + `Hash::check` |
| Forgot / reset | `findByEmail` → password broker with stored `users.email` |
| Register | Validate → **`findByEmail` duplicate check** → `User::create` |

Email verification, logout, Sanctum flows unchanged (no request email on verify route).

---

## 5. Case-insensitive registration uniqueness

`RegisterController` after validation:

```php
if (User::findByEmail($validated['email']) !== null) {
    throw ValidationException::withMessages([
        'email' => ['E-mel ini sudah didaftarkan.'],
    ]);
}
```

Keeps `unique:users,email` as a second guard (exact match / post-migration rows).  
**No** `citext` or functional unique index added (requires separate approval).

**Concurrency:** Two simultaneous registers for the same logical email can still race; database unique constraint catches exact duplicates after normalization. Pre-migration case-only duplicates should be resolved by migration preflight.

---

## 6. Migration collision-check SQL (read-only; do not execute migration from this doc)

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

Same queries documented in migration `2026_12_11_043900_normalize_user_emails_to_lowercase.php` header.

If either query returns rows, **stop** — resolve duplicates manually before running `php artisan migrate`. Do not auto-merge accounts.

`down()` is intentionally non-reversible (original casing not restored).

---

## 7. Test results

### Executed (Cloud Agent VM)

| Command | Result |
|---------|--------|
| `npm test` | **15/15 pass** (includes `shared/identityEmailInput.test.mjs`) |
| `npm run lint` | **Pass** |
| `npm run typecheck` | **Pass** |

### Not executed

| Suite | Reason |
|-------|--------|
| `./vendor/bin/phpunit` (Laravel) | **PHP and Composer not available** on agent VM |

PHPUnit files added/updated for manual or CI run:

- `laravel/tests/Feature/Auth/I1EmailNormalizationTest.php` (new)
- `laravel/tests/Feature/Auth/I1PasswordResetTest.php` (existing cases from PR #63 base)

Node tests cover: normalize helper, static guarantee that all four pages use `IdentityEmailField` and the note constant.

---

## 8. Remaining limitations

1. **Migration not run** in this task (by instruction).
2. **PHPUnit not verified** in this environment — run in Laravel CI or locally before merge.
3. **Origin CI** may not report Laravel jobs for this path; confirm `renderer-verify` / manual PHPUnit.
4. **No `citext`** — reliance on normalization + migration + `findByEmail`; rare race or pre-migration duplicate pairs need manual ops.
5. **Staging** still needs API deploy + migration + optional `app-staging` redeploy after owner approval.

---

## 9. Changed files (remediation commit scope)

- `docs/operations/PR-63-LOWERCASE-EMAIL-STANDARD-REMEDIATION-2026-12-11.md` (this file)
- `laravel/app/Http/Controllers/Api/Auth/RegisterController.php`
- `laravel/database/migrations/2026_12_11_043900_normalize_user_emails_to_lowercase.php`
- `laravel/tests/Feature/Auth/I1EmailNormalizationTest.php`
- `package.json`
- `shared/identityEmailInput.test.mjs`
- `src/components/auth/IdentityEmailField.tsx`
- `src/lib/identityEmailInput.ts`
- `src/lib/identityApi.ts`
- `src/pages/LoginPage.tsx`
- `src/pages/RegisterPage.tsx`
- `src/pages/ForgotPasswordPage.tsx`
- `src/pages/ResetPasswordPage.tsx`

Plus PR #63 base files (middleware, User model, auth controllers, routes, earlier tests).

---

## Owner next steps (separate approval)

1. Run collision SQL on staging/production hub Postgres.
2. Merge PR #63 (not done by agent).
3. Deploy API; run `php artisan migrate`.
4. Redeploy `app-staging` marketing SPA.
5. Smoke: login with `vividworks11@gmail.com` after migration.