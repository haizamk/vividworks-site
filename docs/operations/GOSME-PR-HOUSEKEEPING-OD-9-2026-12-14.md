# GOSME — PR housekeeping (OD-9, Trek B3)

**Tarikh:** 14 Dis 2026  
**Status:** Rekod cadangan; tidak menutup PR secara automatik tanpa semakan diff.

## Konteks

Roadmap **OD-9** — PR terbuka lama (#49, #48, #58, …) berpotensi mengelirukan selepas **Mode A**, **gosme.my** prod, dan merge #92–#95.

## Cadangan tindakan (owner)

| Kumpulan | Tindakan |
|----------|----------|
| PR pra–GOSME-launch (staging Supabase, pre–Central PG) | **Tutup** dengan nota “superseded by main @ Gate 2 / gosme.my prod” |
| PR dokumentasi / evidence sahaja | **Merge** jika masih relevan, atau cherry-pick fail ke `main` |
| PR dengan konflik besar pada `laravel/` atau Worker | **Tutup**; buka semula `cursor/<topik>-2ef1` daripada `main` |

## Semak semasa

Jalankan di Origin:

```bash
origin pr list --state open --limit 30
```

Semak setiap PR: label `gosme`, `staging-only`, `supabase` — tutup yang bercanggah dengan `AGENTS.md` (Central PG, tiada Supabase ops).

## Nota

Housekeeping ini **tidak** mengubah production DB atau deploy. Hanya kebersihan forge dan kurang hingar CI.