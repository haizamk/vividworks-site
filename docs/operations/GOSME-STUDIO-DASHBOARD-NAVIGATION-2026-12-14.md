# GOSME — cara masuk Papan Pemuka (Studio)

**Tarikh:** 14 Dis 2026  
**Audiens:** Pemilik / pilot (cth. `ayamkhairul.gosme.my`)

## Ringkasan

**Papan pemuka** bukan di `vividworks.my`. Ia adalah bahagian **SaaS app** di **`https://gosme.my`**, laluan **`/studio`**.

| Perkara | URL |
|--------|-----|
| Laman pemasaran | `https://vividworks.my` — CTA ke daftar/log masuk GOSME |
| Aplikasi pelanggan (GOSME) | `https://gosme.my` |
| **Papan pemuka** | **`https://gosme.my/studio`** |
| Laman web saya (senarai projek) | `https://gosme.my/studio/laman` |
| Wizard bina baru | `https://gosme.my/wizard` |
| Editor visual (demo / spike) | `https://gosme.my/studio/editor` |
| Pratonton generasi dalam Studio | `https://gosme.my/studio/preview?generation=<generation_id>` |

Selepas log masuk, lalai sistem ialah ke **`/studio`** (`resolveLoginDestination` dalam `src/lib/authReturnTo.ts`), tetapi jika anda buka **`https://gosme.my/`** (halaman pemasaran tempatan GOSME), header lama hanya tunjuk **Log masuk** dan **Bina website** — bukan pautan Studio. UI kini menambah pautan **Papan pemuka** bila sesi masih sah (lihat PR berkaitan).

## Langkah pengguna (disyorkan)

1. Buka **`https://gosme.my/login`** (atau dari vividworks.my → Log masuk).
2. Selepas berjaya, anda diarah ke **`/studio`** — itu ialah dashboard.
3. Bookmark **`https://gosme.my/studio`** untuk akses pantas.
4. Dari sidebar Studio: **Laman Web Saya** → pilih projek → **Pratonton** / **Terbit** mengikut status API.

## Ujian item 2 — sesi kekal (OD-2)

**Matlamat:** Tab baharu masih dikenali sebagai log masuk tanpa log masuk semula.

1. Di **`https://gosme.my`**, log masuk sekali.
2. Buka tab baharu, taip **`https://gosme.my/studio`** — halaman papan pemuka patut muncul (bukan halaman log masuk).
3. Muat semula tab — masih log masuk.
4. Tutup semua tab GOSME, buka semula **`https://gosme.my/studio`** — pada `gosme.my`, token disimpan dalam **`localStorage`** (`src/lib/authSession.ts`).

**Bukan ujian ini:** `vividworks.my` selepas log masuk — marketing tidak mempunyai shell Studio; gunakan **`gosme.my/studio`**.

## Jurang produk (rujukan)

- `vividworks.my` → jambatan CTA ke `gosme.my` (ENT/marketing).
- `gosme.my/` → hero pemasaran GOSME; Studio di bawah prefiks **`/studio/*`** dengan `RequireAuth`.

Rujukan kod: `src/routes/AppRoutes.tsx`, `src/stitch/studio/Shell.tsx`, `src/components/auth/RequireAuth.tsx`.