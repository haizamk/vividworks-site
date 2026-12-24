# GOSME D2 — DEMO SUBDOMAIN RETIREMENT & PROJECT DATA RESET REPORT

- **Tarikh Pelaksanaan:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Starting Commit:** `afba956` (`docs(audit): add OD-04 owner decision and hostname disposition matrix`)
- **Rujukan:** `docs/audits/GOSME-D2-OWNER-DECISION-AND-HOSTNAME-DISPOSITION-MATRIX-OD-04.md`
- **Kebenaran:** Owner Authorization — Demo Subdomain Retirement & Project Data Reset
- **Status Akhir:** **`DEMO SUBDOMAINS RETIRED — PROJECT DATA RESET — USERNAMES PRESERVED`**

---

## 1. Ringkasan Eksekutif

Semua **8 entri KV demo** (5 produksi + 3 staging), **78 objek R2 `releases/*`** (66 produksi + 12 staging), dan keseluruhan **data projek / generation / publication / release demo** dalam `vividworks_production_db` dan `vividworks_staging_db` telah berjaya dibersihkan secara terkawal mengikut Fasa A (Backup) → Fasa B (Transactional Dry Run) → Fasa C (Execution & Validation).

**Semua akaun pengguna, username, identiti login, kata laluan, keahlian tenant, langganan, dan token akses kekal 100% tidak disentuh** — disahkan melalui padanan tepat `md5` checksum identiti pengguna sebelum dan selepas reset.

---

## 2. Subdomain Demo yang Berjaya Ditamatkan (HTTP Validation)

| # | Hostname | Persekitaran | HTTP Sebelum | HTTP Selepas | Status |
|---|---|---|---|---|---|
| 1 | `ayamkhairul.gosme.my` | Production KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 2 | `ayamsegar.gosme.my` | Production KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 3 | `vividworks.gosme.my` | Production KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 4 | `prod-a6-test.gosme.my` | Production KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 5 | `prod-i12-gate-20261214t124016z.gosme.my` | Production KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 6 | `demo-spae2e-demo.gosme.my` | Staging KV | `HTTP/2 200` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 7 | `spae2e-demo.gosme.my` | Staging KV (orphan) | `HTTP/2 404` | **`HTTP/2 404`** (`application/json`) | **RETIRED** |
| 8 | `staging.gosme.my` (`pub:staging.gosme.my:spae2e-demo`) | Staging KV (orphan) | Tiada laluan aktif | Kunci KV dipadam | **RETIRED** |

*(Domain utama `https://gosme.my/`, `https://app.gosme.my/`, `https://www.gosme.my/`, dan Worker route teras `*.gosme.my/*` & `app.gosme.my/*` tidak disentuh.)*

---

## 3. Senarai Cloudflare KV Keys yang Dibersihkan

### Production KV — `SLUG_INDEX` (`7b71affcbee8403d8fb2bcd7f6ff9985`)
1. `pub:gosme.my:ayamkhairul` — **DELETED**
2. `pub:gosme.my:ayamsegar` — **DELETED**
3. `pub:gosme.my:vividworks` — **DELETED**
4. `pub:gosme.my:prod-a6-test` — **DELETED**
5. `pub:gosme.my:prod-i12-gate-20261214t124016z` — **DELETED**
- **Baki kunci KV `SLUG_INDEX`:** **`0`**

### Staging KV — `SLUG_INDEX_STAGING` (`00c24917ab1b43f987238912683a16ab`)
1. `pub:gosme.my:demo-spae2e-demo` — **DELETED**
2. `pub:gosme.my:spae2e-demo` — **DELETED**
3. `pub:staging.gosme.my:spae2e-demo` — **DELETED**
- **Baki kunci KV `SLUG_INDEX_STAGING`:** **`0`**

---

## 4. Objek Cloudflare R2 yang Dipadam & Dikekalkan

| Bucket R2 | Dipadam (`releases/*`) | Baki Objek | Nota |
|---|---:|---:|---|
| `vividworks-site-releases-production` | **`66`** objek (`22` prefix release) | **`1`** | `media-library/fnb/hero-1797770577719-9q2kvvkv.jpg` (`767,446` B) **sengaja dikekalkan** kerana ia aset kongsi *media library*, bukan objek `releases/*` demo. |
| `vividworks-site-releases-staging` | **`12`** objek (`4` prefix release) | **`0`** | Bersih sepenuhnya. |

---

## 5. Rekod Database yang Dibersihkan (Fasa B Dry Run → Fasa C Commit)

Urutan pemadaman selamat FK (dalam transaksi `BEGIN; ... COMMIT;`):
`UPDATE generations SET current_attempt_id = NULL` → `site_publications` → `site_releases` → `generation_reopens` → `generation_audit_events` → `generation_outbox` → `callback_inbox` → `generation_attempts` → `generation_contexts` → `generations` → `project_profiles` → `projects`.

| Jadual | Prod Sebelum | Prod Selepas | Dipadam (Prod) | Staging Sebelum | Staging Selepas | Dipadam (Staging) |
|---|---:|---:|---:|---:|---:|---:|
| `projects` | `1` | **`0`** | `1` | `71` | **`0`** | `71` |
| `project_profiles` | `0` | **`0`** | `0` | `0` | **`0`** | `0` |
| `site_publications` | `0` | **`0`** | `0` | `1` | **`0`** | `1` |
| `site_releases` | `0` | **`0`** | `0` | `4` | **`0`** | `4` |
| `generations` | `1` | **`0`** | `1` | `75` | **`0`** | `75` |
| `generation_attempts` | `1` | **`0`** | `1` | `78` | **`0`** | `78` |
| `generation_audit_events` | `3` | **`0`** | `3` | `333` | **`0`** | `333` |
| `generation_contexts` | `1` | **`0`** | `1` | `75` | **`0`** | `75` |
| `generation_outbox` | `1` | **`0`** | `1` | `77` | **`0`** | `77` |
| `generation_reopens` | `0` | **`0`** | `0` | `2` | **`0`** | `2` |
| `callback_inbox` | `0` | **`0`** | `0` | `42` | **`0`** | `42` |

---

## 6. Pengesahan Pengekalan Username & Identiti Login

| Jadual / Checksum | Prod Sebelum | Prod Selepas | Staging Sebelum | Staging Selepas | Status |
|---|---:|---:|---:|---:|---|
| `users` | `4` | **`4`** | `79` | **`79`** | **100% PRESERVED** |
| `users` MD5 (`id:name:email`) | `daf7aff78c406a050b4e6131cbcf9192` | **`daf7aff78c406a050b4e6131cbcf9192`** | `bb96aa9f1a37c74d46d8e53b7f963c52` | **`bb96aa9f1a37c74d46d8e53b7f963c52`** | **EXACT MATCH** |
| `tenants` | `3` | **`3`** | `34` | **`34`** | **100% PRESERVED** |
| `tenant_memberships` | `3` | **`3`** | `34` | **`34`** | **100% PRESERVED** |
| `subscriptions` | `3` | **`3`** | `37` | **`37`** | **100% PRESERVED** |
| `personal_access_tokens` | `20` | **`20`** | `136` | **`136`** | **100% PRESERVED** |

Tiada kata laluan, remember token, atau mekanisme authentication diubah.

---

## 7. Data yang Sengaja Dikekalkan & Sebab

1. **`media-library/fnb/hero-1797770577719-9q2kvvkv.jpg`** (R2 production, `767,446` B): aset kongsi *media library* (bukan release laman demo).
2. **`inquiries` (`2` baris dalam `vividworks_staging_db`)**: rekod borang pertanyaan umum (`name`, `email`, `business`, `plan`, `message`) tanpa foreign key kepada mana-mana `project`.
3. **Semua akaun `users`, `tenants`, `tenant_memberships`, `subscriptions`, `personal_access_tokens`, `platform_staff`, `billing_*`, `promotions`, dan `migrations`**: dipelihara mengikut arahan pemilik.

---

## 8. Keputusan 10-Point Validation Selepas Reset

| # | Kriteria Validasi | Keputusan | Bukti |
|---|---|---|---|
| 1 | Semua subdomain demo tidak lagi menyajikan laman lama | **PASS** | 7/7 hostname `HTTP/2 404` (`application/json`) |
| 2 | Tiada KV route demo tertinggal | **PASS** | `SLUG_INDEX = 0`, `SLUG_INDEX_STAGING = 0` |
| 3 | Tiada publication atau release demo aktif | **PASS** | `site_publications = 0`, `site_releases = 0` (prod & staging) |
| 4 | Tiada projek demo lama tertinggal dalam DB | **PASS** | `projects = 0`, `project_profiles = 0`, `generations = 0` (prod & staging) |
| 5 | Tiada orphan records disebabkan reset | **PASS** | Transaksi bersih dengan FK check lulus (semua jadual `generation_*` & `callback_inbox` = `0`) |
| 6 | Semua username asal masih wujud | **PASS** | `users`: `4`→`4` (prod), `79`→`79` (staging) |
| 7 | Semua identiti login pengguna masih dikekalkan | **PASS** | MD5 `id:name:email` tepat sama sebelum & selepas |
| 8 | Mekanisme login sedia ada masih utuh | **PASS** | `users`, `personal_access_tokens`, `tenants`, `tenant_memberships` 100% tidak diubah |
| 9 | Domain utama dan aplikasi GOSME masih berfungsi | **PASS** | `https://gosme.my/` (`200`), `https://app.gosme.my/` (`200`), `https://www.gosme.my/` (`301 → https://gosme.my/`) |
| 10 | Empat runtime controls kekal OFF | **PASS** | `scheduler_enabled=false`, `enforcement_enabled=false`, `bandwidth_enabled=false`, `bandwidth_source=none` |

---

## 9. Rujukan Backup & Pemulihan (Rollback)

- **PostgreSQL Production Dump (`ag-centralpg`):**
  `/tmp/gosme-reset-backup-20261224/vividworks_production_db.dump` (`166K`, chmod `600`, sha256: `e263bebdcaca2ede8e83692a56e8296246b5dc41b5e3680080cb3817ed66a03d`)
- **PostgreSQL Staging Dump (`ag-centralpg`):**
  `/tmp/gosme-reset-backup-20261224/vividworks_staging_db.dump` (`230K`, chmod `600`, sha256: `ebfea33eb561688ef234bb727aed5e848ffbe0c1846c1ce0b32168ce68162583`)
- **Cloudflare KV & R2 Release Inventory Snapshot:**
  `/home/haizamk/.gemini/antigravity/brain/be5de0af-73ce-4895-9998-ab923f4c2e8c/scratch/gosme-reset-backup-20261224/cf_kv_r2_snapshot.json` (`15K`, sha256: `3b390886d461164f5e356dc591181d249ebb185f39b3f14a1242c94c2c47d083`)
- **Nota pemulihan:** Database boleh dipulihkan dengan `pg_restore` daripada dump `.dump` di atas, dan kunci KV boleh ditulis semula daripada `cf_kv_r2_snapshot.json` jika diperlukan.

---

## 10. Branch, Commit & Had Operasi

- **Branch:** `redesign/gosme-dashboard-d2`
- **Fail diubah dalam repo:** Laporan ini sahaja (`docs/audits/GOSME-D2-DEMO-SUBDOMAIN-RETIREMENT-AND-PROJECT-RESET-REPORT.md`).
- **Tiada perubahan kod aplikasi**, **tiada sentuhan** pada 6 fail untracked sedia ada dalam `laravel/`, **tiada merge/push/deploy**.

---

**`DEMO SUBDOMAINS RETIRED — PROJECT DATA RESET — USERNAMES PRESERVED`**
