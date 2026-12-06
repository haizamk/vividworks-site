# I1 A2 — Password reset: staging delivery E2E

**Tarikh:** 6 December 2026 (~14:00 MYT)  
**Skop:** Satu aliran staging **bukan production** — preview marketing + `api-staging` + Resend + inbox Gmail diluluskan owner.  
**Tidak** menyentuh Supabase decommission / production I1.

---

## Ringkasan

| Langkah | Keputusan |
|---------|-----------|
| Daftar penguji staging (plus-alias Gmail, domain sebenar) | **201** |
| `POST /api/forgot-password` (API staging) | **200** (mesej generik BM) |
| Resend `Reset your password` | **`delivered`** — ID `01a249f0-b679-7e35-acf7-1e129a3734c6` |
| Inbox Gmail (alias sama) | **Diterima** — `from: noreply@mail.staging.vividworks.my` |
| Pautan dalam e-mel | `https://preview.vividworks.my/reset-password?…` ( **`FRONTEND_URL` preview** ) |
| `POST /api/reset-password` | **200** — `Kata laluan berjaya dikemas kini.` |
| `POST /api/login` (kata laluan baharu) | **200** — token dikeluarkan; `email_verified: false` (belum verify e-mel pendaftaran) |

**A2 (delivered ke domain sebenar):** **PASS** untuk password reset pada staging.

---

## Konteks aliran

1. Pengguna baharu staging didaftarkan melalui API (bukan UI marketing).
2. Forgot-password dipanggil selepas pendaftaran (sama seperti aliran `/forgot-password` pada preview yang memanggil API yang sama).
3. E-mel reset tiba di inbox dalam beberapa saat; pautan mengarah ke **preview**, bukan `vividworks.my` production.

---

## Bukti (tanpa rahsia)

- **Resend:** status `delivered`; subjek `Reset your password`; pengirim `noreply@mail.staging.vividworks.my`.
- **Gmail:** dua mesej dalam inbox untuk alias ujian (verify + reset); reset ~2026-12-06 06:00:42Z.
- **Preview UI:** borang `/reset-password` memuatkan token + e-mel dari query; token habis selepas reset API (percubaan UI kedua → 422 — dijangka).

Jangan simpan token reset, pautan penuh, atau kata laluan ujian dalam git.

---

## Catatan / follow-up

| Item | Nota |
|------|------|
| E-mel verify pendaftaran | Juga **delivered** pada sesi sama; akaun masih `email_verified: false` sehingga verify dijalankan — di luar skop A2 reset |
| Salin BM vs EN | Mesej ralat token invalid dari API masih Inggeris pada halaman preview — kemungkinan UX kecil kemudian |
| Production A6 | Tidak dalam skop; kekal gate + backup |

---

## Rujukan

- [I1-PASSWORD-RESET-A5-2026-12-05.md](./I1-PASSWORD-RESET-A5-2026-12-05.md)
- [A4.57-STAGING-RESEND-SMOKE-SEND-2026-11-27.md](./A4.57-STAGING-RESEND-SMOKE-SEND-2026-11-27.md)
- Roadmap baris **A2** — kemas kini pada merge doc ini