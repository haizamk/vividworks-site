# Handoff untuk ChatGPT (Guru) — Central PostgreSQL: dokumentasi → migrasi → backup

**Tarikh (UTC):** 2026-12-05  
**Untuk:** Khairul (salin blok **「Arahan untuk ChatGPT」** di §8 jika perlu)  
**Repo dokumentasi:** `khairul-haizam/vividworks-site` (Origin / Cursor); GitHub mirror `haizamk/vividworks-site`  
**Jangan tampal nilai secret dalam chat.** Hanya nama pemboleh ubah, host, dan hasil ujian.

---

## 1. Ringkasan eksekutif (keadaan hari ini)

| Bidang | Keadaan |
|--------|---------|
| **Central PG hub** | OVH `vps-7e8bbcdf`, PostgreSQL **18.6**, WireGuard `10.77.0.1` |
| **Production API** | `https://api.vividworks.my` → DB **`vividworks_production_db`** on hub (cutover **4L**, 4 Dis 2026) |
| **Staging API** | `https://api-staging.vividworks.my` → DB **`vividworks_staging_db`** on hub (cutover **4N**, 4 Dis 2026) |
| **Supabase** | Projek staging + production **masih wujud** untuk **rollback** dalam tetingkap paralel **4M** — **jangan decommission** tanpa sign-off |
| **Backup utama (B2)** | **Restic** → OVH Object Storage bucket **`OVH_S3_BUCKET`** (region **sgp**); hub `backup.env` + timer **aktif** (5 Dis 2026 petang MYT) |
| **Dokumentasi Phase 4 live** | **Merged** ke `main` (PR **#21**, Dis 2026) — log pelaksanaan + handoff OVH |
| **Dokumentasi Phase 1–3** | Sudah di **`main`** (merge PR #18, Dis 2026) |

---

## 2. Kronologi kerja (mula database → backup)

### 2.1 Perancangan & audit (belum sentuh production)

| Fasa | Tarikh (UTC) | Apa yang dibuat | Fail rujukan (`main`) |
|------|----------------|-----------------|------------------------|
| Baseline | 3 Dec 2026 | Audit fakta VPS Central PG (PG 18, localhost-only, belum app connectivity) | `docs/infrastructure/CENTRAL-POSTGRESQL-BASELINE-AUDIT-2026-12-03.md` |
| Phase 1 | 3 Dec 2026 | Inventori Supabase staging/production, saiz data, migrasi Laravel | `CENTRAL-POSTGRESQL-MIGRATION-DISCOVERY-REPORT-2026-12-03.md` |
| Phase 2 | 3 Dec 2026 | Pelan schema, connectivity, backup off-host | `CENTRAL-POSTGRESQL-MIGRATION-PHASE-2-PLAN-2026-12-03.md` |
| Phase 3a | 3 Dec 2026 | Spesifikasi WireGuard hub-and-spoke | `CENTRAL-POSTGRESQL-PHASE-3-WIREGUARD-CONNECTIVITY-SPEC-2026-12-03.md` |
| Phase 3b | 3 Dec 2026 | Runbook dry-run staging 17 langkah (**prosedur sahaja**, tidak dilaksana sebagai fasa berasingan) | `CENTRAL-POSTGRESQL-STAGING-DRY-RUN-RUNBOOK-2026-12-03.md` |

### 2.2 Pelaksanaan infrastruktur & migrasi (live, 3–5 Dec 2026)

Direkod terperinci dalam **`CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md`** (branch PR #19). Ringkasan:

| Sub-fasa | Status | Bukti ringkas |
|----------|--------|----------------|
| **4A** Readiness | Selesai | SSH hub, staging Coolify VPS, vm100, PVE |
| **4B** WireGuard | Selesai | Hub `10.77.0.1`; staging spoke `10.77.0.2`; production vm100 `10.77.0.3` |
| **4C** DB + roles | Selesai | `vividworks_staging_db`, `vividworks_production_db`, roles app + migration |
| **4D** Backup sementara | Selesai | Dump Supabase staging → hub, gpg, Google Drive; restore drill PG 18 |
| **4E–4G** Staging dry-run path | Selesai | Data ke Central PG; ujian container terasing; acceptance |
| **4H–4K** Production prep + F1 acceptance | Selesai | Prod dump ke hub; ujian loopback vm100 |
| **4L** Production cutover | Selesai | `api.vividworks.my` → Central PG; `.env.supabase-backup-*` disimpan |
| **4N** Staging cutover | Selesai | Coolify staging → Central PG; test container dibuang |
| **4M** Parallel window | **Minimum selesai** (hari 0–7 + post-A6); hari 8+ mingguan pilihan | Monitor log; Supabase untuk rollback |

### 2.3 Backup OVH (B2) — kemajuan 5 Dec 2026

| Langkah | Status |
|---------|--------|
| Seni bina Restic + skrip hub | Dokumen + unit systemd dalam PR #19 |
| Cursor secrets `OVH_S3_*` + `RESTIC_PASSWORD` | Diisi Khairul (laptop); bucket **`OVH_S3_BUCKET`**, endpoint `https://s3.sgp.io.cloud.ovh.net`, region `sgp` |
| `/etc/central-pg-backup/backup.env` pada hub | Dikemas kini (ganti placeholder `CHANGE_ME`); selari Cursor |
| `restic init` + backup manual | Repo `…/${OVH_S3_BUCKET}/restic/central-pg-hub`; snapshot postgres + config |
| `vividworks-ovh-restic-backup.timer` | **Enabled**; jadual harian |

**Nota operasi:** `RESTIC_REPOSITORY` menggunakan path `s3:<endpoint>/<bucket>/restic/central-pg-hub` (tanpa slash hujung pada endpoint dalam fail hub).

---

## 3. Host & API (identifier sahaja)

| Peranan | Host / URL |
|---------|------------|
| Central PG hub | `vps-7e8bbcdf` (IPv4 dalam secret `CURSOR_CENTRAL_PG_SSH_HOST`) |
| Staging Laravel (Coolify) | `vps-eaf0f2c8` / `51.79.159.241` — `VIVIDPREVIEW_SSH_USER` + `VIVIDPREVIEW_SSH_KEY` (sama user seperti preview-deploy; **bukan** `coolify@`) |
| Production Laravel | `vividworks-vm100` (SSH `CURSOR_VM100_*`) |
| Supabase staging ref | `tnvjesekmmnvbfevlwmd` |
| Supabase production ref | `ihjmwiytiqajejnnvroi` |
| Health | `api.vividworks.my/api/health`, `api-staging.vividworks.my/api/health` |

---

## 4. Secret & automation (nama sahaja)

**Cloud Agent environment** `khairul-haizam/vividworks-site` (id `ca5115ab-d05a-11f1-89ee-7aa6f0729b11`):

- SSH: `CURSOR_CENTRAL_PG_SSH_*`, `CURSOR_VM100_SSH_*`, `CURSOR_PVE_SSH_*`, `VIVIDPREVIEW_SSH_KEY`, **`VIVIDPREVIEW_SSH_USER`** (env var, sama seperti `preview-deploy.yml`)
- Postgres staging (automation): **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD`** (canonical; lihat `A4.45`)
- OVH backup: `OVH_S3_ACCESS_KEY`, `OVH_S3_SECRET_KEY`, `OVH_S3_BUCKET`, `OVH_S3_ENDPOINT`, `OVH_S3_REGION`, `RESTIC_PASSWORD`
- Lain: `GITHUB_TOKEN`, `N8N_API_KEY`, `VIVIDWORKS_BACKUP_GPG_PASSPHRASE`

**Tindakan housekeeping:** unbind `SUPABASE_*` — **selesai** 7 Dec 2026 (Personal secrets: tiada `SUPABASE_*`; `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` ada). Rujuk [CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md](./CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-07.md).

**GitHub:** Token patut akaun **`haizamk`** untuk `haizamk/vividworks-site`; Origin kekal di `khairul-haizam/vividworks-site` pada Cursor.

Rujukan tambahan (branch PR #20): `docs/operations/CHATGPT-HANDOFF-OVH-GITHUB-SECRETS-2026-12-05.md` (OVH troubleshooting pra-rotate).

---

## 5. Rollback (jika production/staging rosak)

| Lalu lintas | Script / fail |
|-------------|----------------|
| Production vm100 | `docs/infrastructure/scripts/vm100-rollback-centralpg-to-supabase.sh` + `.env.supabase-backup-*` |
| Staging Coolify | `docs/infrastructure/scripts/coolify-staging-rollback-centralpg-to-supabase.sh` |

---

## 6. Kerja tertangguh (untuk Guru & Khairul)

### 6.1 Infrastruktur / database

| # | Kerja | Keutamaan | Nota |
|---|--------|-----------|------|
| 1 | **4M parallel window** — hari 2–7 monitor + log | Tinggi | `CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md`; skrip `vm100-monitor-centralpg-production.sh` |
| 2 | **Merge PR #19** ke `main` | Tinggi | Satukan log Phase 4 + skrip backup dengan `main` |
| 3 | **Restic restore drill** dari bucket OVH | Sederhana | Skrip `vividworks-ovh-restic-restore-drill.sh` (non-prod path) |
| 4 | **Upload legacy** dump `pre-migration*` ke OVH (optional) | Rendah | Selepas B2 stabil |
| 5 | **Supabase decommission** | **Gated** | Selepas 4M sign-off + rollback tested (Phase 2 §7) |
| 6 | **I1/I2 production** | Gated | Identity Gate + `artisan migrate` pada vm100; production masih F1-centric |
| 7 | **I2** merge ke `haizamk/vividworks-platform` `main` | Gated | Appendix runbook migrasi |
| 8 | **Staging parallel window** (optional) | Rendah | Sama seperti 4M untuk staging Supabase |
| 9 | **`environment.json` install** | Sederhana | Tambah `restic` + `python3-boto3` untuk agent semak backup |
| 10 | **Cursor unbind** `SUPABASE_*` | ✅ Done | Personal secrets tiada duplicate |
| 11 | **Merge PR #20** (handoff OVH lama + checklist) | Rendah | Kemas kini status post-B2 dalam fail itu |

### 6.2 Produk / gates (luar cutover DB tetapi berkaitan)

| # | Kerja |
|---|--------|
| 12 | Gate 5 / I0–I1 dokumentasi & production I1 API (belum authorize sepenuhnya) |
| 13 | GitHub mirror `haizamk/vividworks-site` drift vs Origin (lihat user store dual-repo) |
| 14 | Marketing MKT go-live / Resend production (PR lain) |

---

## 7. Senarai semak “hijau” selepas cutover + backup (tick tanpa paste secret)

1. `GET api.vividworks.my/api/health` → 200, `storage: postgres`
2. `GET api-staging.vividworks.my/api/health` → 200
3. vm100 `db:show` → host `10.77.0.1`, DB `vividworks_production_db`
4. Staging container `inet_server_addr()` → `10.77.0.1`
5. WireGuard handshake < few min on hub + spokes
6. Hub `vividworks-ovh-restic-backup.timer` enabled
7. Manual `systemctl start vividworks-ovh-restic-backup.service` → `Result=success`
8. `restic snapshots` on hub (sudo + sourced `backup.env`) → senarai snapshot
9. Supabase backup `.env` masih ada di vm100
10. Tiada rancangan decommission Supabase sebelum 4M selesai

---

## 8. Blok salin-tampal: Arahan untuk ChatGPT

```text
Konteks: VividWorks Laravel API (staging + production) sudah di-cutover ke Central PostgreSQL 18 pada OVH hub vps-7e8bbcdf (WireGuard 10.77.0.x). Supabase masih ada untuk rollback (4M parallel window). Backup utama: Restic ke OVH (`OVH_S3_BUCKET` (sgp). Dokumentasi Phase 1–3 pada main; Phase 4 execution log pada PR #19 branch cursor/central-postgresql-phase-4b-b7ab.

Fail wajib baca:
- docs/operations/CHATGPT-HANDOFF-CENTRAL-POSTGRESQL-DATABASE-TO-BACKUP-2026-12-05.md (fail ini)
- docs/infrastructure/CENTRAL-POSTGRESQL-PHASE-4-EXECUTION-LOG.md (selepas merge PR #19)
- docs/infrastructure/CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md
- docs/infrastructure/CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md

Tugas anda untuk Khairul:
1. Susun prioriti kerja tertangguh §6 — fokus 4M monitoring dan bila selamat merge PR #19.
2. Terangkan kriteria sign-off 4M sebelum Supabase production decommission.
3. Cadangkan runbook restore drill Restic dari OVH (tanpa minta password dalam chat).
4. Bezakan rollback production (vm100) vs staging (Coolify) scripts.
5. Ingatkan: I1/I2 pada production belum live; F1 schema sahaja pada production Central PG.

Jangan minta nilai password/API key dalam chat.
```

---

**Prepared by:** Cursor Cloud Agent (2026-12-05) — dokumentasi + ujian operasi; tiada rotate Supabase atau decommission dalam skop fail ini.