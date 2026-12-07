# I1 A6 — Production execution (partial)

**Tarikh:** 7 December 2026 (~08:05–08:10 MYT)  
**Owner:** Khairul — G4 approved (*«boleh teruskan g4»*) after PR **#32** merged.

---

## Gates

| # | Gate | Status |
|---|------|--------|
| G1–G3 | (unchanged) | **Done** |
| G4 | Owner prod identity migrate | **Done** 7 Dec 2026 |
| G5 | Pre-migrate backup | **Done** — hub ` /var/backups/vividworks/pre-i1-a6-20261207T000525Z.sql.gz` (`pg_dump` Postgres 18) |
| G6 | Resend prod domain | **Domain verified** (`mail.vividworks.my`); vm100 **missing** `RESEND_API_KEY` — `MAIL_MAILER=log`, `MAIL_FROM` still default |
| G7 | `APP_URL` / `FRONTEND_URL` | **Partial** — `FRONTEND_URL=https://vividworks.my` added; mail transport pending G6 |
| G8 | Marketing + reset page | `/reset-password` **200**; confirm `VITE_LARAVEL_API_URL` in prod asset at next marketing release |

---

## Actions on vm100

| Step | Result |
|------|--------|
| Laravel overlay from `main` @ `8570115` (8 migration files, I1 controllers) | **Done** |
| `composer install --no-dev` | **Done** |
| `php artisan migrate --force` | **Done** — I1 tables `users`, `password_reset_tokens`, `personal_access_tokens` |
| `php artisan optimize:clear` | **Done** |
| Post-migrate | **8** migrations; `users` table **present** |
| `GET https://api.vividworks.my/api/health` | **200** |
| `POST` API via nginx/php-fpm | **503** (nginx) — `php artisan serve` returns **422** validation on `/api/register` (app OK) |

---

## Owner follow-up (unblock POST + mail)

1. **vm100:** `sudo systemctl reload php8.4-fpm` (workers from Nov 25; agent cannot reload without sudo).
2. **vm100 `.env`:** set `MAIL_MAILER=resend`, `RESEND_API_KEY` (production key), `MAIL_FROM_ADDRESS=noreply@mail.vividworks.my`, `MAIL_FROM_NAME` — **no values in git**.
3. Retest: `POST https://api.vividworks.my/api/register` → expect **422** on bad payload, **201** on valid test inbox user.
4. Owner inbox E2E (register → verify → login → forgot/reset) — record in [gate checklist](./I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md).

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | G4 + migrate; POST/nginx blocker; Resend env pending |