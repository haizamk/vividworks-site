# GOSME Phase K — Final Completion Report (K-Gate 1 → K-Gate 0 → Hardening F1–F7)

| Medan | Nilai |
|---|---|
| **Document ID** | `GOSME-PHASE-K-FINAL-COMPLETION-REPORT` |
| **Tarikh Pelaksanaan** | `2026-12-26T04:45:00Z` – `2026-12-26T05:02:00Z` UTC (`26 Disember 2026, 12:45 – 13:02 MYT`) |
| **Repository** | `haizamk/vividworks-site` |
| **Base Branch (Tidak Diubah)** | `redesign/gosme-admin-control-center` @ `0b9fc04314447892ca649f7ef820ca9bf12ef6ea` |
| **Working Branch (Tempatan)** | `hardening/gosme-phase-k` *(commit tempatan sahaja — rujuk §6 & output Git akhir)* |
| **Perubahan Skema / Migrasi DB** | **`0` migrasi** |
| **Status Deploy / Push / Merge** | **`NONE`** — tiada deployment produksi, tiada `git push`, tiada `git merge` |
| **Status Coolify & Hosting Langsung** | **`100% UNTOUCHED`** — tiada henti, mula semula, redeploy, edit env atau cleanup pada mana-mana sumber Coolify |

---

## 1. Status Penerusan K-Gate 1

- **Laporan Rujukan:** `GOSME_Phase_K_Gate_1_Final_Assessment_Report.pdf` & [GOSME-PHASE-K-GATE-1-FINAL-ASSESSMENT-REPORT.md](./GOSME-PHASE-K-GATE-1-FINAL-ASSESSMENT-REPORT.md).
- **Keputusan K-Gate 1:** **`READY` (`5/5 VERIFIED` — dengan kekangan perlindungan penuh `U-04`)**:
  - `U-01`: **`VERIFIED`** — arkib Nginx 14-hari produksi `ag-vm100` (`sudo zgrep`: `17/17` HTTP `404`, `0` HTTP `200`, `0` HTTP `401`).
  - `U-02`: **`VERIFIED`** — tangkapan skrin GitHub Secrets/Variables (`haizamk/vividworks-site`) + Cursor Cloud tidak aktif.
  - `U-03`: **`VERIFIED`** — pengesahan pemilik (Termius/Postman/skrip peribadi) + n8n/YAML/cron bersih.
  - `U-04`: **`VERIFIED`** — **Owner Protected, Retain As-Is**.
  - `U-05`: **`VERIFIED`** — `SEPARATE STORAGE` (data ujian sintetik; `0` prod DB).
- **Pemisahan `READY` vs Formal `APPROVED`:** Arahan induk pemilik bertarikh `2026-12-26` direkodkan sebagai **kebenaran penerusan** (*owner authorization to proceed*); tiada tandatangan `APPROVED` yang tidak diberikan pemilik direka dalam rekod.

---

## 2. Status Keputusan K-Gate 0

Rekod penuh: [GOSME-PHASE-K-GATE-0-OWNER-DECISION-REGISTER.md](./GOSME-PHASE-K-GATE-0-OWNER-DECISION-REGISTER.md).

| ID | Keputusan Pemilik | Status | Keselarasan Kod |
|---|---|---|---|
| **OQ-5** | Option A — tiada allowlist domain e-mel staf | **`RECORDED`** | **`ALIGNED`** |
| **OQ-6** | Option A — tangguh 2FA staf untuk MVP (utama: TTL/audit/rate limit) | **`RECORDED`** | **`ALIGNED`** (`F3`, `F4`, `F5`) |
| **OQ-7** | Soft deactivation sahaja (tiada hard delete) | **`RECORDED`** | **`ALIGNED`** |
| **OQ-9** | 12 bulan aktif → arkib disulitkan baca-sahaja; tiada purge automatik; DSAR manual | **`RECORDED`** | **`ALIGNED`** *(nota: menggantikan draf `7-year` 16 Dis tanpa mengubah fail sejarah)* |

---

## 3. Status Pelaksanaan Hardening `F1` – `F7`

| ID | Rujukan | Status | Perubahan Tepat & Reka Bentuk |
|---|---|---|---|
| **F1** | `K1-F1` / `K2-F3` | **`IMPLEMENTED & PASS`** | `EnsurePlatformStaff` menyuntik `PlatformStaffTokenService` dan menguatkuasakan `isPlatformAdminToken($token)` pada semua `PersonalAccessToken` sebenar (menolak token pelanggan `'api'` dan token palsu dengan HTTP `403`). Mengekalkan keserasian ujian `Sanctum::actingAs()` Mockery dalam `app()->environment('testing')` sahaja. |
| **F2** | `K1-F2` | **`VERIFIED & PASS`** | Pengesahan skop `?catalog=sandbox\|live` pada `PlatformAdminBillingController::updatePlanCatalog()` disahkan dengan matriks ujian positif & negatif penuh (`BILLING_ADMIN`, `ADMIN`, `SUPPORT`, `SUPER_ADMIN`, skop ditinggalkan → `live`, skop tidak sah → `422`, dan endpoint `grow-monthly`). |
| **F3** | `K1-F3` | **`IMPLEMENTED & PASS`** | Memisahkan limiter `platform-admin-login` (`PLATFORM_STAFF_LOGIN_REQUESTS_PER_MINUTE=6`, dikunci mengikut IP) daripada limiter `platform-admin` API staf (`PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=60`, dikunci mengikut user ID/IP) di `config/platform.php`, `AppServiceProvider.php` dan `routes/platform-admin.php`. Ujian mengesahkan `429` bebas antara login, API staf, dan IP kedua. |
| **F4** | `K1-F4` / `K2-F1` | **`IMPLEMENTED & PASS`** | Menambah `laravel/config/sanctum.php` dengan `expiration => null` secara lalai (supaya **token produksi & pelanggan sedia ada dengan `expires_at = null` tidak terbatal secara retroaktif**). `PlatformStaffTokenService::tokenExpiresAt()` mengenakan TTL **12 jam (`720` minit, `PLATFORM_STAFF_TOKEN_TTL_MINUTES`)** bagi setiap token baharu `platform-admin:*` dalam `PlatformAdminLoginController` + mengembalikan medan tambahan `expires_at`. Ujian membuktikan tamat tempoh `401`, re-auth `200`, dan token `expires_at = null` kekal sah. |
| **F5** | `K2-F2` | **`IMPLEMENTED & PASS`** | Menambah `recordStaffLoginSucceeded`, `recordStaffLoginFailed`, dan `recordStaffLogout` dalam `PlatformAuditRecorder` (tiada password/token disimpan; `request_id`, `ip_address`, `user_agent` direkod). Dipetakan ke modul `security` dalam `PlatformAuditRepository` (`platform_auth.login_failed` dalam `blockedActions()`); `PlatformAuditFilter::supportAllowlist()` dikekalkan **100% tidak diubah** (`SUPPORT` tidak nampak `platform_auth.*`). *Nota:* bagi `unknown_user` (tiada `users.id` untuk kolum `actor_user_id NOT NULL`), kegagalan direkod melalui `Log::warning('platform_auth.login_failed', ...)` dengan `email_sha256` (tanpa password/migrasi DB). |
| **F6** | `K4-F1` | **`IMPLEMENTED & PASS`** | Menambah `App\Support\CsvFormulaNeutralizer` dan membalut kesemua 7 kolum dalam `PlatformAdminInquiriesController::export()` bagi meneutralkan awalan formula `=`, `+`, `-`, `@`, `\t`, `\r` dan ` =` dengan tanda `'`. Nilai biasa dikekalkan tanpa ubahan. |
| **F7** | `K1-F5` | **`IMPLEMENTED & PASS`** | Audit read-only topologi proksi sebenar mengesahkan: `ag-vm100` `vividworks-api-docker_default` = **`172.18.0.0/16`** (gw `172.18.0.1`), `ag-coolify` `coolify` = **`10.0.1.0/24`** (Traefik `10.0.1.6`). Menambah `App\Support\TrustedProxyConfig` (menolak wildcard `*`/`**`, fail-closed ke `['127.0.0.1']`) dan mengemas kini `bootstrap/app.php` `trustProxies()`. Ujian membuktikan `X-Forwarded-For` diterima daripada `172.18.0.1` & `10.0.1.6` sahaja, dan diabaikan daripada IP tidak dipercayai. |

---

## 4. Keputusan Ujian & Quality Gates (Exact Counts)

*(PHPUnit dijalankan secara terasing di hos build `ag-vm101` `/tmp/phase-k-test` menggunakan PHP `8.3.6` + SQLite `:memory:` dan dibersihkan selepas ujian — **tiada** akses/beban pada Coolify atau DB kongsi.)*

| Suite / Semakan | Persekitaran | Keputusan | Angka Tepat |
|---|---|---|---|
| **Targeted Phase K Hardening (`PhaseKHardeningHelpersTest` + `PlatformPhaseKHardeningTest`)** | `ag-vm101` PHP `8.3.6` | **`PASS`** | **`11 / 11` (`95` assertions)** |
| **Full Platform Suite (`tests/Unit/Platform` + `tests/Feature/Platform`)** | `ag-vm101` PHP `8.3.6` | **`PASS`** | **`183 / 183` (`1,112` assertions)** |
| **Reserved Subdomains Parity (`ReservedSubdomainsParityTest`)** | `ag-vm101` PHP `8.3.6` *(selepas menyertakan `shared/`)* | **`PASS`** | **`1 / 1` (`16` assertions)** |
| **Full Laravel Suite (`./vendor/bin/phpunit`)** | `ag-vm101` PHP `8.3.6` | **`PASS (Platform/Domain)` / `5 PRE-EXISTING FAILURES (I1 Auth)`** | `472` tests, `2,530` assertions, `28` skipped, `6` failures dalam larian pertama (`1` selesai `PASS` selepas `shared/` disalin → **`5` baki gagal di luar skop F1–F7**: `I1IdentityTest`, `I1PasswordResetTest` ×3, `I1EmailNormalizationTest` — kesemuanya `NotificationFake` pada `VerifyEmail`/`ResetPassword`, tidak berkait dengan F1–F7; disiasat tanpa mengubah kod luar skop) |
| **Admin SPA Vitest (`npx vitest run --maxWorkers=2 --testTimeout=15000`)** | Mesin tempatan | **`PASS`** | **`96 / 96` (`22 / 22` files)** *(larian pertama selari mengalami timeout CPU pada `StaffPage`/`UsersPage`; lulus penuh `22/22` bila dijalankan tanpa contention)* |
| **Admin SPA Typecheck (`npm run typecheck`)** | Mesin tempatan | **`PASS (0 new)`** | `0` ralat baharu; `2` ralat legasi pra-wujud (`src/lib/platformRoleMatrixCanonical.test.ts` baris 11–12) |
| **Admin SPA Production Build (`npx vite build`)** | Mesin tempatan | **`PASS`** | Built in **`5.85s`** (`2,277` modules, `dist/assets/index-BvrKRzyK.js` `668.67 kB`) |

---

## 5. Senarai Fail Berubah & Baharu (`hardening/gosme-phase-k` vs `0b9fc04`)

**Fail Kod & Konfigurasi Diubah (12 fail):**
- `laravel/app/Http/Middleware/EnsurePlatformStaff.php` (F1)
- `laravel/config/platform.php` (F3, F4, F7)
- `laravel/app/Providers/AppServiceProvider.php` (F3)
- `laravel/routes/platform-admin.php` (F3)
- `laravel/app/Services/Platform/PlatformStaffTokenService.php` (F4)
- `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminLoginController.php` (F4, F5)
- `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminLogoutController.php` (F5)
- `laravel/app/Services/Platform/PlatformAuditRecorder.php` (F5)
- `laravel/app/Services/Platform/PlatformAuditRepository.php` (F5)
- `laravel/app/Http/Controllers/Api/Platform/Admin/PlatformAdminInquiriesController.php` (F6)
- `laravel/bootstrap/app.php` (F7)
- `laravel/.env.example` (dokumentasi pemboleh ubah F3/F4/F7 sahaja)

**Fail Kod, Konfigurasi & Ujian Baharu (5 fail):**
- `laravel/config/sanctum.php` (F4)
- `laravel/app/Support/CsvFormulaNeutralizer.php` (F6)
- `laravel/app/Support/TrustedProxyConfig.php` (F7)
- `laravel/tests/Unit/Platform/PhaseKHardeningHelpersTest.php` (F6, F7 unit)
- `laravel/tests/Feature/Platform/PlatformPhaseKHardeningTest.php` (F1–F7 feature)

**Fail Dokumentasi Baharu (2 fail):**
- `docs/audits/GOSME-PHASE-K-GATE-0-OWNER-DECISION-REGISTER.md`
- `docs/audits/GOSME-PHASE-K-FINAL-COMPLETION-REPORT.md`

---

## 6. Branch & HEAD

- **Base Branch (Tidak Berubah):** `redesign/gosme-admin-control-center` @ `0b9fc04314447892ca649f7ef820ca9bf12ef6ea`
- **Working Branch:** `hardening/gosme-phase-k` (commit tempatan baharu dicipta selepas laporan ini dimuktamadkan — semak `git rev-parse HEAD` / ringkasan pemilik)
- **Fail Untracked Pra-wujud (`6` fail `laravel/` + laporan K-Gate 1 terdahulu):** dikekalkan sepenuhnya, **tidak di-stage dan tidak di-commit**.

---

## 7. Risiko Baki & Item Ditangguhkan (Deferred)

1. **`U-04` Drift `coolify-db` (`cuasxybecmgbxocno5unto0x`) & `vividworks-platform-staging-api`:** Risiko dokumentasi sahaja (dilarang diubah melalui Coolify). Awasi sebelum sebarang redeploy staging masa hadapan.
2. **Migrasi Fasa I (`2026_12_25_220000_add_permissions_override_to_platform_staff_table.php`):** Belum dijalankan pada DB kongsi staging/produksi (`permissions_override` masih `ABSENT`).
3. **Penamatan `ADMIN_TOKEN` (K-Gate 2 / K-Gate 3):** Laluan legasi `GET /api/inquiries`, `PUT /api/billing/sandbox-catalog/grow-monthly`, `deploy/production/vividworks-prod-deploy.sh:58` dan ujian legasi **dikekalkan utuh** — penamatan memerlukan kebenaran berasingan K-Gate 3.
4. **`5` kegagalan pra-wujud ujian notifikasi I1 (`I1IdentityTest`, `I1PasswordResetTest`, `I1EmailNormalizationTest`):** Di luar skop F1–F7; disyorkan disiasat dalam tugasan berasingan sebelum keluaran penuh.
5. **Pemerhatian HTTP `500` Log Traefik (`DELETE /projects/*`, `POST /promotions`):** Di luar skop F1–F7; untuk siasatan berasingan.
6. **Admin SPA `2` ralat legasi `typecheck` (`platformRoleMatrixCanonical.test.ts`):** Di luar skop F1–F7.
7. **2FA Staf (`OQ-6`) & Arkib Automatik 12-Bulan (`OQ-9`):** Ditangguhkan mengikut keputusan pemilik.

---

## 8. Pengesahan Perlindungan & Had Kuasa

- **Coolify & Hosting Langsung:** **`0`** perubahan, henti, mula semula, redeploy, pemadaman atau cleanup terhadap mana-mana host, project, application, container, database, volume atau service Coolify (termasuk aplikasi bukan GOSME).
- **Produksi / Git Remote:** **`0`** production deployment, **`0`** production/staging DB migration, **`0`** `git push`, **`0`** `git merge`.
- **Legacy `ADMIN_TOKEN` & Deploy Scripts:** **`0`** perubahan pada laluan legasi atau skrip deploy/rollback.
