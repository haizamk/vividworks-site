# I1 A5 — Password reset (kod)

**Tarikh:** 5 December 2026 (Asia/Kuala_Lumpur)  
**Skop:** Lupa kata laluan + set semula melalui Laravel API; halaman pemasaran vividworks.my. **Tidak** mengubah 4M / Supabase rollback.

## API (Laravel, sudah ada)

| Method | Path | Nota |
|--------|------|------|
| `POST` | `/api/forgot-password` | Respons generik; throttle 6/min |
| `POST` | `/api/reset-password` | Token + e-mel + kata laluan baharu |

Pautan e-mel: `{FRONTEND_URL}/reset-password?token=…&email=…` (`AppServiceProvider`, `config('app.frontend_url')`).

**Ujian:** `laravel/tests/Feature/Auth/I1PasswordResetTest.php` (9 tests).

## Pemasaran (A5 siap)

| Laluan | Halaman |
|--------|---------|
| `/forgot-password` | `ForgotPasswordPage` — minta pautan |
| `/reset-password` | `ResetPasswordPage` — token dari query |

Build: set `VITE_LARAVEL_API_URL` (cth. `https://api-staging.vividworks.my` untuk staging).

Pautan UX:

- `/akan-datang?tindakan=log-masuk` → “Minta pautan set semula”
- `/reset-password` (pautan rosak) → `/forgot-password`

## Belum dalam A5 (ops / QA)

- E2E e-mel **delivered** — lihat `I1-A2-PASSWORD-RESET-DELIVERY-2026-12-06.md` ✅
- Preview: `~/vividpreview/preview-build.env` (`deploy/preview/preview-build.env.example`) — `VITE_LARAVEL_API_URL=https://api-staging.vividworks.my`
- Prod: `~/vividworks-prod/production-build.env` — `VITE_LARAVEL_API_URL=https://api.vividworks.my`
- Staging Coolify: `FRONTEND_URL=https://preview.vividworks.my` (CORS + pautan e-mel reset ke preview)
- Prod: `FRONTEND_URL=https://vividworks.my` apabila deploy production
- Production I1 (A6)

## Pengesahan tempatan

```bash
npm run typecheck && npm run lint && npm test
cd laravel && composer install && ./vendor/bin/phpunit --filter I1PasswordReset
```