# GOSME — smoke E2E Studio (prod, Trek C)

**Tarikh:** 14 Dis 2026  
**Skop:** Validasi pasca-deploy **gosme.my** + **api.vividworks.my** untuk aliran Studio termasuk **Grapes simpan draf**.

## Prasyarat deploy

| Komponen | Tindakan | Rujukan |
|----------|----------|---------|
| Laravel API (vm100) | Image commit dengan migrasi `grapes_editor_draft` + `php artisan migrate` | `GOSME-GRAPES-DRAFT-API-2026-12-14.md` |
| SPA `gosme.my` | Build `VITE_GRAPES_SPIKE_ENABLED=true`, `VITE_LARAVEL_API_URL=https://api.vividworks.my` | `gosme-saas-apex-deploy-remote.sh` |
| Worker apex | `www.gosme.my` → 301 `gosme.my` | Trek B (sedia ada) |

## A — Automatik (tanpa token)

```bash
GOSME_SAAS_HOST=https://gosme.my ./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh
```

Jangka: `grapes_chunk=1` dan (selepas merge ini) `grapes_api_save=1`.

```bash
curl -sI https://www.gosme.my/ | rg -i '^HTTP|^location:'
# HTTP/2 301 … location: https://gosme.my/
```

## B — Manual berautentikasi (akaun ujian / owner)

1. **Log masuk** di `https://gosme.my/` → **Papan pemuka**.
2. Projek dengan SiteSpec siap → **Buka editor** (`/studio/editor?project=…`).
3. Sahkan kanvas Grapes memuat (status “draf” atau pratonton).
4. Sunting teks ringkas → **Simpan draf** → mesej kejayaan + `preview_updated` jika render OK.
5. **Pratonton dalam Studio** (`/studio/preview?generation=…`) — perubahan Grapes kelihatan pada HTML.
6. (Pilihan) **Terbit ke URL** — slug ujian; lawati subdomain; **unpublish** selepas smoke.

## C — API terus (curl, ganti token + ID)

```bash
API=https://api.vividworks.my
GEN=<generation-uuid>
curl -fsS -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" \
  "$API/api/generations/$GEN/grapes-draft" | jq .
```

PUT ujian (hanya slug smoke / projek ujian):

```bash
curl -fsS -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"html":"<section><h1>Smoke Grapes</h1></section>","css":"h1{color:teal}","rerender":true}' \
  "$API/api/generations/$GEN/grapes-draft" | jq .
```

## Rekod lulus

| Semak | Lulus? | Catatan / URL |
|-------|--------|----------------|
| build-verify | **Ya** | 2026-12-14 ~15:28 UTC — `grapes_chunk=1` `grapes_api_save=1` (selepas kemas kini verify script) |
| www redirect | **Ya** | 301 → `https://gosme.my/` |
| API `grapes-draft` | **Ya** | 401 Unauthenticated (bukan 404); migrasi `grapes_editor_draft` DONE pada vm100 |
| SPA deploy | **Ya** | `gosme-saas-apex-deploy-remote.sh b9d4761` |
| Simpan draf UI | **Tunggu auth** | Smoke agent — tiada sesi; blok di `/login` |
| Pratonton reflects draft | **Tunggu auth** | — |

**Tandatangan:** Cloud agent — 2026-12-14 UTC (langkah berautentikasi: Khairul log masuk sekali dan ulang B4–B5)