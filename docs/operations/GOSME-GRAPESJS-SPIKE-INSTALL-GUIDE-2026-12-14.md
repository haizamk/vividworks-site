# GOSME — GrapesJS: di mana dipasang & skim spike

**Tarikh:** 14 Dis 2026  
**Governance:** [`GOSME-OWNER-DECISIONS-2026-12-12.md`](../governance/GOSME-OWNER-DECISIONS-2026-12-12.md) — **OD-8 = N** (first publish tidak wajib editor); **GRAPES-SPIKE-ONLY** (bukan laluan `*.gosme.my` Worker).

## Di mana dipasang

| Lokasi | Pasang? | Nota |
|--------|---------|------|
| **Repo marketing + SaaS SPA** (`vividworks-site`, akar projek npm) | **Ya** | `grapesjs` sebagai dependency; komponen React di `src/components/editor/` |
| **Laluan UI** | **`/studio/editor`** | `src/stitch/studio/EditorPage.tsx` — hanya host SaaS `gosme.my`, behind auth |
| **Laravel API** (`laravel/`) | **Ya (draf)** | `grapes_editor_draft` jsonb + `GET/PUT …/grapes-draft` — bukan package Grapes di pelayan |
| **Cloudflare Worker / edge `*.gosme.my`** | **Tidak** | Penghantaran tapak tetap HTML SiteSpec / terbitan; editor tidak dipasang di edge |
| **vm100 / Docker API** | **Tidak** (spike) | Spike UI sahaja |

Ringkasnya: **pasang dalam SPA Vite**, bukan dalam pipeline terbit tenant.

## Bendera build

| Pembolehubah | Nilai | Kesan |
|--------------|-------|--------|
| `VITE_GRAPES_SPIKE_ENABLED` | `true` | Muat kanvas GrapesJS (lazy) dalam Editor; ganti kanvas demo blok |
| (tiada / `false`) | default | Editor kekal kanvas demo tempatan (status API tetap atas) |

Contoh build prod GOSME (spike diaktifkan — **bukan** promosi ke full prod editor):

```bash
VITE_LARAVEL_API_URL=https://api.vividworks.my \
VITE_PROD_W1_ENABLED=true \
VITE_GRAPES_SPIKE_ENABLED=true \
npm run build
```

Deploy: skrip sedia ada `docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh` — tambah export pembolehubah di atas apabila owner mahu uji spike di `gosme.my`.

## Sempadan spike vs produksi

**Spike dibenarkan kini**

- Grapes dalam browser; `storageManager: false`; tiada storan tempatan automatik — **Simpan draf** menulis ke API (`GOSME-GRAPES-DRAFT-API-2026-12-14.md`).
- Muat draf API atau HTML pratonton generasi; **belum** round-trip SiteSpec JSON → edit → publish.

**Belum / perlu keputusan owner**

- Simpan suntingan sebagai semakan SiteSpec (bukan overlay HTML sahaja).
- Gantikan kanvas demo sepenuhnya untuk pelanggan tanpa waiver.
- Menjadikan **OD-8 = Y** (wajib edit sebelum publish).

**GRAPES-LAST-BEFORE-FULL-PROD:** Owner (12 Dis) — setup editor sebagai langkah **akhir** sebelum marketing “fully working”; spike UI pada `gosme.my/studio/editor` mematuhi **host SaaS**, bukan subdomain terbit.

## Fail utama

| Fail | Peranan |
|------|---------|
| `package.json` | dependency `grapesjs` |
| `src/components/editor/GrapesSpikeCanvas.tsx` | init/destroy editor |
| `src/stitch/studio/EditorPage.tsx` | switch demo vs spike |
| `src/env.d.ts` | `VITE_GRAPES_SPIKE_ENABLED` |

## Promosi seterusnya (cadangan)

1. Spike ON di prod build → uji manual satu sesi edit + refresh.
2. Waypoint: baca HTML pratonton generasi (`fetchSelfContainedPreviewHtml`) ke Grapes sebagai input.
3. ~~Waypoint: POST draft ke API~~ — **siap** (draf HTML/CSS + overlay render).
4. Seterusnya: semakan SiteSpec daripada Grapes (keputusan produk).

Rujukan produk: `docs/roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md` §6; `EditorPage.tsx` copy status SiteSpec.