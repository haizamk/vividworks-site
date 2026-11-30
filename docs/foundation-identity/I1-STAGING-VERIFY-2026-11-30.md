# I1 — Staging + repo verify (Foundation B)

**Tarikh:** 30 November 2026 (UTC)  
**Trek:** Foundation I1 (selepas MKT-05 ops A)

---

## 1. Repo — PHPUnit (sqlite, tempatan)

| Ujian | Keputusan |
|-------|-----------|
| `php artisan test --filter=I1Identity` | **PASS** — 4 tests, 9 assertions |

Skop: register, login token, signed verify, F1 route masih tidak auth-gated.

---

## 2. Staging API

| Panggilan | Keputusan |
|-----------|-----------|
| `GET https://api-staging.vividworks.my/api/health` | **200** — `storage: postgres`, `ok: true` |
| `POST /api/register` (payload tidak sah) | **422** |
| `POST /api/register` (valid, `i1-agent-20261130T111632Z@test.vividworks.invalid`) | **201** — `user_id=01a22c2b-…` |
| Supabase `users` row | `email_verified_at` **null** |
| `POST /api/login` | **200** — token + `email_verified: false` |
| `POST /api/email/verification-notification` | **200** — “Pautan pengesahan dihantar semula.” |
| `GET /api/email/verify/...` (signed URL dari Resend) | **200** — `E-mel disahkan.` |
| Login selepas verify | `email_verified: true` |
| Resend (provider) | Verify **sent** (ID `01a22c2b-fafb-…`) |

**Nota keselamatan:** Supabase staging — jadual I1 (`users`, tokens) **RLS disabled** (advisor); kekalkan keputusan I1 — jangan auto-enable tanpa polisi.

Migrasi I1 pada staging: [A4.63-STAGING-I1-MIGRATE-2026-11-27.md](./A4.63-STAGING-I1-MIGRATE-2026-11-27.md). Resend transport: [A4.57-STAGING-RESEND-SMOKE-SEND-2026-11-27.md](./A4.57-STAGING-RESEND-SMOKE-SEND-2026-11-27.md).

---

## 3. Gaps seterusnya

| Item | Catatan |
|------|---------|
| Password reset (HTTP) | Schema ada; controller belum |
| RLS pada jadual I1 | Keputusan owner — jangan enable tanpa polisi |
| Production I1 | Backup + gate |
| **I2** | Perlukan **D-PROJECT-COL** & **D-TENANT-RES** |

---

## Rujukan

- [I1-READINESS-CHECKLIST-2026-11-27.md](./I1-READINESS-CHECKLIST-2026-11-27.md)
- [I1-SCAFFOLD-ENTRY-2026-11-27.md](./I1-SCAFFOLD-ENTRY-2026-11-27.md)
- Marketing ops: [MKT-05-OPS-RUN-2026-11-30.md](../marketing/MKT-05-OPS-RUN-2026-11-30.md)