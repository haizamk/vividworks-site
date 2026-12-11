# Agent audit — gosme publish / R2 / Phase B (≈12 jam sebelum 2026-12-11 17:35 UTC)

**Audience:** ChatGPT, Cursor Cloud Agent, Khairul (handoff & sync)  
**Repo:** `khairul-haizam/vividworks-site` (Origin), mirror `haizamk/vividworks-site`  
**Environment:** Cursor Cloud `khairul-haizam/vividworks-site`  
**Window:** ~2026-12-11 05:30 UTC → 2026-12-11 17:35 UTC (kerja siap dalam sesi agent ini + merge owner)

**Purpose:** Satu fail rujukan supaya ChatGPT dan agent Cursor seterusnya **tidak ulang kerja** dan faham **state live** vs **state repo**.

---

## 1. Ringkasan eksekutif

Dalam window ini, pipeline **penerbitan subdomain `*.gosme.my`** untuk staging telah capai **Phase B**:

| Fasa | Status | Maksud ringkas |
|------|--------|----------------|
| **Laravel → R2 + KV** (control plane) | **Live** | Selepas publish/rollback, API mirror fail ke R2 dan tulis indeks slug dalam KV |
| **Phase A** (DNS → VPS, Laravel serve fail) | **Digantikan** | Diguna semasa ujian awal; tidak lagi laluan utama browse |
| **Persistent disk** staging API | **Live** | `storage/app/private` kekal selepas `force-recreate` container |
| **Phase B** (Worker edge → R2) | **Live** | `*.gosme.my` di edge CF; DNS wildcard `192.0.2.1` + route Worker |

**Kesimpulan untuk sync:** Browse `https://{slug}.gosme.my/` = **Cloudflare Worker `gosme-site-delivery-staging`**. Publish/rollback/unpublish = masih **Laravel API staging** (`api-staging.vividworks.my`).

---

## 2. PR yang telah merge (main)

| PR | Commit (top) | Apa yang masuk |
|----|----------------|----------------|
| **#77** | `99a5b73` | Pin KV staging dalam `wrangler.jsonc`; docs wire-up R2/KV di Coolify |
| **#78** | `83eb107` | Docs persistent volume Coolify untuk `releases/` |
| **#79** | `ad9f1e9` | Enable route Worker `*.gosme.my/*` dalam repo; docs Phase B cutover |

**Prasyarat lebih awal (sebelum window 12j, tetap relevan):** #75–#76 (Worker scaffold + Laravel `SitePublishDeliveryCoordinator` / R2 mirror / KV index).

---

## 3. Task siap — kronologi operasi

### 3.1 Cloudflare (akaun Soyahosting)

- Zone **`gosme.my`** aktif; NS Spaceship → Cloudflare (`joan` / `tim`).
- **R2** bucket: `vividworks-site-releases-staging` (APAC, Standard).
- **KV** namespace: `vividworks-gosme-publish-staging`, id `00c24917ab1b43f987238912683a16ab`.
- **Worker** script: `gosme-site-delivery-staging` (kod repo: `workers/gosme-site-delivery/`).
- **Zone Worker route:** `*.gosme.my/*` → `gosme-site-delivery-staging` (route id `9ee40c7e008c47c89e7c478c1f69841e`).
- **DNS (semasa):** rekod A `*.gosme.my` → **`192.0.2.1`**, proxied, komen Phase B.

### 3.2 Coolify / preview VPS (`51.79.159.241`)

- App: **`vividworks-laravel-staging-api`**, Coolify id **4**, uuid `cuasxybecmgbxocno5unto0x`.
- **Env** (host/Coolify DB, **bukan dalam git**):  
  `SITE_PUBLISH_R2_ENABLED=true`, `SITE_PUBLISH_R2_BUCKET`, `SITE_PUBLISH_KV_NAMESPACE_ID`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `SITE_PUBLISH_PARENT_HOST=gosme.my` (lihat checklist docs).
- **Traefik** (Phase A): fail `vividworks-gosme-publish.yaml` — masih berguna untuk **rollback Phase A**, bukan laluan browse Phase B.
- **Persistent volume** (applied on host):  
  - Host: `/data/coolify/applications/cuasxybecmgbxocno5unto0x/persistent/laravel-app-private`  
  - Mount: `/var/www/html/storage/app/private`  
  - Coolify `local_persistent_volumes` id **1**

### 3.3 Ujian / gate Phase B (lulus)

Rujuk gate penuh: `docs/operations/GOSME-PHASE-B-CUTOVER-2026-12-11.md`.

- R2: empat prefix `releases/{uuid}/` dengan `manifest.json`, `pages/index.html`, `assets/site.css`.
- KV contoh: `pub:gosme.my:spae2e-demo` → `release_id` aktif.
- `curl https://spae2e-demo.gosme.my/` → **200**, header `X-Vividworks-Release-Id`.
- Slug tidak wujud → JSON Worker `Laman belum diterbitkan.`
- KV “rollback smoke”: tukar pointer → header release berubah; **pulih** dengan `SitePublishKvIndex::syncIfEnabled` dari DB (project slug `spae2e-demo`, active release `fe55a256-0394-4766-be43-285e9248cb39` pada masa audit).

---

## 4. Inventori teknikal (untuk agent lain)

### 4.1 Cloudflare IDs (bukan rahsia)

| Sumber | ID / nama |
|--------|-----------|
| Zone `gosme.my` | `f9398de8615fb996429ce98c96a91e49` |
| KV namespace | `00c24917ab1b43f987238912683a16ab` |
| DNS rekod wildcard | `4666d1dd3989ae48a4d0d964d0856008` |

Account ID dan token: hanya dalam **Cursor Secrets** + Coolify env — **jangan** tulis dalam chat/commit.

### 4.2 Kod penting dalam repo

| Kawasan | Laluan |
|---------|--------|
| Worker delivery | `workers/gosme-site-delivery/src/index.ts`, `wrangler.jsonc` |
| Laravel R2 mirror | `laravel/app/Support/SitePublish/Cloudflare/SiteReleaseR2Mirror.php` |
| Laravel KV index | `laravel/app/Support/SitePublish/Cloudflare/SitePublishKvIndex.php` |
| Koordinator | `laravel/app/Support/SitePublish/Cloudflare/SitePublishDeliveryCoordinator.php` |
| Konfig | `laravel/config/site-publishing.php` |

### 4.3 Slug / projek ujian (staging)

| Item | Nilai |
|------|--------|
| Slug demo | `spae2e-demo` |
| URL | `https://spae2e-demo.gosme.my/` |
| Project id (dokumen E2E lama) | `vw_spae2e_01m9jravcz6zsa2tfxkxk088g6` |

---

## 5. Dokumen kanonik (baca mengikut topik)

| Topik | Fail |
|-------|------|
| Onboarding CF + Spaceship + checklist | `docs/operations/GOSME-CLOUDFLARE-SPACESHIP-ONBOARDING-2026-12-11.md` |
| Secrets / env API | `docs/operations/GOSME-R2-STAGING-SECRETS-2026-12-11.md` |
| Rekabentuk R2 + Worker | `docs/operations/PUB-R2-WORKER-1-DESIGN-2026-12-11.md` |
| Phase B cutover + rollback | `docs/operations/GOSME-PHASE-B-CUTOVER-2026-12-11.md` |
| Persistent storage API | `docs/operations/GOSME-STAGING-API-PERSISTENT-STORAGE-2026-12-11.md` |
| SSH preview VPS | `docs/operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md` |

**Agent rules repo:** `AGENTS.md` (branch prefix `cursor/<name>-2ef1`, jangan ubah live DB prod tanpa gate).

---

## 6. Apa yang **belum** siap / luar skop window ini

| Item | Nota |
|------|------|
| **Production** Worker + bucket `vividworks-site-releases-production` | `wrangler.jsonc` env `production` tanpa route |
| **`workers.dev` subdomain** | Akaun belum daftar; tidak wajib untuk Phase B |
| **Apex `gosme.my`** | Tiada rekod khusus dalam audit DNS wildcard sahaja |
| **Backup berjadual** host `persistent/laravel-app-private` | Disyorkan; belum automate dalam sesi ini |
| **Supabase** | Owner disengage; DB canonical = Central PG |
| **Traefik backend** | Kemas kini hanya jika rollback Phase A atau redeploy tukar nama container |

---

## 7. Arahan sync untuk ChatGPT

1. **Anggap Phase B live** — jangan cadang Phase A DNS (`51.79.159.241`) untuk browse kecuali incident/rollback.
2. **Jangan minta token/sekret** dalam chat; rujuk nama env dalam `GOSME-R2-STAGING-SECRETS-2026-12-11.md`.
3. **Ujian browse:** `curl -D - https://spae2e-demo.gosme.my/` — cari `X-Vividworks-Release-Id` (Worker), bukan `X-Ratelimit-*` Laravel.
4. **Ujian publish:** API staging + semak R2 prefix + KV key `pub:gosme.my:{slug}`.
5. **Baiki KV:** guna Laravel `SitePublishKvIndex::syncIfEnabled`, bukan `wrangler kv` tanpa `--remote` (wrangler default = KV tempatan).
6. **Cursor agent** boleh SSH preview: `.github/scripts/ssh-preview-vps.sh` + `VIVIDPREVIEW_SSH_USER` / `VIVIDPREVIEW_SSH_KEY`.
7. **Deploy Worker:** `cd workers/gosme-site-delivery && npm ci && npm run deploy:staging` (perlukan token CF dalam env agent).

### Mesej pendek untuk paste ke ChatGPT (context bootstrap)

```text
Repo vividworks-site: gosme.my staging publish is Phase B live.
Browse *.gosme.my = CF Worker gosme-site-delivery-staging → R2 vividworks-site-releases-staging + KV 00c24917….
DNS *.gosme.my = 192.0.2.1 proxied. Laravel api-staging = control plane (publish/R2/KV sync).
Merged PRs #77–#79. Read docs/operations/AGENT-AUDIT-GOSME-PUBLISH-12H-2026-12-11.md for full state.
```

---

## 8. Bukti ujian (artifak agent)

| Artifak | Kandungan ringkas |
|---------|-------------------|
| `/opt/cursor/artifacts/gosme-phase-b-smoke.log` | Curl Phase B, headers Worker |
| `/opt/cursor/artifacts/gosme-persistent-recreate-smoke.log` | Health + gosme selepas volume (jika ada) |

---

## 9. Risiko / perhatian semakan

- **Coolify UI redeploy:** sahkan bind mount `laravel-app-private` masih dalam `docker-compose.yaml`.
- **KV eventual consistency:** selepas manual edit KV, edge boleh lag beberapa saat.
- **Incident:** rollback Phase A — tukar DNS wildcard ke VPS IP + Traefik container semasa (lihat cutover doc).

---

**Disediakan oleh:** Cursor Cloud Agent (sesi gosme R2 / persistent storage / Phase B)  
**Kemaskini seterusnya:** bila production gate, atau perubahan DNS/Worker bucket.