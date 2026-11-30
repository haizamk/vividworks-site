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

## 2. Staging API (read-only)

| Panggilan | Keputusan |
|-----------|-----------|
| `GET https://api-staging.vividworks.my/api/health` | **200** — `storage: postgres`, `ok: true` |
| `POST /api/register` (payload tidak sah) | **422** — route **wujud** |

Migrasi I1 pada staging: direkod lebih awal dalam [A4.63-STAGING-I1-MIGRATE-2026-11-27.md](./A4.63-STAGING-I1-MIGRATE-2026-11-27.md).

---

## 3. Gaps (tiada tindakan agent ini)

| Item | Catatan |
|------|---------|
| E-mel verify (Resend) end-to-end pada staging | Perlu Coolify secret + smoke berasingan (A4.57 pattern) |
| `migrate:status` / RLS role | Ops staging host |
| Production I1 | **Dilarang** tanpa backup + gate |

---

## Rujukan

- [I1-READINESS-CHECKLIST-2026-11-27.md](./I1-READINESS-CHECKLIST-2026-11-27.md)
- [I1-SCAFFOLD-ENTRY-2026-11-27.md](./I1-SCAFFOLD-ENTRY-2026-11-27.md)
- Marketing ops: [MKT-05-OPS-RUN-2026-11-30.md](../marketing/MKT-05-OPS-RUN-2026-11-30.md)