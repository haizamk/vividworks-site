# GOSME — W1 staging focus + langkah siap production (OD-11 Mode B → Mode A)

**Date (UTC):** 2026-12-14  
**Owner:** Khairul  
**Historical:** Ditulis untuk **Mode B** (staging W1, prod OFF). **Semasa:** **Mode A** — `GOSME-LAUNCH-STATE-2026-12-14.md`.

---

## 1. Keadaan W1 / staging (disemak hari ini)

| Semakan | Hasil |
|---------|--------|
| Staging API image | `cuasxybecmgbxocno5unto0x:f4003c90…` (selaras `main`, termasuk `GET /api/tenant`) |
| `forwarding_enabled` | **yes** — `VIVIDAI_DESIGN_AGENT_URL/HEADER/TOKEN` **SET** |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** s |
| n8n **W1** `fg1kGKB6ciYADxu9` | **active: true** |
| n8n **W2** `sdbCW1olkS0QeMFf` | **active: false** |
| Bukti W1 sync terkawal | **I4.9D PASS** (2026-12-08) — `sync_completed` ~21 s; rujuk PMR v1.9 §6 |

**Skrip probe baru:** `docs/infrastructure/scripts/staging-w1-happy-path-e2e.sh` — satu aliran register → verify (SSH, e-mel **lowercase** dalam DB) → onboard → projek → `POST /api/ai/design-generations`.

**Bukti segar (2026-12-14T13:25Z):** `sync_completed`, `applied: true`, generation `completed`, SiteSpec pada DB — **~7 s** wall-clock; artefak `/opt/cursor/artifacts/staging-w1-happy-20261214T132559Z.json`.

**Nota:** API staging ada **rate limit** pada `/api/register`; jarikan rerun atau gunakan pautan verify Resend sebenar.

**Runbook penuh:** `docs/operations/I4-W1-STAGING-RUNBOOK.md`

---

## 2. Kenapa **Kafe Loveyou** tersekat di prod

| Medan | Nilai prod (`haizamk@gmail.com`) |
|-------|----------------------------------|
| Projek | `vw_khairulh_01m9t9pza81aybm0h01dc09hc4` |
| Generation | `invoking` + attempt **ambiguous** |
| SiteSpec | **tiada** |

Ini **dijangka** di **Mode B**: `UnknownDesignInvokeStub` — tiada forward ke W1/OpenRouter pada `api.vividworks.my`.

**Pilot URL** `https://khairul-haizam.gosme.my/` ialah terbitan **fixture** (bukan SiteSpec AI projek itu).

---

## 3. Laluan owner: jana SiteSpec sebenar pada **staging**

OD-1 melabelkan **design generation (AI)** sebagai **staging only**. `https://gosme.my` (prod SPA) sentiasa memanggil `https://api.vividworks.my` — **bukan** staging API.

### 3.1 Disyorkan — dev lokal → staging API

```bash
cd /path/to/vividworks-site
npm ci
VITE_LARAVEL_API_URL=https://api-staging.vividworks.my \
VITE_SITE_URL=http://127.0.0.1:4321 \
npm run dev
```

1. Daftar / log masuk (akaun **staging**, e-mel verify via Resend staging).
2. Onboarding + cipta projek (contoh: salin brief **Kafe Loveyou**).
3. Jana design — tunggu sehingga **~3 min** (W1 sync); API staging `delivery_classification: sync_completed` + SiteSpec pada projek.
4. Pratonton publish staging: slug dengan prefix **`demo-`** → `https://demo-{slug}.gosme.my/` (lihat `GOSME-STAGING-DEMO-PREFIX-2026-12-12.md`).

### 3.2 Ops / automasi — satu invoke terkawal

```bash
./docs/infrastructure/scripts/staging-w1-happy-path-e2e.sh
# Artefak: /opt/cursor/artifacts/staging-w1-happy-<STAMP>.json
```

Selepas **sync_completed**, terbitkan pada **staging** (`demo-*`) untuk uji renderer; **prod** `https://{slug}.gosme.my/` hanya untuk kandungan yang anda terbit dari **prod** API (manual copy SiteSpec **tidak** disokong sebagai aliran produk — ulang jana atau import script perlu keputusan berasingan).

### 3.3 Terbit ke production (kandungan sebenar)

Setelah SiteSpec wujud pada **prod** (hanya jika anda **Mode A** / W1 prod ON, **atau** salinan kandungan melalui proses yang diluluskan):

1. `https://gosme.my` → Studio → projek → **Terbit ke URL**.
2. Slug dicadang: **Tetapan → Domain** (`khairul-haizam`) — medan pre-fill dalam modal terbit.
3. URL akhir: `https://khairul-haizam.gosme.my/`.

Pada **Mode B**, langkah jana di prod **tidak** menghasilkan SiteSpec; gunakan staging untuk AI, kemudian strategi go-live kandungan mestilah selari dengan OD-11 (lihat §4).

---

## 4. Langkah seterusnya — **siap production** (dua cabang)

### Cabang A — **Mode B** (profil launch semasa — **disyorkan kekal** sehingga LAUNCH-READY-1)

Tiada Gate 2, tiada W1 prod.

| # | Langkah | Status / tindakan |
|---|---------|-------------------|
| 1 | **OD-11 B** + **OD-1** direkod | **DONE** |
| 2 | **PROD-I1-2-GATE** (register → verify → login → onboard → project) | **PASS** 2026-12-14 |
| 3 | **gosme.my** SPA + TLS + CORS prod API | **DONE** (deploy 2026-12-14) |
| 4 | **vividworks.my** CTA → `gosme.my` | **DONE** (tag marketing) |
| 5 | **ENT-FREE-1** quota prod (2nd gen → 422) | **Verified** post-deploy |
| 6 | Tenant slug UI + `GET /api/tenant` | **Merged + deployed** prod |
| 7 | **LAUNCH-READY-1** §I — semak baki baris mode B | **PARTIAL** — semak `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md` (B10 Kuma, B5 GHCR deploy pilihan, B6 OD-13) |
| 8 | Komunikasi produk: *“Jana AI — gunakan staging / coming soon pada prod”* | **Owner copy** — elak jangkaan editor prod complete |
| 9 | **LAUNCH-READY-1** sign-off → go-live terkawal | Owner gate |

**Penting:** Pelanggan prod boleh daftar, projek, dan terbit **jika** SiteSpec sudah ada; mereka **tidak** akan dapat AI sync pada prod dalam Mode B.

### Cabang B — **Mode A** (production W1 ON — **keputusan berasingan**)

Tambahan selepas Mode B hampir siap; **jangan** hidupkan W1 prod tanpa baris ini.

| # | Langkah | Rujukan |
|---|---------|---------|
| 1 | Rekod **OD-11 Mode A** intent | Owner |
| 2 | **I4.28** authorization (bukan eksekusi sahaja) | Governance |
| 3 | **Gate 2 execution** + bukti segar (`GATE2-EXEC-1`) | VM100: set `VIVIDAI_DESIGN_AGENT_*`, forward **yes**, timeout stack selaras I4.8/I4.10 |
| 4 | Satu invoke prod terkawal + `sync_completed` | Pola I4.17 (satu request sahaja) |
| 5 | **PROD-I1-2-GATE** (tetap diperlukan untuk OD-1 prod API) | Sudah PASS; ulang jika API berubah |
| 6 | **LAUNCH-READY-1** dengan tuntutan “prod AI live” | Owner |

W2 kekal **OFF** melainkan keputusan owner berasingan.

---

## 5. Susunan kerja agent / engineering (cadangan)

1. **Sekarang:** Owner/staging E2E — `staging-w1-happy-path-e2e.sh` atau dev lokal → staging; sahkan `sync_completed` untuk projek seperti Kafe Loveyou.
2. **Pendek:** Tutup **LAUNCH-READY-1** mode B (Kuma, dokumentasi had AI prod, optional GHCR deploy).
3. **Jika mahu AI pada prod:** branch Mode A — OD-11 A → I4.28 → Gate 2 runbook (`I4.28-GATE-2-REENABLE-POLICY-2026-12-09.md`) — **bukan** kerja semasa tanpa gate owner.

---

## 6. Pautan silang

| Topik | Dokumen |
|-------|---------|
| Launch scope | `GOSME-LAUNCH-SCOPE-OD-1-OD-11-2026-12-14.md` |
| Deploy gosme/CTA | `GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md` |
| Staging demo URL | `GOSME-STAGING-DEMO-PREFIX-2026-12-12.md` |
| Readiness matrix | `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md` |
| Roadmap Phase 9 | `VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md` §D |