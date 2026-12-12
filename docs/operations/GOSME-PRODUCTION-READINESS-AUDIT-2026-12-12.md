# GOSME Publish Phase B — Production readiness audit

> **Post-cutover update (2026-12-12 UTC):** Production GOSME is **LIVE** — Docker API on vm100, R2/KV enabled, Worker dual-env, E2E in `GOSME-POST-PR83-DEPLOY-2026-12-12.md`. Body below is the **pre-cutover** audit; current ops: `GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md`.

**Date (UTC):** 2026-12-11 (audit run); filename date **2026-12-12** per task spec  
**Project:** VividWorks `vividworks-site`  
**Baseline reference:** `docs/operations/AGENT-AUDIT-GOSME-PUBLISH-12H-2026-12-11.md`  
**Mode:** **AUDIT ONLY** — no code, DNS, Cloudflare, Coolify, DB, deploy, or restart changes were made during this audit.

---

## 1. Executive summary

**Adakah Production benar-benar sedia untuk GOSME Publish Phase B?**

**Tidak.** Staging Phase B pada `gosme.my` adalah **live dan disahkan**, tetapi **tiada saluran Production yang setara** telah dibuktikan wujud di Cloudflare atau pada Laravel production (`api.vividworks.my`). Repositori mengandungi **scaffold** production (nama bucket, `wrangler.jsonc` env `production`), tetapi resource sebenar (Worker production, R2 production, KV production, route/DNS production, env production, migrasi DB production untuk publish) **belum disediakan atau belum dapat disahkan**.

**Risiko utama jika “teruskan” tanpa kerja lanjut:** trafik pelanggan sebenar boleh kekal pada **Worker/bucket/KV staging**, atau API production dihidupkan dengan **default bucket staging** dalam kod (`site-publishing.php`), atau `parent_host` production default **`sites.vividworks.my`** berbeza daripada **`gosme.my`** yang Worker staging gunakan — menghasilkan **pointer KV / URL tidak sepadan** antara Laravel dan Worker.

**Staging baseline (tidak diubah semasa audit):** **VERIFIED** — `https://spae2e-demo.gosme.my/` **200** dengan header `X-Vividworks-Release-Id`; `https://api-staging.vividworks.my/api/health` **200**.

---

## 2. Gambaran seni bina — Staging (live) vs Production (target)

### 2.1 Staging (VERIFIED live)

```text
Browser ──► Cloudflare edge (zone gosme.my)
              │
              ├─ DNS *.gosme.my → 192.0.2.1 (proxied)     [VERIFIED CF API + curl]
              ├─ Worker route *.gosme.my/*                  [VERIFIED CF API]
              │       └─► gosme-site-delivery-staging
              │               ├─ KV: vividworks-gosme-publish-staging
              │               └─ R2: vividworks-site-releases-staging
              │
Publish/Rollback/Unpublish ──► api-staging.vividworks.my (Laravel, Coolify VPS)
              ├─ disk: storage/app/private (persistent volume) [VERIFIED docs + prior ops]
              ├─ mirror ──► R2 (best-effort / optional strict)
              └─ KV index pub:{parent_host}:{slug}           [VERIFIED staging KV sample]
              │
Metadata ──► Central PG vividworks_staging_db               [VERIFIED ops baseline doc]
```

### 2.2 Production (NOT CONFIGURED — reka bentuk sasaran)

```text
Browser ──► Cloudflare edge (zone TBD: gosme.my vs sites.vividworks.my)
              │
              ├─ DNS wildcard → 192.0.2.1 (Phase B pattern)   [NOT CONFIGURED for prod cutover]
              ├─ Worker route *.&lt;parent&gt;/*                 [NOT CONFIGURED — no prod script]
              │       └─► gosme-site-delivery-production (?)   [NOT CONFIGURED]
              │               ├─ KV: production namespace      [NOT CONFIGURED]
              │               └─ R2: vividworks-site-releases-production [NOT CONFIGURED]
              │
Control plane ──► api.vividworks.my (vm100)                 [VERIFIED health only]
              ├─ APP_ENV production → parent_host default sites.vividworks.my [VERIFIED config file]
              ├─ R2/KV env                                      [NOT VERIFIED on host — no read]
              └─ site_releases / site_publications tables       [NOT VERIFIED — prod migration count 5 per ops doc]
              │
Metadata ──► Central PG vividworks_production_db             [VERIFIED ops doc — F1-only schema]
```

**Nota strategik:** Pasukan perlu **keputusan owner** sama ada “GOSME Production” bermaksud (A) meneruskan **`gosme.my`** sebagai zon pelanggan production dengan **resource CF berasingan** daripada staging, atau (B) production pelanggan pada **`sites.vividworks.my`** (default Laravel production) dengan Worker/route/zon berbeza. Repositori pada masa ini **campuraduk**: Worker `production` env masih `PARENT_HOST=gosme.my` dalam `wrangler.jsonc`, manakala Laravel `APP_ENV=production` default parent ialah `sites.vividworks.my`.

---

## 3. Inventori komponen

| Komponen | Staging (sasaran baseline) | Production | Bukti |
|----------|---------------------------|------------|--------|
| Worker script | `gosme-site-delivery-staging` | Tiada script `*-production` | CF API list scripts (2026-12-11) |
| Worker route | `*.gosme.my/*` | Tiada | CF API |
| R2 bucket | `vividworks-site-releases-staging` | `vividworks-site-releases-production` **tiada** | CF API list buckets; GET bucket production **error** |
| KV namespace | `vividworks-gosme-publish-staging` (`00c24917…`) | Tiada namespace production | CF API list namespaces |
| DNS `gosme.my` | `*.gosme.my` → `192.0.2.1` proxied | Sama rekod (tiada pemisahan staging/prod DNS) | CF API — **satu wildcard untuk satu zon** |
| Laravel API | `api-staging.vividworks.my` | `api.vividworks.my` **200** health | curl |
| PG DB | `vividworks_staging_db` (I1 + publish migrations per pilot docs) | `vividworks_production_db` **~5 migrations** | `CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md` |
| Persistent release disk | Coolify bind mount | **NOT VERIFIED** (vm100 layout) | — |

---

## 4. Jadual status audit (VERIFIED / NOT VERIFIED / NOT CONFIGURED / BLOCKED)

### A. Cloudflare Worker

| Item | Status | Evidence |
|------|--------|----------|
| Worker staging wujud + route `*.gosme.my/*` | **VERIFIED** | CF API: script `gosme-site-delivery-staging`, route id `9ee40c7e008c47c89e7c478c1f69841e` |
| Worker production wujud | **NOT CONFIGURED** | CF API: hanya satu script dalam senarai |
| Kod Worker support multi-env | **VERIFIED** | `wrangler.jsonc` env `staging` + `production`; kod sama `src/index.ts` |
| `wrangler.jsonc` production — R2 bucket name | **VERIFIED** (repo) | `vividworks-site-releases-production` |
| `wrangler.jsonc` production — KV binding | **NOT CONFIGURED** | Tiada `kv_namespaces` dalam env `production` |
| `wrangler.jsonc` production — routes | **NOT CONFIGURED** | Tiada `routes` dalam env `production` |
| `wrangler.jsonc` production — `PARENT_HOST` | **VERIFIED** (repo) | `gosme.my` (boleh konflik dengan Laravel prod default parent) |
| Production binding tidak pointer ke staging bucket | **VERIFIED** (repo intent) | Nama bucket berbeza dalam `wrangler.jsonc` |
| Production Worker deployed dengan binding betul | **NOT CONFIGURED** | Tiada script production di akaun |
| Staging Phase B masih OK selepas audit | **VERIFIED** | curl `spae2e-demo.gosme.my` + `X-Vividworks-Release-Id` |

### B. R2 storage

| Item | Status | Evidence |
|------|--------|----------|
| Bucket staging wujud | **VERIFIED** | CF API buckets list |
| Bucket production wujud | **NOT CONFIGURED** | CF API: bucket tidak dalam list; GET production bucket gagal |
| Laravel hantar ke bucket via config | **VERIFIED** | `CloudflarePublishDeliveryConfig::bucket()` ← `SITE_PUBLISH_R2_BUCKET` |
| Pemisahan staging/production dalam kod | **NOT CONFIGURED** | Satu set env vars; **tiada** `APP_ENV`-aware bucket dalam PHP — bergantung sepenuhnya pada env host |
| Default bucket dalam config = staging name | **VERIFIED** (risiko) | `site-publishing.php` default `vividworks-site-releases-staging` |
| Struktur object `releases/{uuid}/…` | **VERIFIED** | R2 list staging; `SiteReleaseR2Mirror` |
| Rollback = KV pointer only; R2 immutable | **VERIFIED** | Design + `SitePublicationActivator::rollbackToRelease` |
| Prosedur restore R2 / lifecycle delete | **NOT CONFIGURED** | Design: out of scope; tiada job padam R2 |

### C. KV namespace

| Item | Status | Evidence |
|------|--------|----------|
| KV staging wujud | **VERIFIED** | CF API |
| KV production wujud | **NOT CONFIGURED** | CF API |
| Format key `pub:{parent_host}:{slug}` | **VERIFIED** | `SitePublishKvIndex`, Worker `kvSlugKey` |
| Payload `release_id`, `output_sha256`, `updated_at` | **VERIFIED** | Staging KV sample dalam audit terdahulu; unit test |
| Sync dari Laravel pada publish/rollback/unpublish | **VERIFIED** | `SitePublicationActivator`, `SitePublishDeliveryCoordinator` |
| Pengasingan staging/production | **NOT CONFIGURED** | Satu `SITE_PUBLISH_KV_NAMESPACE_ID` per host — mesti berbeza nilai pada prod vs staging |
| Worker production bound ke KV production | **NOT CONFIGURED** | Tiada KV dalam wrangler production env |

### D. Laravel control plane

| Item | Status | Evidence |
|------|--------|----------|
| `SiteReleaseR2Mirror` | **VERIFIED** | Kod + unit test |
| `SitePublishKvIndex` | **VERIFIED** | Kod + unit test |
| `SitePublishDeliveryCoordinator` | **VERIFIED** | best-effort; `strict` flags |
| `config/site-publishing.php` | **VERIFIED** | env-driven R2/KV |
| `parent_host` staging vs production | **VERIFIED** | `gosme.my` vs `sites.vividworks.my` via `APP_ENV` |
| Production API mempunyai env R2/KV | **NOT VERIFIED** | Tiada akses baca selamat vm100 `.env` dalam audit ini |
| Production API `SITE_PUBLISH_R2_ENABLED` | **NOT VERIFIED** | Default `false` dalam config |
| Idempotency R2 PUT per release id | **VERIFIED** | Keys include `release_id`; re-mirror overwrites same prefix |
| Kegagalan R2/KV tidak rollback disk publish | **VERIFIED** | Coordinator catch + log; strict optional |
| Staging/production isolate tanpa ubah flow | **VERIFIED** (conditionally) | **Ya** jika env vars berbeza per host; **Tidak** jika prod copy staging env |

### E. Database

| Item | Status | Evidence |
|------|--------|----------|
| Model `SiteRelease`, `SitePublication` | **VERIFIED** | `laravel/app/Models/*` |
| Jadual + FK `active_release_id` | **VERIFIED** | migrations `2026_12_11_160000`, `2026_12_11_170000` |
| Unique `(parent_host, slug)` | **VERIFIED** | migration |
| Active release = `site_publications.active_release_id` | **VERIFIED** | model + activator |
| Central PG canonical | **VERIFIED** | `AGENTS.md`, post-4M ops |
| Staging DB ada jadual publish | **VERIFIED** (doc) | OPS-PILOT / HOST-SUBDOMAIN reports |
| Production DB ada jadual publish | **NOT VERIFIED** | Prod **5** migrations documented vs **12** staging (2026-12-07 spot check) — publish migrations **kemungkinan belum** |
| Risiko DB ≠ KV | **VERIFIED** (risiko) | Worker hanya baca KV; Laravel autoritatif pada PG — drift jika sync gagal (non-strict) |

### F. Hosting & operasi

| Item | Status | Evidence |
|------|--------|----------|
| Laravel production host | **VERIFIED** | `api.vividworks.my` health 200 `storage: postgres` |
| Laravel staging bergantungan Coolify | **VERIFIED** | Audit terdahulu |
| Production persistent storage untuk releases | **NOT VERIFIED** | vm100 tidak diaudit SSH |
| Logging `site_publish.r2_mirror_failed` / `kv_sync_failed` | **VERIFIED** | Coordinator |
| Alerting publish pipeline | **NOT CONFIGURED** | OPS-PILOT G-ALERT |
| Pemulihan Worker/R2 gagal | **PARTIAL** | Phase A rollback doc; production runbook **NOT CONFIGURED** |
| Backup host release path production | **NOT VERIFIED** | Staging doc sahaja |
| Hub Restic PG backup | **VERIFIED** (ops) | post-4M ops baseline |

---

## 5. Peta kod & konfigurasi

| Laluan | Peranan |
|--------|---------|
| `workers/gosme-site-delivery/src/index.ts` | Edge GET: Host → KV → R2 |
| `workers/gosme-site-delivery/wrangler.jsonc` | staging **live** routes; production **partial** |
| `laravel/config/site-publishing.php` | parent hosts, R2/KV env |
| `laravel/app/Support/SitePublish/Cloudflare/*.php` | Mirror + KV API client |
| `laravel/app/Support/SitePublish/SitePublicationActivator.php` | publish / rollback / unpublish + sync |
| `laravel/app/Support/SiteRender/SiteReleasePublisher.php` | mirror selepas release created |
| `laravel/database/migrations/2026_12_11_*_site_*.php` | schema publish |
| `docs/operations/GOSME-PHASE-B-CUTOVER-2026-12-11.md` | Staging cutover & rollback Phase A |
| `docs/operations/PUB-R2-WORKER-1-DESIGN-2026-12-11.md` | Design + gate asal |

**Env vars (nama sahaja — nilai tidak diaudit):**

`SITE_PUBLISH_R2_ENABLED`, `SITE_PUBLISH_R2_BUCKET`, `SITE_PUBLISH_R2_STRICT`, `SITE_PUBLISH_KV_NAMESPACE_ID`, `SITE_PUBLISH_KV_STRICT`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `SITE_PUBLISH_PARENT_HOST`, `SITE_PUBLISH_PARENT_HOST_STAGING`, `SITE_PUBLISH_PARENT_HOST_PRODUCTION`, `APP_ENV`.

**Cursor Cloud agent:** `CLOUDFLARE_*` didapati **tersedia** dalam environment agent (audit Cloudflare API berjaya); **bukan** bukti production Laravel env.

---

## 6. Perbezaan utama Staging vs Production

| Aspek | Staging | Production (semasa / dijangka) |
|-------|---------|--------------------------------|
| Browse delivery | Worker staging + R2 staging + KV staging | **Tiada** edge path |
| Zon DNS pelanggan | `gosme.my` wildcard Phase B | Default Laravel: `sites.vividworks.my` — **zon CF tidak disahkan** |
| API | Coolify preview VPS | vm100 `api.vividworks.my` |
| DB migrations | Publish tables migrated (pilot) | **Kemungkinan tiada** publish tables |
| R2/KV env | Documented on Coolify staging | **Unknown**; default bucket name dalam kod = staging |
| Worker `PARENT_HOST` | `gosme.my` | wrangler production: `gosme.my` (belum deploy) |
| Insiden rollback | Doc Phase A/B dalam cutover staging | **Tiada** production go-live / rollback doc |

---

## 7. Blocker sebelum production

1. **Keputusan produk:** parent host production (`gosme.my` vs `sites.vividworks.my`) dan sama ada staging kekal pada `gosme.my` atau dipisahkan.
2. **Cloudflare:** cipta R2 `vividworks-site-releases-production`, KV production, deploy Worker production dengan **KV + R2 + routes** — **jangan** guna resource staging.
3. **DNS / routing:** rancang wildcard Phase B untuk zon production; elak route Worker production tumpang ke bucket staging.
4. **Laravel production:** deploy kod publish + **`php artisan migrate --force`** pada `vividworks_production_db` dengan **backup hub** dan **gate owner** (selari I1-A6 disiplin).
5. **Env production:** set bucket/KV/parent_host/production flags; pertimbang `SITE_PUBLISH_R2_STRICT=true` / `SITE_PUBLISH_KV_STRICT=true` selepas ujian.
6. **Storage vm100:** persistent volume atau strategi disk untuk `releases/` (mirror R2 tidak ganti keperluan render pada disk semasa publish).
7. **Pemisahan data:** larangan absolute: production API **must not** point ke staging bucket/KV (default config name adalah staging bucket).
8. **Owner gates:** I1-A6 / pilot docs mengecualikan production publish & Worker — **gate eksplisit baru** diperlukan untuk GOSME production.
9. **Observability:** alerting untuk gagal mirror/KV (OPS-PILOT G-ALERT belum mula).

---

## 8. Risiko operasi & pemulihan

| Risiko | Kesan | Mitigasi yang dicadangkan |
|--------|--------|---------------------------|
| Salah bucket/KV pada prod | Pelanggan prod baca/tulis data staging | Env review + strict mode + checklist deploy |
| KV drift (non-strict) | URL tunjuk release lama | Monitor log; strict on prod; repair `syncIfEnabled` |
| Tiada R2 backup formal | Kehilangan object | Restic PG ≠ R2; lifecycle/backup bucket policy |
| Worker tunggal pada `gosme.my` | Tidak boleh “staging worker” dan “prod worker” pada route sama tanpa split zon atau hostname | Dedicated prod zone atau hostname convention |
| Prod DB tanpa jadual publish | 500 pada publish API | `migrate:status` pada vm100 sebelum enable |
| Rollback Phase B | Perlu DNS + route doc | Salin pola `GOSME-PHASE-B-CUTOVER` untuk production |

---

## 9. Cadangan urutan pelaksanaan (implementation — **bukan dilakukan dalam audit ini**)

1. Owner sign-off: scope production parent zone + isolation model.
2. Cipta CF resources production (R2, KV, Worker script name, token scope).
3. Lengkapkan `wrangler.jsonc` production (`kv_namespaces`, `routes`, `name` / service suffix production).
4. Deploy Worker production ke **account** tanpa mengganggu route staging (jika zon sama, **waspada**: satu route `*.gosme.my/*` hanya boleh satu script — pemisahan mungkin memerlukan zon/subdomain berbeza atau Worker tunggal dengan routing dalaman — **keputusan reka bentuk**).
5. Hub backup → migrate production DB (publish tables) → deploy Laravel artefak terkini ke vm100.
6. Set production env (R2/KV/parent_host); kekal `R2_ENABLED=false` sehingga smoke mirror OK.
7. Smoke: publish ujian → objects dalam bucket production → KV → curl URL production.
8. Uji rollback/unpublish pada production namespace.
9. Phase B DNS untuk zon production (jika berasingan) atau cutover berfasa.
10. Enable strict + monitoring.

**Nota reka bentuk kritikal:** Pada zon **`gosme.my` semasa**, route `*.gosme.my/*` sudah mengikat **staging** Worker. Production “pada gosme.my yang sama” **tidak boleh** menambah Worker production kedua pada pola route yang sama tanpa menggantikan script atau memecah zon. Ini **BLOCKER reka bentuk** untuk “prod + staging pada gosme.my serentak”.

---

## 10. Production go-live checklist (untuk owner / ops)

- [ ] Keputusan bertulis: parent host + zon DNS production
- [ ] R2 bucket production wujud dan kos/billing OK
- [ ] KV namespace production wujud
- [ ] Worker production deployed; bindings disahkan (bukan staging IDs)
- [ ] Route + DNS Phase B production documented
- [ ] Hub DB backup sebelum migrate
- [ ] `site_releases` / `site_publications` pada `vividworks_production_db`
- [ ] vm100 env: bucket, KV id, parent_host, `SITE_PUBLISH_R2_ENABLED`
- [ ] Persistent disk / backup strategy untuk release files pada vm100
- [ ] E2E: publish → browse → rollback → unpublish pada **production** resources
- [ ] Strict mode policy untuk production
- [ ] Rollback runbook tested
- [ ] Tiada token/secret dalam repo

---

## 11. Rollback plan (production — rancangan)

1. **Edge:** alih route Worker ke script terdahulu atau tukar DNS wildcard ke origin Laravel (Fasa A) — **hanya** jika origin masih dikonfigurasi.
2. **Laravel:** `active_release_id` kekal autoritatif pada PG; rollback API kekal sah.
3. **KV:** `syncIfEnabled` atau restore key dari backup operasi.
4. **R2:** objects kekal; rollback = pointer KV sahaja.
5. **DB migrate rollback:** restore hub dump — **owner decision** (selari I1-A6 rollback).

Staging rollback: kekal merujuk `GOSME-PHASE-B-CUTOVER-2026-12-11.md` — **jangan** ubah semasa production bring-up tanpa window maintenance.

---

## 12. Keputusan memerlukan kelulusan owner

| # | Keputusan |
|---|-----------|
| O1 | Adakah production customer sites pada **`gosme.my`**, **`sites.vividworks.my`**, atau kedua-duanya? |
| O2 | Bagaimana **mengasingkan** staging pilot (live sekarang) daripada production pada DNS/Worker (zon berasingan vs cutover staging → prod)? |
| O3 | Bila **`migrate`** publish tables pada `vividworks_production_db` relatif kepada I1/A6 dan backup hub? |
| O4 | Polisi **`SITE_PUBLISH_R2_STRICT` / `SITE_PUBLISH_KV_STRICT`** pada production? |
| O5 | Sama ada **`gosme.my` wildcard** kini dianggap **production** atau masih **staging pilot** walaupun trafik sebenar? |
| O6 | RTO / siapa boleh jalankan rollback edge + DB (OPS-PILOT G-RTO belum ditetapkan). |
| O7 | Alerting / on-call untuk gagal mirror (G-ALERT). |

---

## 13. Methods & limitations

- **Cloudflare:** read-only API via agent credentials (`workers`, `r2/buckets`, `kv/namespaces`, `dns_records`, zone `f9398de8615fb996429ce98c96a91e49`).
- **HTTP:** read-only `curl` health/browse staging + production health.
- **Repository:** static review `main` at audit time.
- **Tidak dilakukan:** SSH vm100/Coolify, `migrate`, `wrangler deploy`, sunting DNS, baca nilai secret production.

---

## 14. Acceptance criteria (task)

| Kriteria | Met? |
|----------|------|
| Semua komponen utama diperiksa | **Ya** |
| Status ada bukti atau label NOT VERIFIED | **Ya** |
| Tiada perubahan staging | **Ya** (curl staging OK) |
| Tiada deploy/migrate | **Ya** |
| Laporan di path ditetapkan | **Ya** |
| Ringkasan blocker untuk owner | **Ya** (§1, §7, §12) |

---

**Audit prepared by:** Cursor Cloud Agent (read-only)  
**Next step:** Tunggu kelulusan owner — **no implementation** until instructed.