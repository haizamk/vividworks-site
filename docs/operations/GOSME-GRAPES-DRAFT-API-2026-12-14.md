# GOSME — Grapes draf editor (API overlay)

**Tarikh:** 14 Dis 2026  
**Governance:** **OD-8** masih **N** (tiada wajib edit); ini **bukan** round-trip SiteSpec JSON. Suntingan Grapes disimpan sebagai **HTML/CSS** dan dipaparkan pada output render selepas overlay.

## API

| Kaedah | Laluan | Auth |
|--------|--------|------|
| `GET` | `/api/generations/{id}/grapes-draft` | Sanctum + verified |
| `PUT` | `/api/generations/{id}/grapes-draft` | Sanctum + verified |

**PUT body**

| Medan | Wajib | Nota |
|-------|-------|------|
| `html` | ya | ≤ 500k aksara |
| `css` | tidak | ≤ 200k |
| `rerender` | tidak | default `true` — render semula SiteSpec kemudian overlay draf pada `pages/index.html` |

**Respons PUT:** `saved_at`, `has_grapes_draft`, `preview_updated` (boolean sama ada render+overlay berjaya).

`GET /api/generations/{id}` termasuk `has_grapes_draft` pada ringkasan.

## Pangkalan data

Migrasi: `2026_12_14_160000_add_grapes_editor_draft_to_generations_table.php` — lajur `generations.grapes_editor_draft` (jsonb, nullable).

**Prod (vm100 / Central PG):** jalankan migrasi dalam tetingkap deploy API yang dibenarkan — **jangan** migrate prod tanpa kebenaran maintenance eksplisit (rujuk `AGENTS.md` / I1 gate).

```bash
# Contoh dalam container API vm100 selepas image baru
php artisan migrate --force --no-interaction
```

## SPA

| Fail | Peranan |
|------|---------|
| `src/lib/projectApi.ts` | `getGenerationGrapesDraft`, `putGenerationGrapesDraft` |
| `src/hooks/useGrapesEditorSource.ts` | Muat draf API dahulu; jika tiada, render + HTML pratonton |
| `src/stitch/studio/EditorPage.tsx` | Butang **Simpan draf** |
| `src/components/editor/GrapesSpikeCanvas.tsx` | `onEditorReady` → `getHtml` / `getCss` |

Build: `VITE_GRAPES_SPIKE_ENABLED=true` (default dalam `gosme-saas-apex-deploy-remote.sh`).

## Sempadan

- **Terbit** masih melalui aliran penerbitan sedia ada (generasi yang telah di-render; overlay mempengaruhi fail render).
- **SiteSpec** asal tidak ditulis semula daripada Grapes (waypoint berasingan).

## Ujian

```bash
cd laravel && ./vendor/bin/phpunit --filter GenerationGrapesDraftTest
npm test && npm run typecheck
```

Smoke prod SPA: `docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh` — semak `grapes_api_save=1` selepas deploy.