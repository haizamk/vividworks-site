# Handoff untuk ChatGPT (Guru) — GOSME publish, vm100 Docker, status Dis 2026

**Tarikh:** 12 December 2026 (UTC)  
**Untuk:** Khairul — salin blok **「Arahan untuk ChatGPT」** di §8 ke chat Guru.  
**Repo:** Origin `khairul-haizam/vividworks-site` · mirror GitHub `haizamk/vividworks-site` (semak `git rev-parse HEAD` terkini)  
**Governance (Day 1 — 5-day plan):** [`GOSME-OWNER-DECISIONS-2026-12-12.md`](../governance/GOSME-OWNER-DECISIONS-2026-12-12.md) — **OD-8 = N**, `demo-{slug}` staging, no `*.staging.gosme.my`, Grapes spike-only.  
**Jangan tampal nilai secret** — hanya nama env, host, URL, ID projek ujian, dan hasil HTTP.

**Dokumen rujukan utama (repo):**

| Topik | Fail |
|--------|------|
| Eksekusi post PR #83 | `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md` |
| Checklist ops hari-hari | `docs/operations/GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md` |
| Phase B Docker runbook | `deploy/prod-api-laravel-docker/README.md` |
| Domain / Worker dual-env | `docs/operations/GOSME-DOMAIN-SEPARATION-MIGRATION-AUDIT-2026-12-11.md` |
| Staging `demo-` prefix | `docs/operations/GOSME-STAGING-DEMO-PREFIX-2026-12-12.md` (jika wujud) atau §5b audit domain |
| Audit pra-cutover (arkib) | `docs/operations/GOSME-PRODUCTION-READINESS-AUDIT-2026-12-12.md` (banner kemas kini atas) |
| Status projek umum | `docs/operations/CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md` |

---

## 1. Ringkasan eksekutif

| Bidang | Keadaan (12 Dis 2026) |
|--------|------------------------|
| **Zon pelanggan** | `gosme.my` — Cloudflare proxied |
| **Penghantaran (edge)** | Worker **`gosme-site-delivery-production`** — route `*.gosme.my/*` |
| **Staging browse tanpa ACM** | Slug staging: **`demo-{slug}.gosme.my`** → R2/KV **staging** (bukan `*.staging.gosme.my`) |
| **Kawalan publish** | Laravel API — staging: `api-staging.vividworks.my` · prod: `https://api.vividworks.my` |
| **Prod API runtime** | **Docker** `vividworks-laravel-production` pada vm100 (`127.0.0.1:18080` ← nginx `/api/`) |
| **Imej prod terkini** | `vividworks-laravel-production:00352a9…` (deploy Phase C 12 Dis) |
| **Renderer** | `packages/sitespec-renderer` dalam image `/opt/sitespec-renderer` |
| **DB publish** | Central PG — `site_releases`, `site_publications` migrated prod |
| **R2 + KV prod** | Enabled (`SITE_PUBLISH_R2_ENABLED=true`); bucket/KV production (nama dalam env sahaja) |
| **E2E publish prod** | **Lulus** melalui container — slug ujian `gosme-docker-e2e-20261212` (unpublish selepas smoke) |
| **PR queue Origin** | **Kosong** (28 PR dibersihkan 12 Dis — merge/close housekeeping) |

**Apa yang belum “produk pelanggan”:**

- GrapesJS visual editor — **belum** dalam repo (lihat §7).
- Custom domain pelanggan di luar `*.gosme.my` — belum.
- Alerting formal R2/KV gagal — cron health sahaja (§6).

---

## 2. Arkitektur (ringkas)

```mermaid
flowchart LR
  subgraph control [Control plane]
    SPA[SPA Studio]
    APIs[Laravel API staging/prod]
    SPA --> APIs
    APIs --> PG[(Central PG)]
    APIs --> R2P[R2 production]
    APIs --> KVP[KV production]
    APIs --> R2S[R2 staging]
    APIs --> KVS[KV staging]
  end
  subgraph edge [Delivery plane]
    W[Worker gosme-site-delivery-production]
    W --> R2P
    W --> KVP
    W --> R2S
    W --> KVS
  end
  User([Pelawat]) --> W
```

- **Publish:** `POST /api/generations/{id}/publish` (+ slug) → render SiteSpec → disk release → mirror R2 → KV index.
- **Browse:** `https://{slug}.gosme.my/` atau staging `https://demo-{slug}.gosme.my/`.
- **Worker:** slug `demo-*` → staging bindings; lain → production.

---

## 3. Kronologi kerja (PR #83 → 12 Dis 2026)

| Fasa | Apa dibuat | Bukti / commit |
|------|------------|----------------|
| PR **#83** merge | Prefix `demo-` staging, Worker dual-env | `0d74e6b` |
| Staging Coolify | Redeploy image `0d74e6b`, `SITE_PUBLISH_SLUG_PREFIX=demo-` | `GOSME-POST-PR83` §1 |
| Prod vm100 (awal) | Tarball overlay, migrate `site_*`, Worker prod deploy | §2–§3 |
| Hub backup + R2 on | Dump PG, enable publish Cloudflare prod | §4 |
| Smoke prod pertama | `gosme-prod-smoke-dec12` → unpublish | §4–§5 |
| Optional cleanup | Traefik interim, DNS `*.staging.gosme.my`, unpublish smoke | §5 |
| **Phase B Docker** | Container `18080`, nginx proxy, cutover complete | §7 |
| Phase C tooling | `deploy-prod-api-docker-image.sh`, smoke script, patch renderer `.env` | `808aa15` |
| Prod deploy `00352a9` | Image load preview→vm100, compose recreate | §9 handoff |
| Ops gates | `hub-production-db-dump-gate.sh`, `prod-api-health-watch.sh` + cron vm100 | checklist |
| Smoke ulangan | Release `b474408e-…` edge 200 prod → unpublish 404 | log agent 12 Dis |

---

## 4. Skrip & laluan deploy (untuk Guru)

| Tujuan | Perintah |
|--------|----------|
| Deploy prod API (sah) | `./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$(git rev-parse HEAD)"` |
| Health | `curl -fsS https://api.vividworks.my/api/health` |
| E2E publish smoke | `./docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh` |
| Hub dump sebelum migrate/publish besar | `./docs/infrastructure/scripts/hub-production-db-dump-gate.sh <reason>` |
| Health watch (cron vm100) | `~/bin/prod-api-health-watch.sh` |

**Jangan** guna `git archive` ke `/var/www/vividworks-api` untuk laluan live `/api/*` — tarball tree **cold standby** sahaja.

**Env kritikal (nama sahaja):** `SITE_PUBLISH_*`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `SITE_SPEC_RENDERER_*` (mesti path **container** selepas copy `.env`).

---

## 5. Ujian & projek rujukan

| Item | Nilai |
|------|--------|
| Projek I2 prod E2E | `vw_i2prode2_01m9a90d3kyj4kzvhtrka6gt6j` |
| Generation SiteSpec (prod) | `249469d8-635e-45bb-9dc1-ea611d0b7bcf` |
| Slug smoke berulang | `gosme-docker-e2e-20261212` |
| Staging edge contoh | `https://demo-spae2e-demo.gosme.my/` |

**Nota KV:** indeks Cloudflare KV **eventually consistent** — smoke script tunggu hingga ~75s untuk 200 selepas publish dan 404 selepas unpublish.

---

## 6. Next steps yang masih tinggal (cadangan)

| Prioriti | Item | Kenapa |
|----------|------|--------|
| **P0 observe** | Pantau 24–48j: cron health + `docker ps` + log nginx/container | Cutover baru; pastikan tiada regression |
| **P1 ops** | Wire alert (Uptime Kuma / n8n) pada exit code `prod-api-health-watch.sh` | Cron ada; tiada ping luaran |
| **P1 ops** | Retention policy image tarball di preview VPS atau **GHCR** | Kurangkan `docker save/scp` manual |
| **P1 produk** | Pilot pelanggan sebenar 1 slug prod (bukan smoke) + SLA unpublish | Sahkan alur bisnes |
| **P2** | Kemas kini roadmap §renderer — status sebenar **DONE** untuk MVP publish | Roadmap Dis 9 masih kata “NOT STARTED” |
| **P2** | Decommission host PHP-FPM `/api/` selepas confidence | Rollback nginx backup masih ada |
| **P2** | `G-ALERT` / `G-RTO` formal (audit readiness §7) | Observability & rollback runbook |
| **Gate** | Migrate prod **bukan publish** — hub dump + owner gate (corak I1/A6) | Disiplin PG |
| **Produk** | **OD-8 / GrapesJS** — lihat §7 | Keputusan berasingan |

---

## 7. GrapesJS — sesuai install sekarang?

**Jawapan ringkas untuk Guru:** **Boleh mula spike teknikal, tetapi jangan jadikan blocking item untuk GOSME/hosting yang baru live.** Default roadmap (**OD-8**): first publish **tidak** wajib GrapesJS.

| Soalan | Jawapan |
|--------|---------|
| Adakah publish prod/staging bergantung GrapesJS? | **Tidak.** Alur kini: AI → SiteSpec dalam DB → `SiteReleasePublisher` → R2/KV → Worker. Studio `EditorPage` masih “pratonton tempatan” — Grapes belum dipasang. |
| Adakah infrastruktur cukup untuk editor? | **Separuh.** API + SiteSpec + render + edge **live**; SPA perlu route editor, adapter **SiteSpec ↔ Grapes**, persist `generations.sitespec`, kuota Starter — **belum** dalam repo. |
| Risiko install Grapes sekarang? | **Scope creep** + kontrak data (Canonical SiteSpec v1.1 vs model Grapes); boleh ganggu stabilisasi vm100 Docker & KV; bundle size / authz editor. |
| Bila masa sesuai? | **Selepas** (a) 48j cutover stabil, **atau** (b) owner confirm **OD-8 = Y** (wajib edit sebelum publish). Jika **N**, parallel **P2**: spike branch `grapes-spike` — load Grapes, baca-only satu SiteSpec fixture, **tanpa** prod deploy editor. |
| Pra-syarat spike | Dokumen adapter (bidirectional mapping); test round-trip satu halaman; keputusan: edit overwrite SiteSpec vs fork revision. |

**Cadangan Cursor kepada Khairul:**

1. **Tidak** pasang Grapes pada production/staging customer path minggu ini jika matlamat utama adalah **gosme pilot + stabil ops**.
2. **Ya** jika anda mahu UX “edit selepas AI” untuk demo dalaman — mulakan **spike 2–3 hari** dalam SPA (feature flag), staging API sahaja, tanpa sentuh Worker/edge.
3. **OD-8 = N** direkod — `GOSME-OWNER-DECISIONS-2026-12-12.md` + I0 §GOSME extensions (12 Dis 2026).

Rujukan repo: `docs/roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md` §6 & **OD-8**; `src/stitch/studio/EditorPage.tsx`.

---

## 8. Arahan untuk ChatGPT (salin ke chat Guru)

```
Anda ialah penasihat teknikal untuk projek VividWorks (repo vividworks-site).

Konteks terkini (12 Dis 2026):
- GOSME publish LIVE: Laravel prod api.vividworks.my dalam Docker vm100; Worker *.gosme.my; staging browse demo-{slug}.gosme.my.
- E2E publish prod melalui container telah lulus; deploy canonical: deploy-prod-api-docker-image.sh.
- Tiada PR terbuka di Origin selepas housekeeping; main diselaraskan ke GitHub.

Baca handoff penuh: docs/operations/CHATGPT-HANDOFF-GOSME-PUBLISH-PHASE-B-2026-12-12.md

Tugas anda:
1) Sahkan kefahaman arkitektur control plane (Laravel) vs delivery (Worker+R2+KV).
2) Cadangkan susunan next steps 2 minggu (ops vs produk) tanpa melanggar gate PG.
3) Jawab: patutkah kami install GrapesJS sekarang? Gunakan OD-8 (default N untuk first publish) dan beza spike vs production editor.
4) Senaraikan soalan keputusan owner (OD-8, pilot customer slug, alerting, GHCR).

Jangan minta secret; jangan cadang rollback Supabase atau migrate prod tanpa hub dump + gate owner.
```

---

## 9. Senarai semak “apa sudah siap” (audit)

- [x] PR #83 staging `demo-` prefix
- [x] Production Worker + R2/KV production resources
- [x] Prod migrations `site_releases` / `site_publications`
- [x] Prod R2/KV enable + hub dump discipline + script gate
- [x] Phase B Docker cutover vm100 (`/api/` → container)
- [x] Phase C deploy script + renderer path patch dalam compose
- [x] Volume `laravel-app-private` + seed dari host tree
- [x] Interim `*.staging.gosme.my` removed (Traefik + DNS)
- [x] Multiple E2E smokes (tarball era + Docker era)
- [x] Health cron vm100 + checklist doc + AGENTS.md prod API section
- [x] GitHub mirror sync
- [x] Open PR queue cleared
- [x] External alerting on health fail (n8n + vm100 webhook — verified POST; Gmail n8n draft optional)
- [~] Container registry / image retention (GHCR CI on `main`; vm100 pull still manual)
- [~] Uptime Kuma (installed preview; owner monitors pending)
- [x] Technical customer pilot on prod (Day 4 + `gosme-pilot-followup-dec12`)
- [ ] External customer **PILOT-SIGNOFF**
- [ ] 48h Phase B soak (`prod-gosme-48h-soak-check.sh` after 2026-12-14T05:15Z)
- [x] **OD-8 = N** recorded (Grapes **not** MVP blocker; spike only)
- [ ] GrapesJS isolated spike (optional, non-blocking)
- [x] Formal GOSME G-ALERT / G-RTO runbooks — `GOSME-G-ALERT-RUNBOOK-2026-12-12.md`, `GOSME-G-RTO-RUNBOOK-2026-12-12.md`
- [x] 5-day readiness summary — `GOSME-5DAY-PRODUCTION-READINESS-REPORT-2026-12-12.md`

---

*Penyedia: Cursor Cloud Agent (sesi GOSME post-PR83 + Phase B). Kemas kini fail ini apabila deploy prod atau edge berubah materially.*