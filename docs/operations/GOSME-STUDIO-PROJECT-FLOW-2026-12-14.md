# GOSME Studio — aliran projek sebenar (Trek A, 2026-12-14)

## Ringkasan

Pelanggan log masuk di `gosme.my` boleh ikut laluan berikut tanpa “projek API aktif” yang mengelirukan:

| Langkah | Laluan |
|---------|--------|
| Cipta projek | `/wizard?new=1` → selepas jana, ke `/studio/editor?project=<id>` |
| Senarai projek | `/studio/laman` — **Buka editor**, **Pratonton dalam Studio** (jika SiteSpec) |
| Editor | `?project=` diselaraskan dengan `sessionStorage` `vividworks.project.activeId` |
| Pratonton | `/studio/preview?generation=<id>` |
| Grapes spike | `VITE_GRAPES_SPIKE_ENABLED=true` — muat HTML pratonton ke kanvas (tiada simpan API) |

## Kod utama

- `src/lib/studioProjectRoutes.ts` — laluan editor/pratonton
- `src/hooks/useEnsureEditorProjectQuery.ts` — isi `?project=` dari projek aktif
- `src/hooks/useGenerationPreviewDocument.ts` — HTML untuk Grapes
- `src/stitch/studio/SitesPage.tsx` — kad projek + pautan
- `src/stitch/studio/Shell.tsx` — badge “Demo” pada Editor/AI hanya bila bukan Studio API prod

## `www.gosme.my`

Worker penghantaran tenant (`*.gosme.my`) mengalihkan **`www.gosme.my` → `https://gosme.my`** (301) supaya SaaS SPA bukan JSON “Laman belum diterbitkan”.