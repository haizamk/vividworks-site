# GOSME / VividWorks — spesifikasi teknikal lengkap (handoff ChatGPT)

**Tarikh snapshot:** 14 Disember 2026 (UTC)  
**Repo commit (Origin `main`):** `129d14d` — sahkan dengan `git rev-parse HEAD` sebelum bertindak  
**Repo:** Origin `khairul-haizam/vividworks-site` · mirror GitHub `haizamk/vividworks-site`  
**Audiens:** ChatGPT / penasihat luar — **jangan** minta atau tulis nilai secret; hanya **nama** pembolehubah.  
**Ringkasan eksekutif (BM, 1–2 muka):** [`GOSME-RINGKASAN-EKSEKUTIF-BM-2026-12-14.md`](./GOSME-RINGKASAN-EKSEKUTIF-BM-2026-12-14.md)

**Pengesahan HTTP langsung (14 Dis 2026, skrip repo):** `gosme-redundancy-http-check.sh` → **6/6 OK** (prod/staging API health, `gosme.my`, www→301, `demo-spae2e-demo`, `ayamkhairul`).

---

## 0. Cara guna dokumen ini

| Matlamat | Seksyen |
|----------|---------|
| Apa yang **sudah live** | §19 |
| Apa yang **gagal / separa / tertunda** | §20 |
| Host, domain, data | §4–§8 |
| Aliran produk pelanggan | §13–§14 |
| Deploy tanpa rosak prod | §15, §21 |
| Blok salin ke ChatGPT | §22 |

**Sumber kebenaran semasa:** `GOSME-LAUNCH-STATE-2026-12-14.md` (post–Mode A, Gate 2/3, pilot owner).

---

## 1. Ringkasan eksekutif

| Bidang | Keadaan (14 Dis 2026) |
|--------|----------------------|
| **Publish pelanggan** `{slug}.gosme.my` | **LIVE** — Laravel → R2/KV → Worker |
| **SaaS app** | **`https://gosme.my`** — wizard, Studio, Grapes draf |
| **API identiti + GOSME** | **`https://api.vividworks.my`** — Docker vm100, Central PG |
| **Staging API + edge demo** | **`api-staging`**, **`demo-{slug}.gosme.my`** |
| **Marketing korporat** | **`https://vividworks.my`** — CTA ke gosme |
| **W1 AI sync prod** | **ON** (OD-11 Mode A, Gate 2/3) |
| **W2 async** | **OFF** (`sdbCW1olkS0QeMFf` inactive) |
| **Grapes editor** | **ON** di gosme SPA — draf HTML ke API; **bukan** SiteSpec round-trip (OD-8 **N**) |
| **Billing / Grow-Pro** | **BELUM** (Trek D4 — bincang produk/ChatGPT) |

---

## 2. Repositori & CI

| Item | Nilai |
|------|--------|
| Monorepo | npm SPA (akar) + `laravel/` + `packages/sitespec-renderer` + `workers/gosme-site-delivery` |
| CI | `marketing-verify.yml` (lint/typecheck/test push), `gosme-worker-verify.yml`, `laravel-docker-ghcr.yml`, `renderer-verify.yml` |
| Preview deploy | `preview-deploy.yml` → SSH `51.79.159.241` (`preview.vividworks.my`) |
| Marketing prod | `production-deploy.yml` — **manual** tag + workflow_dispatch |
| GOSME SPA prod | **Bukan** GitHub Actions lalai — skrip `gosme-saas-apex-deploy-remote.sh` |
| API prod | `deploy-prod-api-docker-image.sh` (build preview → transfer → vm100) |

---

## 3. Seni bina (control vs delivery)

```mermaid
flowchart TB
  subgraph users [Pelanggan / pelawat]
    U1[gosme.my SPA]
    U2[vividworks.my marketing]
    U3[slug.gosme.my]
  end
  subgraph control [Control plane]
    APIP[api.vividworks.my Laravel Docker]
    APIS[api-staging.vividworks.my]
    N8N[n8n.vividai.my W1/W2]
    APIP --> PG[(Central PostgreSQL hub)]
    APIS --> PG
    APIP --> R2P[R2 releases production]
    APIP --> KVP[KV slug index prod]
    APIS --> R2S[R2 staging]
    APIS --> KVS[KV staging]
    APIP --> N8N
  end
  subgraph delivery [Delivery plane Cloudflare]
    W[Worker gosme-site-delivery production]
    W --> R2P
    W --> KVP
    W --> R2S
    W --> KVS
  end
  U1 --> APIP
  U2 --> U1
  U3 --> W
```

**Publish:** render SiteSpec → `site_releases` → mirror R2 → KV `pub:gosme.my:{slug}` → Worker layan statik.  
**Grapes draf:** `generations.grapes_editor_draft` jsonb; overlay pada `pages/index.html` selepas render — SiteSpec JSON asal tidak ditulis semula.

---

## 4. Inventori host / VPS (fungsi)

### 4.1 Coolify / preview VPS — `51.79.159.241` (OVH)

| Fungsi | Bukti / nota |
|--------|----------------|
| **SSH** | User = secret `VIVIDPREVIEW_SSH_USER` (**bukan** `coolify@`) — `COOLIFY-VPS-SSH-ACCESS-2026-12-05.md` |
| **Staging Laravel API** | Coolify container; `api-staging.vividworks.my` |
| **Build Docker API prod** | Image `vividworks-laravel-production:<commit>` dibina di sini, dihantar ke vm100 |
| **GOSME SaaS SPA (`gosme.my`)** | Container `gosme-saas-prod:*` + Traefik `Host(gosme.my)` |
| **Marketing preview** | `preview.vividworks.my` (CI preview-deploy) |
| **Marketing prod candidate** | sslip.io / Traefik mengikut workflow |
| **Uptime Kuma** | `127.0.0.1:3001` — **pasang**, monitor UI **optional** (OD-13) |
| **Docker** | `sudo docker` sebagai SSH user |

### 4.2 Production API VM — **vm100** (`vividworks-vm100`)

| Fungsi | Bukti / nota |
|--------|----------------|
| **SSH** | `CURSOR_VM100_SSH_USER`, `CURSOR_VM100_SSH_HOST`, `CURSOR_VM100_SSH_KEY` |
| **Laravel prod** | Container `vividworks-laravel-production` → `127.0.0.1:18080` |
| **Nginx** | TLS awam; `location ^~ /api/` proxy ke 18080 |
| **Compose** | `~/vividworks-api-docker/` — `.env` dari `/var/www/vividworks-api/.env` |
| **Sitespec renderer** | Dalam image `/opt/sitespec-renderer` |
| **Cron ops** | `prod-api-health-watch-with-alert.sh` (5 min); **B3** publish smoke 03:00 UTC |
| **Legacy** | `/var/www/vividworks-api` tarball — **rollback reference**, bukan laluan `/api/` aktif |
| **WireGuard spoke** | Ke Central PG hub (`10.77.0.1`) — lihat Phase 4 log |

### 4.3 Central PostgreSQL hub

| Item | Nilai |
|------|--------|
| Akses DB | Via WG `10.77.0.1` dari spoke (vm100, dll.) |
| Prod DB | `vividworks_production_db` |
| Staging DB | `vividworks_staging_db` |
| Backup | Restic OVH — `vividworks-ovh-restic-backup.timer` pada hub |
| **Bukan** laluan operasi | Supabase cloud (disengaged 7 Dis 2026; rollback script on-host only) |

SSH hub (automation): secrets `CURSOR_CENTRAL_PG_SSH_*` — **jangan** migrate prod dari agent tanpa gate owner.

### 4.4 n8n (bukan VPS repo; SaaS operator)

| Host | `https://n8n.vividai.my` |
|------|---------------------------|
| W1 sync | Workflow `fg1kGKB6ciYADxu9` — **active** |
| W2 async | `sdbCW1olkS0QeMFf` — **active: false** |
| API health monitor | `hVb9F1OnXtmcyU57` (5 min) |
| Edge delivery watch | `4leorw9srUYJi5fN` (harian) |
| Ops webhook | `POST …/webhook/gosme-ops-alert`, `…/gosme-alert-notify` → Gmail **LIVE** |

---

## 5. Domain & URL kanonik

| Peranan | URL | Hosting |
|---------|-----|---------|
| GOSME SaaS (app) | `https://gosme.my` | Preview VPS Docker + CF proxy |
| GOSME www | `https://www.gosme.my` | **301** → apex (Worker, Dis 14) |
| Laman terbit pelanggan | `https://{slug}.gosme.my/` | Worker + R2/KV |
| Staging browse | `https://demo-{slug}.gosme.my/` | Worker — slug `demo-*` → binding staging |
| **Tiada** | `*.staging.gosme.my` | **Ditolak** (OD keputusan) |
| API production | `https://api.vividworks.my` | vm100 nginx → Docker |
| API staging | `https://api-staging.vividworks.my` | Coolify VPS |
| Marketing | `https://vividworks.my` | Preview VPS (prod deploy gated) |
| Preview marketing | `https://preview.vividworks.my` | Preview VPS |
| Registrar | `gosme.my` @ Spaceship; DNS @ Cloudflare |

---

## 6. Cloudflare — Worker penghantaran

| Item | Nilai |
|------|--------|
| Script | `workers/gosme-site-delivery` |
| Nama | `gosme-site-delivery` |
| Route prod | `*.gosme.my/*` (zone `gosme.my`) |
| Env `production` | R2 `vividworks-site-releases-production` + staging bucket; KV prod `7b71affc…`, staging `00c24917…` |
| Perilaku | Slug `demo-*` → staging bindings; `www` → 301 apex; lain → KV lookup → R2 |
| Deploy | `wrangler deploy --env production` (dari repo worker) |

---

## 7. Data & storan aplikasi

| Store | Guna |
|-------|------|
| **Central PG** | Users, tenants, projects, generations, SiteSpec, site_releases, publications, `grapes_editor_draft`, entitlement |
| **R2** | Artefak release statik (HTML/CSS/assets) |
| **KV** | Indeks slug → release aktif |
| **Disk lokal Laravel** | `storage/app/private/renders/{project}/{generation}/` — pratonton autentikasi |
| **Marketing inquiries** | File lokal default (tiada PG) melainkan `DATABASE_URL` diset |

---

## 8. n8n — aliran reka bentuk

| Laluan | Prod hari ini |
|--------|----------------|
| **W1 sync** | Laravel prod memanggil forward W1 (Gate 2 **ON**); stub/real mengikut env vm100 |
| **W2 async** | Webhook wujud; workflow **mati**; callback workflow arah staging sahaja |

Rujukan: `GOSME-TREK-D2-W2-READINESS-2026-12-14.md`, `I4.31-W2-ASYNC-PRODUCT-POSITION-2026-12-09.md`.

---

## 9. Build SPA `gosme.my` (nama env sahaja)

| Pembolehubah | Kegunaan |
|--------------|----------|
| `VITE_LARAVEL_API_URL` | `https://api.vividworks.my` |
| `VITE_PROD_W1_ENABLED` | `true` — salinan prod W1 dalam UI |
| `VITE_GRAPES_SPIKE_ENABLED` | `true` — Grapes + simpan draf |
| `VITE_SITE_URL` | `https://gosme.my` (sama origin) |

Auth: **Bearer** dalam `localStorage` (`authSession.ts`) — bukan cookie Sanctum (OD-2 engineering masih terbuka untuk cookie SPA penuh).

---

## 10. API Laravel — endpoint penting (prod)

| Kawasan | Contoh laluan |
|---------|----------------|
| Health | `GET /api/health` → `storage: postgres` |
| Auth I1 | register, login, verify, sanctum user |
| Projects | CRUD + onboarding |
| Generations | design-generation (W1), show, render |
| Pratonton | `GET /api/generations/{id}/preview/pages/index.html` |
| **Grapes** | `GET/PUT /api/generations/{id}/grapes-draft` |
| Publish | publish + publication + rollback + unpublish |
| AI callback | `POST /api/ai/design-callback` (W2 masa depan) |

Kuota free (OD-3): `laravel/config/free-plan-entitlements.php` — **1** penjanaan / tenant (lifetime), max **3** halaman.

---

## 11. Studio `gosme.my` — laluan

| Laluan | Fungsi |
|--------|--------|
| `/` | Frontpage; Log masuk ↔ Papan pemuka |
| `/login`, `/register` | Identiti |
| `/wizard` | Cipta projek + W1 |
| `/studio` | Papan pemuka |
| `/studio/laman` | Senarai projek |
| `/studio/editor?project=` | Grapes + status API |
| `/studio/preview?generation=` | Pratonton iframe HTML |
| Terbit modal | `{slug}.gosme.my` |

Aliran: `GOSME-STUDIO-PROJECT-FLOW-2026-12-14.md`, navigasi: `GOSME-STUDIO-DASHBOARD-NAVIGATION-2026-12-14.md`.

---

## 12. Pilot & ID ujian (bukan rahsia)

| Pilot | Slug / URL | Project / generation |
|-------|------------|----------------------|
| **Owner live** | `ayamkhairul.gosme.my` | `vw_khairulh_01m9tda2b3f1qg0kk0qzghbgjq` / `147aff11-a2b1-4426-b399-2ab64edf2a07` |
| Edge demo staging | `demo-spae2e-demo.gosme.my` | SPAe2E fixture |
| Smoke B3 | `gosme-b3-smoke-YYYYMMDD` | I2 fixture generation (doc B3) |
| I2 prod E2E fixture | `gosme-docker-e2e-20261212` (historical) | `249469d8-635e-45bb-9dc1-ea611d0b7bcf` |

---

## 13. Deploy & skrip operasi (canonical)

| Tujuan | Skrip |
|--------|--------|
| GOSME SPA prod | `docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh [COMMIT]` |
| API prod | `docs/infrastructure/scripts/deploy-prod-api-docker-image.sh [COMMIT]` |
| Verify SPA fingerprint | `gosme-saas-prod-build-verify.sh` |
| Redundancy HTTP | `gosme-redundancy-http-check.sh` |
| Worker | `workers/gosme-site-delivery` + wrangler |
| Publish smoke | `prod-gosme-docker-publish-smoke.sh`, `prod-gosme-b3-publish-alert-smoke.sh` |
| Gate 3 W1 | `prod-gate3-w1-verify-e2e.sh` |
| SSH preview | `.github/scripts/ssh-preview-vps.sh` |

---

## 14. Monitoring (G-ALERT)

| Saluran | Status |
|---------|--------|
| n8n API health 5m | LIVE |
| vm100 cron health + webhook | LIVE |
| n8n edge watch harian | LIVE |
| B3 publish synthetic harian vm100 | LIVE |
| Gmail notify | LIVE (`GOSME-N8N-GMAIL-PUBLISH-2026-12-14.md`) |
| Uptime Kuma UI | **OPTIONAL** — senarai monitor dalam `GOSME-UPTIME-KUMA-2026-12-12.md` |
| Telegram | NOT STARTED |

Runbook: `GOSME-G-ALERT-RUNBOOK-2026-12-12.md`, RTO: `GOSME-G-RTO-RUNBOOK-2026-12-12.md`, Studio: `GOSME-STUDIO-FAILURE-QUICK-RUNBOOK-2026-12-14.md`.

---

## 15. Keputusan governance (ringkas)

| ID | Ringkas |
|----|---------|
| OD-8 | Grapes **tidak** wajib sebelum publish pertama — **N** |
| OD-11 | Mode **A** — W1 prod ON |
| OD-1 | Skop launch: I1/I2/I3 + publish; tiada custom domain |
| OD-2 | Host: **gosme.my** SaaS, **vividworks.my** korporat |
| OD-3 | Kuota free (lihat §10) |
| OD-5 | W2 — **belum** putuskan ON |
| OD-9 | PR lama — housekeeping cadangan (B3 doc) |
| OD-13 | Kuma UI deferred — n8n primary |
| GRAPES-* | Spike/evolusi ke draf API pada gosme — **edge Worker tetap HTML terbitan** |

Penuh: `GOSME-OWNER-DECISIONS-2026-12-12.md` + amendment Dis 14.

---

## 16. SENARAI SIAP (disahkan dalam repo / spot check Dis 14)

- [x] Publish prod + unpublish + KV delay didokumenkan
- [x] Worker `*.gosme.my` + R2/KV production
- [x] Staging `demo-{slug}.gosme.my`
- [x] vm100 Docker API cutover + health postgres
- [x] Central PG prod/staging (4M complete)
- [x] Gate 2 W1 forward prod + Gate 3 smoke
- [x] Pilot owner `ayamkhairul.gosme.my`
- [x] `gosme.my` SPA prod (wizard, Studio, localStorage auth)
- [x] Marketing CTA ke gosme (`VITE_SAAS_APP_BASE_URL`)
- [x] Grapes muat pratonton + CSS tema + **Simpan draf** API + migrasi PG
- [x] `www.gosme.my` 301 apex
- [x] ENT-FREE-1 enforced (#89, prod 422 semakan)
- [x] G-ALERT + B3 + Gmail path
- [x] Trek A/B/C/D (D4 skip) doc
- [x] `grapes-redundancy` HTTP 6/6 (Dis 14)

---

## 17. GAGAL / SEPARA / BELUM SIAP

| Item | Status | Nota |
|------|--------|------|
| **Billing / Grow-Pro / harga** | **BELUM** | Trek D4 — ChatGPT sesi produk |
| **Grapes → SiteSpec revision** | **BELUM** | Draf HTML sahaja; OD-8 masih N |
| **W2 async prod** | **OFF / BELUM** | OD-5; checklist D2 sahaja |
| **Custom domain pelanggan** | **BELUM** | Luar `*.gosme.my` |
| **Sanctum cookie SPA penuh** | **TERBUKA** | OD-2 engineering; bearer OK |
| `FRONTEND_URL` e-mel vm100 | **SEPARA** | Mungkin masih `vividworks.my` untuk pautan e-mel |
| **Uptime Kuma monitors UI** | **BELUM** | Pasang ada; OD-13 waive |
| **Telegram alerts** | **BELUM** | |
| **GHCR prod deploy lalai** | **SEPARA** | Pull OK; `VW_DEPLOY_SOURCE=ghcr` optional |
| **Pelanggan luar sign-off** | **BELUM** | Owner pilot sahaja |
| **Smoke Studio berautentikasi automatik** | **SEPARA** | Agent blocked di login; manual owner OK |
| **PHPUnit penuh lokal** | **SEPARA** | 2 kegagalan diketahui (quota pilot, slug host) — bukan regress Grapes |
| **Supabase ops** | **DISENGAGED** | Jangan jadikan DB live |
| **Decommission PHP-FPM lama vm100** | **BELUM** | Rollback nginx masih ada |
| **ENT-EDIT-1 / AI Edit quota** | **BELUM** | Deferred dalam config |
| **Grapes pada edge `*.gosme.my`** | **SENGAJA TIDAK** | Penyuntingan hanya di gosme SPA |

---

## 18. Larangan untuk ChatGPT / ejen

1. **Jangan** tampal atau minta nilai secret (DB password, R2, token, SSH keys).  
2. **Jangan** `php artisan migrate` prod atau tukar `.env` DB URL pada vm100/Coolify tanpa gate maintenance owner.  
3. **Jangan** aktifkan W2 / ubah forward prod tanpa keputusan OD-5 + checklist D2.  
4. **Jangan** guna Supabase MCP sebagai DB operasi.  
5. **Jangan** jalankan rollback Central PG → Supabase tanpa insiden berdokumen.  
6. **Jangan** anggap Grapes spike doc lama — rujuk `GOSME-GRAPES-DRAFT-API` untuk simpan draf.  
7. Semak **`main` commit** — snapshot VPS Docker mengikut tag image commit, bukan necessarily `main` HEAD jika belum deploy.

---

## 19. Arahan untuk ChatGPT (salin blok di bawah)

```
Anda ialah penasihat teknikal untuk VividWorks / GOSME (repo khairul-haizam/vividworks-site).

Baca DAHULU (wajib):
docs/operations/GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md
docs/operations/GOSME-LAUNCH-STATE-2026-12-14.md

Konteks ringkas (14 Dis 2026 UTC):
- LIVE: gosme.my SaaS, api.vividworks.my (vm100 Docker), publish {slug}.gosme.my via Worker+R2+KV, W1 prod ON, pilot ayamkhairul, Grapes draf API + editor bertema.
- OFF/DEFER: W2 async, billing Grow-Pro (D4), SiteSpec↔Grapes round-trip, custom domains, Kuma UI monitors (optional), Supabase ops.

Tugas anda untuk Khairul:
1) Sahkan kefahaman seni bina control plane vs delivery edge.
2) Senaraikan jurang produk vs jurang ops — jangan campurkan.
3) Cadangkan keputusan berikutnya (harga, ENT, W2, SiteSpec editor) tanpa melanggar §18 larangan.
4) Jika mencadangkan deploy, namakan skrip tepat dan host (preview VPS vs vm100 vs Cloudflare sahaja).

Jangan minta secret. Jangan cadang migrate prod tanpa gate owner.
```

---

## 20. Indeks dokumen (utama)

| Topik | Fail |
|-------|------|
| Launch posture | `GOSME-LAUNCH-STATE-2026-12-14.md` |
| Publish / Phase B | `CHATGPT-HANDOFF-GOSME-PUBLISH-PHASE-B-2026-12-12.md` |
| Central PG | `CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md` |
| SSH preview | `COOLIFY-VPS-SSH-ACCESS-2026-12-05.md` |
| vm100 Docker | `deploy/prod-api-laravel-docker/README.md` |
| Grapes API | `GOSME-GRAPES-DRAFT-API-2026-12-14.md` |
| Studio smoke | `GOSME-PROD-SMOKE-E2E-STUDIO-2026-12-14.md` |
| Trek D | `GOSME-TREK-D-EXECUTION-2026-12-14.md` |
| Owner decisions | `GOSME-OWNER-DECISIONS-2026-12-12.md` |
| 5-day readiness | `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md` |

---

**Penyelenggaraan:** Kemas kini fail ini apabila deploy material, keputusan OD baru, atau perubahan host/domain; tukar tarikh dalam tajuk atau tambah addendum dated file.