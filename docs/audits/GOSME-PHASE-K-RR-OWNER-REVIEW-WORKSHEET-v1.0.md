# GOSME ACC — Phase K Residual Risk Owner Review Worksheet (RR-01–RR-12)

| Field | Value |
|-------|--------|
| **Version** | 2.2 |
| **Date** | 17 December 2026 |
| **Change history** | **v2.2** — **RR-12** ACCEPT RISK; **RR-01–RR-12** owner decisions complete (signatures PENDING). **v2.1** — RR-11. … |
| **Owner** | Khairul |
| **Purpose** | Membantu pemilik **menilai dan membuat keputusan individu** untuk setiap risiko baki (RR) sebelum K-Gate 1 **G1-1** |
| **Authority** | `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` §6 |
| **Prepared by** | Cursor (dokumentasi & penilaian sahaja — **bukan** keputusan pemilik) |

**Cara guna**

1. Baca setiap RR mengikut format A–F.
2. Isi **G. Owner decision** sahaja selepas anda bersedia — satu RR satu keputusan.
3. Keputusan disalin ke pakej induk §6 (medan **Owner decision** kekal **PENDING** sehingga anda isi).
4. **ACCEPT RISK** tidak men author migrasi, pensaraan token, atau implementasi Phase K.

**Sumber bukti terkini (ringkasan)** — lihat audit penuh untuk terperinci:

- E6 sheet v1.1, E6 v1.3, E5 v1.1 §15–§16, E9 §13, K-Gate 1 v1.1.
- Penegasan pemilik (17 Dis 2026): tiada curl/Postman/manual L1/L2 90 hari; tiada `.env` peribadi `ADMIN_TOKEN`; Termius mobile SSH; tiada snippet L1/L2; **UNKNOWN**: Termius `ADMIN_TOKEN`, skrip peribadi, siapa set `ADMIN_TOKEN` staging; Traefik audit = Cursor; nama secret GitHub org/Origin **NOT VERIFIED**.

---

## RR-01 — Pengguna manual tidak diketahui (laptop, klien API, curl tersimpan)

### A. Apa maksud risiko ini?

Mungkin masih ada cara untuk memanggil API legasi **L1** (`/api/inquiries`) atau **L2** (katalog Grow Monthly) dari **peranti peribadi** atau alat luar repo — contohnya skrip shell, koleksi API, atau arahan curl yang disimpan — yang **tidak** tercatat dalam inventori git atau audit pelayan.

### B. Apa yang boleh berlaku?

Selepas migrasi ke platform Admin API, seseorang masih boleh cuba legacy bearer dan mendapat **401/404**, atau terus menggunakan data salah (contohnya host Express vs Laravel). Ini boleh melambatkan cutover atau menimbulkan kerja sokongan, **bukan** sama dengan kebocoran token terbukti.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E4, E12** | Tiada skrip curl L1/L2 dalam repo. |
| **E6 v1.3 / sheet v1.1** | Pemilik: **tiada** curl tersimpan (**A4**), **tiada** Postman/Insomnia L1/L2 (**A6**), **tiada** panggilan manual L1/L2 90 hari (**A7**), **tiada** `.env` peribadi dengan `ADMIN_TOKEN` (**A5**). |
| **E6 §4** | Sejarah shell pengguna deploy di preview/vm100: **tiada** rentetan L1/L2 ditemui — **bukan** bukti “tidak pernah”. |
| **R-14** | Klasifikasi inventori: operasi **UNKNOWN** sebelum pengakuan pemilik. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Skrip peribadi luar git (**A3**); sama ada laptop/desktop akan digunakan semula. |
| **VERIFIED** (sempit, pemilik) | Tiada curl tersimpan / Postman L1/L2 / manual 90 hari / `.env` peribadi `ADMIN_TOKEN` **mengikut pengakuan pemilik** — tidak menutup semua vektor R-14. |
| **NOT VERIFIED** | Peranti pemilik tidak diimbas secara teknikal oleh Cursor. |

**Tahap ketidakpastian (Cursor):** **Diturunkan** untuk beberapa vektor (curl/Postman/manual 90d/env peribadi) tetapi **tidak dieliminasi** sepenuhnya (skrip peribadi **UNKNOWN**).

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima bahawa inventori manual mungkin tidak lengkap; cutover legacy memerlukan komunikasi operator dan pemantauan pasca-migrasi.
2. **DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** — Minta inventori bertulis lanjut (nama skrip/koleksi tanpa rahsia) atau semakan peranti jika digunakan semula.
3. **NOT APPLICABLE — WITH EVIDENCE** — Hanya jika anda boleh tunjukkan bukti menyeluruh (contohnya tiada peranti/alat lain) — jarang tanpa audit peranti.

### F. Cadangan teknikal Cursor

**ACCEPT RISK** *atau* **VERIFICATION** terhad pada **A3** — kerana banyak vektor pemilik sudah **INACTIVE** menurut pengakuan, baki utama ialah skrip peribadi **UNKNOWN**. Jika tiada laptop aktif, ACCEPT dengan nota **A3** terikat.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner accepts the remaining uncertainty that personal scripts outside Git may still exist. **A3 remains UNKNOWN.** Personal devices have not been technically audited. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-02 — Penggunaan operasi M3 L2 (PUT katalog sandbox)

### A. Apa maksud risiko ini?

Runbook **M3 Grow Monthly** dalam repo menerangkan **PUT** legasi ke `…/sandbox-catalog/grow-monthly` dengan bearer `ADMIN_TOKEN`. Risiko: prosedur itu pernah atau masih digunakan operasi sebenar berbanding API Admin platform.

### B. Apa yang boleh berlaku?

Harga atau baris katalog sandbox staging boleh diubah luar kawasan audit platform; selepas migrasi, PUT legasi mungkin gagal atau mengaburkan sumber kebenaran data.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E4, E12, R-08** | Runbook **DOCUMENTATION ONLY** — tiada bukti jalanan dalam repo/CI. |
| **E6 sheet A8** | Pemilik: **tiada** kemas kini manual L2 Grow Monthly. |
| **E5 §15** | n8n: **tiada** rujukan `grow-monthly`. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **VERIFIED** (pemilik, sempit) | Tiada penggunaan manual L2 oleh pemilik (**A8**). |
| **UNKNOWN** | Sama ada **pihak ketiga** atau automasi lain pernah memanggil L2 tanpa dokumentasi. |
| **NOT VERIFIED** | Log aplikasi penuh 90+ hari untuk PUT L2 dengan bearer sah. |

**Tahap ketidakpastian (Cursor):** **Diturunkan** untuk penggunaan **pemilik**; kekal **UNKNOWN** untuk panggil lain.

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima dokumentasi M3 sebagai legasi; operasi pemilik tidak menggunakan L2; teruskan migrasi katalog melalui platform apabila dibenarkan.
2. **DO NOT ACCEPT** — Minta semakan log staging (metadata sahaja) untuk PUT `grow-monthly` dalam tempoh tertentu.
3. **NOT APPLICABLE** — Jika anda sahkan tiada L2 pernah digunakan oleh sesiapa dalam organisasi (bukti kuat di luar pengakuan).

### F. Cadangan teknikal Cursor

**ACCEPT RISK** dengan nota: pengakuan **A8** + n8n bersih; simpan **R-08** sebagai doc-only melainkan audit log diminta.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner confirms no manual M3 L2 use per **A8**; accepts residual uncertainty that third-party or undocumented callers may have used legacy L2 — **UNKNOWN** not eliminated. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-03 — Konfigurasi peribadi Termius

### A. Apa maksud risiko ini?

**Termius** pada telefon boleh menyimpan host, snippet, dan **pembolehubah persekitaran** (contohnya `ADMIN_TOKEN`) yang disegerakkan awan — di luar apa yang ada dalam git.

### B. Apa yang boleh berlaku?

Operator lain (atau anda pada masa hadapan) boleh menjalankan curl legacy dari Termius tanpa sedar, atau mengeksport token ke peranti tidak terurus.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E6 §3, R10 runbook** | Template repo ada `ADMIN_TOKEN=` kosong; **tiada** blok L1/L2 dalam snippet Termius bercatat. |
| **E6 sheet A1** | Termius mobile SSH ke preview + vm100; **tiada** snippet L1/L2 tersimpan. |
| **E6 sheet A2** | Pembolehubah `ADMIN_TOKEN` Termius: **UNKNOWN** (pemilik tidak pasti). |
| **A2 audit (server)** | Kunci `ADMIN_TOKEN` pada staging **tidak** membuktikan Termius diset. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Sama ada `ADMIN_TOKEN` pernah diset dalam env Termius (**A2**). |
| **VERIFIED** (pemilik, sempit) | Tiada snippet L1/L2 tersimpan (**A1**). |
| **NOT VERIFIED** | Termius cloud sync — tidak diakses oleh Cursor (sengaja). |

**Tahap ketidakpastian (Cursor):** **Diturunkan** untuk snippet L1/L2; **kekal UNKNOWN** untuk env `ADMIN_TOKEN`.

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima ketidakpastian env Termius; komit semak/padam env sync sebelum K-Gate 3.
2. **DO NOT ACCEPT** — Semak manual aplikasi Termius (nama kunci sahaja, tanpa kongsi nilai) dan catat keputusan.
3. **NOT APPLICABLE** — Jika semakan Termius menunjukkan tiada `ADMIN_TOKEN` dan tiada snippet API.

### F. Cadangan teknikal Cursor

**DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** untuk **A2** sahaja (semakan 2 minit di Termius), atau **ACCEPT** dengan syarat audit Termius sebelum pensaraan token.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual uncertainty for private Termius configuration. **A2** (`ADMIN_TOKEN` in Termius env) **remains UNKNOWN** — no Termius mobile env audit performed in this decision. **A1** (no L1/L2 snippets) unchanged. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-04 — Juruanal angkatan pemasangan pemasaran production (~14 Dis 2026)

### A. Apa maksud risiko ini?

Kontena pemasaran production pada **~14 Dis 2026** menunjukkan pelepasan baru, tetapi jejak GitHub Actions terakhir yang kelihatan untuk prod mungkin lebih awal — siapa menjalankan deploy tidak jelas.

### B. Apa yang boleh berlaku?

Deploy manual boleh memasukkan `ADMIN_TOKEN` ke kontena **Express** melalui `production-build.env`, mendayakan L1 pada marketing tanpa rekod CI — **keupayaan** E10, bukan insiden terbukti.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E10** | GHA vs cap kontena **20261214T…**; operator **NOT VERIFIED**. |
| **E2/E10 live** | Kontena marketing prod: kunci `ADMIN_TOKEN` **absent** pada masa audit. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Siapa menjalankan deploy ~14 Dis; sama ada `production-build.env` digunakan. |
| **VERIFIED** | Skrip deploy **boleh** menyuntik token jika fail host mengandungi nilai. |
| **NOT VERIFIED** | Log deploy lengkap pada VPS untuk tarikh tersebut. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima jurang audit operator; teruskan dengan polisi deploy GHA + rekod manual.
2. **DO NOT ACCEPT** — Catat dalam tiket: siapa, bila, kaedah (SSH/GHA/manual).
3. **NOT APPLICABLE** — Jika anda sahkan deploy itu adalah GHA atau diri sendiri dengan rekod.

### F. Cadangan teknikal Cursor

**DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** — satu ayat keterangan operator mencukupi untuk R-11/R-05 berkaitan.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts the deploy-operator audit gap for ~2026-12-14 marketing production release; **who performed the deploy remains UNKNOWN** in this record (no operator/date/method attested). |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-05 — Juruanal angkatan API Laravel production (vm100)

### A. Apa maksud risiko ini?

Skrip kanonik `deploy-prod-api-docker-image.sh` wujud, tetapi **siapa** dan **bila** terakhir menjalankannya pada vm100 tidak dibuktikan dalam audit ini.

### B. Apa yang boleh berlaku?

**Berpotensi** image atau env salah dinaikkan tanpa jejak — E10 tidak membuktikan insiden berlaku; risiko tatakelola deploy.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E10, E3** | Skrip dan kontena `vividworks-laravel-production` didokumenkan; cap image vs commit tidak lengkap dalam skop. |
| **AGENTS.md** | Laluan deploy kanonik dinyatakan. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Tarikh/commit/siapa untuk deploy API prod terakhir. |
| **NOT VERIFIED** | Log operasi pemilik di luar repo. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima tanpa rekod; wajibkan log deploy berikutnya.
2. **DO NOT ACCEPT** — Nyatakan anggaran tarikh + commit terakhir deploy API prod.
3. **NOT APPLICABLE** — Jika rekod sedia ada di luar repo dan dirujuk.

### F. Cadangan teknikal Cursor

**DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** (nota ringkas pemilik) atau **ACCEPT** jika anda yakin amalan semasa mencukupi.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts the audit gap for last Laravel production API deploy operator/date/commit; **last deploy attribution remains UNKNOWN** in this record. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-06 — `ADMIN_TOKEN` production: kunci ada, nilai runtime kosong

### A. Apa maksud risiko ini?

Pada vm100, fail `.env` dan kontena Laravel mempunyai **kunci** `ADMIN_TOKEN`, tetapi nilai berkesan kosong — L1 memaparkan **404**. Adakah ini **sengaja** atau penyelarasan rosak?

### B. Apa yang boleh berlaku?

Jika tidak sengaja, hidupkan semula token boleh membuka L1 tanpa audit platform; jika sengaja, migrasi mesti merancang pensiaran tanpa mengganggu niat keselamatan semasa.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E3** | Kunci hadir; runtime kosong; L1 tidak berfungsi seperti legacy aktif. |
| **E6 A5** | Tiada `.env` peribadi pemilik dengan token VividWorks. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | **Niat pemilik** (sengaja vs silap). |
| **VERIFIED** (teknikal) | Postur runtime semasa = L1 off. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima postur semasa sebagai sengaja “mati”; dokumentasi niat.
2. **DO NOT ACCEPT** — Selaraskan `.env`/Coolify/Docker dan sahkan semula.
3. **NOT APPLICABLE** — Jika anda sudah mempunyai dokumen keputusan operasi terdahulu.

### F. Cadangan teknikal Cursor

**ACCEPT RISK** jika niat = “L1 prod dimatikan sementara”; catat dalam nota pemilik untuk G1-3/Gate 3.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts the documented production posture (E3): `ADMIN_TOKEN` **key** present on vm100 with **empty** effective runtime value and L1 effectively off. Owner did **not** state in this reply whether empty runtime is **intentional vs mis-sync** — that nuance was **not** elaborated; configuration was **not** changed. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-07 — Ketidakpastian operator & pengguna staging Coolify

### A. Apa maksud risiko ini?

API **api-staging.vividworks.my** boleh mencapai L1/L2 jika bearer diset dalam app Coolify. Siapa boleh edit env, siapa memegang token, dan sama ada ada pengguna sebenar — tidak lengkap.

### B. Apa yang boleh berlaku?

Panggilan legacy staging dengan token sah tidak dipetakan kepada platform audit; perubahan env tanpa kawalan boleh mengganggu ujian migrasi.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E1, E5 §14–§15** | Laluan L1/L2 boleh dicapai; kunci `ADMIN_TOKEN` pada disk/kontena staging — **nonempty** pada pass Dis 2026 (nilai tidak diaudit). |
| **E6 A7** | Pemilik: tiada manual L1/L2 90 hari. |
| **OQ-E6-4** | Siapa configure `ADMIN_TOKEN` staging: **UNKNOWN**. |
| **E5** | On-disk Coolify: tiada cron L1/L2; **UI** jadual **NOT VERIFIED**. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Penjaga Coolify; pengguna bearer staging; sama ada L1/L2 dipanggil dengan token oleh bukan Cursor. |
| **VERIFIED** | Kunci hadir pada staging; probe Cursor unauthenticated (401/404) — bukan legacy bearer berjaya. |
| **NOT VERIFIED** | Coolify UI env export; log bearer berjaya. |

**Tahap ketidakpastian (Cursor):** Pengguna **pemilik** manual **diturunkan**; custody env staging & pengguna lain **kekal UNKNOWN**.

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima staging sebagai zon ujian dengan legacy masih hidup; hadkan akses Coolify.
2. **DO NOT ACCEPT** — Senaraikan siapa akses Coolify; sahkan ya/tidak/unknown untuk L2 dengan bearer.
3. **NOT APPLICABLE** — Jika staging legacy sudah dimatikan dengan bukti terkini.

### F. Cadangan teknikal Cursor

**DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** pada **OQ-E6-4 / Q7** (custody + ya/tidak bearer) sebelum cutover staging platform.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual uncertainty for staging Coolify operators/consumers. **OQ-E6-4** (who configured staging `ADMIN_TOKEN`), Coolify custody, and non-owner bearer L1/L2 use **remain UNKNOWN** — not attested in this reply. **A7** (no owner manual L1/L2 90d) unchanged. No Coolify settings changed. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-08 — Jurang automasi: n8n, GitHub, Coolify

### A. Apa maksud risiko ini?

Automatik (n8n, GitHub Actions secrets, jadual Coolify) mungkin memanggil L1/L2 atau menyimpan token legacy tanpa kita sedari.

### B. Apa yang boleh berlaku?

Workflow atau secret yang tidak diinventori boleh terus menggunakan legacy selepas cutover, menyebabkan kegagalan senyap atau kebocoran amalan.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E5 §15** | **VERIFIED:** `n8n.vividai.my` — **14** workflow, **7** aktif / **7** tidak aktif; **0** rujukan L1/L2/`ADMIN_TOKEN`/`VIVIDWORKS_ADMIN_TOKEN`; **tiada** pengguna operasi L1/L2 dalam n8n; **tiada** perubahan workflow semasa inventori. |
| **E5 §16, E9 §13** | **VERIFIED (mirror):** repo `haizamk/vividworks-site` — 2 nama secret, tiada token legacy. |
| **E5/E8** | Cron preview/vm100: **INACTIVE** untuk L1/L2. |
| **YAML E9** | Tiada `ADMIN_TOKEN` dalam workflow. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **NOT VERIFIED** | Nama secret **GitHub Organization** dan **Origin** `khairul-haizam/vividworks-site` (**OQ-E6-6**). |
| **NOT VERIFIED** | Jadual tugas dalam **Coolify UI** (on-disk tiada cron; UI mungkin berbeza). |
| **VERIFIED** | n8n L1/L2 consumer: **tiada** (scope inventori API 2026-12-17). |

**Tahap ketidakpastian (Cursor):** **Diturunkan ketara** untuk **n8n**; **kekal terbuka** untuk **org/Origin secrets** dan **Coolify UI**.

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima bahawa n8n bersih untuk L1/L2; terima ketidakpastian org/Origin/Coolify UI sehingga disenaraikan atau diterima secara berasingan.
2. **DO NOT ACCEPT** — Wajibkan senarai nama secret org + Origin + pengesahan UI Coolify sebelum G1-1 lengkap.
3. **NOT APPLICABLE** — Jika anda mengesahkan ketiga-tiga stor dan UI tanpa nama legacy (dengan bukti).

### F. Cadangan teknikal Cursor

**DO NOT ACCEPT — FURTHER VERIFICATION REQUIRED** untuk **sekurang-kurangnya** org/Origin secret **names**; untuk **komponen n8n**, cadangan **ACCEPT RISK** kecil (L1/L2) **atau** NOT APPLICABLE dengan rujukan E5 §15 — **masih keputusan pemilik**, jangan gabungkan secara automatik.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual automation uncertainty **separate from verified n8n findings**: **n8n** inventory (E5 §15) — 14 workflows, zero L1/L2 references, no operational legacy consumer — **acknowledged as VERIFIED**. **GitHub Organization** and **Origin** repository secret **names** remain **NOT VERIFIED**. **Coolify UI** scheduled tasks remain **NOT VERIFIED**. Mirror repo `haizamk/vividworks-site` secret names previously enumerated with no legacy token names. No workflow or secret changes. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-09 — Host README salah untuk contoh L1

### A. Apa maksud risiko ini?

`README` masih boleh menunjukkan curl L1 ke host yang salah (preview Express) berbanding Laravel staging — mengelirukan operator manusia.

### B. Apa yang boleh berlaku?

Seseorang menguji L1 pada host salah, mendapat 404, dan membuat andaian API rosak — kerja sokongan atau kelewatan migrasi.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E12, R-09** | **VERIFIED** doc-only: host **OUTDATED / MISLEADING** vs `api-staging…`. |
| **E6** | Pemilik tidak melaporkan curl tersimpan bergantung README. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Sama ada rakan luar repo masih menggunakan README tersebut. |
| **VERIFIED** | Kesilapan dokumentasi dalam repo. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima README salah sehingga tugas doc berasingan diluluskan.
2. **DO NOT ACCEPT** — Luluskan perubahan doc sebagai tugas berasingan (bukan impl automatik).
3. **NOT APPLICABLE** — Jika README sudah dibetulkan di cabang lain.

### F. Cadangan teknikal Cursor

**ACCEPT RISK** untuk G1-1 dengan **OQ-E6-9** direkod; betulkan README dalam PR doc berasingan.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner acknowledges the README L1 curl **host discrepancy** (E12 / R-09) as documented residual documentation risk. Separate documentation correction **not authorized** in this step; owner did not request a specific doc PR in this reply. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-10 — Admin SPA live: deploy & RBAC runtime tidak disahkan

### A. Apa maksud risiko ini?

Kod repo menunjukkan Admin SPA **bukan** pengguna legacy L1/L2, tetapi sama ada build yang **benar-benar** dipasang di staging/production dan RBAC runtime sepadan — tidak disahkan secara live.

### B. Apa yang boleh berlaku?

Cutover DNS atau flag platform bergantung pada SPA yang belum wujud atau versi lama — bukan risiko legacy bearer, tetapi risiko **readiness** platform.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E11** | Repo + `dist` grep: **NOT APPLICABLE** kepada L1/L2 legacy. |
| **E11 limit** | Live origin deploy **NOT VERIFIED**. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **NOT VERIFIED** | URL production/staging SPA, versi, RBAC live. |
| **VERIFIED** | Tiada panggilan legacy dalam artefak repo. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima E11 repo-scope; jadualkan smoke live berasingan sebelum cutover.
2. **DO NOT ACCEPT** — Wajibkan pengesahan deploy SPA live sebelum G1-5/Gate 2.
3. **NOT APPLICABLE** kepada **legacy consumer** — dengan bukti E11; risiko platform masih wujud.

### F. Cadangan teknikal Cursor

**ACCEPT RISK** **untuk G1-1 legacy inventory**; kekal **VERIFICATION** untuk Gate deploy SPA (luar skop legacy).

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual risk for **live Admin SPA deployment and runtime RBAC** (**NOT VERIFIED** per E11). **Legacy consumer status:** Admin SPA is **NOT** an L1/L2/`ADMIN_TOKEN` consumer in repo scope (E11) — acknowledged. Live origin/version/RBAC verification deferred. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-11 — Kabur dual-stack `/api/inquiries` (Express vs Laravel)

### A. Apa maksud risiko ini?

Path `/api/inquiries` wujud pada **Express marketing** dan **Laravel API** dengan host berbeza — pengguna atau skrip boleh memanggil stack salah.

### B. Apa yang boleh berlaku?

Data inquiry daripada stor/file Express vs DB Laravel tidak sepadan; ujian migrasi menipu.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E7, inventori §2.1** | **VERIFIED** kontrak & host berbeza. |
| **E2** | Marketing preview/prod tanpa token live pada audit. |
| **E6** | Pemilik tidak melaporkan manual L1/L2. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Sama ada mana-mana pengguna luar masih memanggil host Express untuk “inquiries”. |
| **VERIFIED** | Dual-stack wujud secara reka bentuk. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima kabur sehingga migrasi host dokumentasi + cutover.
2. **DO NOT ACCEPT** — Inventori semua pemanggil mengikut hostname.
3. **NOT APPLICABLE** — Jika semua pemanggil diketahui hanya `api-staging` / `api.vividworks.my`.

### F. Cadangan teknikal Cursor

**ACCEPT RISK** bersama RR-09/RR-01 jika pengguna manual terkawal; elakkan NOT APPLICABLE melainkan inventori host lengkap.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual **host ambiguity** between Express marketing and Laravel API for `/api/inquiries` (E7). External callers still **UNKNOWN**; owner manual L1/L2 and saved curls previously attested **inactive**. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## RR-12 — Skrip deploy boleh mendayakan Express L1 (sekarang off)

### A. Apa maksud risiko ini?

`vividworks-prod-deploy.sh` boleh menghantar `-e ADMIN_TOKEN=…` ke kontena Express jika nilai wujud dalam env build host — **keupayaan**, bukan keadaan semasa.

### B. Apa yang boleh berlaku?

Deploy masa hadapan dengan `production-build.env` yang mengandungi token boleh menghidupkan L1 marketing tanpa Sentinel platform.

### C. Apa bukti yang sudah ada?

| Sumber | Penemuan |
|--------|----------|
| **E10** | **VERIFIED** keupayaan skrip. |
| **E2/E10 live** | Token **absent** pada kontena marketing prod semasa audit. |
| **E9** | GHA tidak menghantar `ADMIN_TOKEN`. |

### D. Apa yang masih belum diketahui?

| Label | Perkara |
|-------|---------|
| **UNKNOWN** | Sama ada `production-build.env` pada host pernah mengandungi nilai. |
| **VERIFIED** | Live semasa = L1 Express tidak aktif. |

### E. Apa pilihan pemilik?

1. **ACCEPT RISK** — Terima keupayaan; larang token dalam bundle prod atau audit setiap deploy.
2. **DO NOT ACCEPT** — Semak kewujudan/nama kunci sahaja pada host build (tanpa nilai).
3. **NOT APPLICABLE** — Jika skrip/Express L1 akan dimansuhkan sebelum deploy seterusnya (dengan pelan).

### F. Cadangan teknikal Cursor

**ACCEPT RISK** dengan kawalan proses: jangan set token Express pada prod; jejak RR-04 deploy operator.

### G. Owner decision

| Field | Value |
|-------|--------|
| **Decision** | **ACCEPT RISK** |
| **Owner notes** | Owner response (conversational): accept risk. Owner accepts residual **capability risk** that `vividworks-prod-deploy.sh` may inject `ADMIN_TOKEN` into the Express marketing container if host build env supplies a value. **Current live state (audit):** marketing prod container had **no** `ADMIN_TOKEN` key — Express L1 not active. No deploy script or configuration changed. |
| **Date** | 17 December 2026 |
| **Signature** | _(blank — PENDING)_ |

---

## Ringkasan penilaian Cursor (bukan keputusan pemilik)

| ID | Tahap ketidakpastian (berbanding pakej asal) | Cadangan (F) |
|----|---------------------------------------------|--------------|
| **RR-01** | **Owner: ACCEPT RISK** — **A3 UNKNOWN** preserved; devices **NOT VERIFIED** | _(decided 2026-12-17)_ |
| **RR-02** | **Owner: ACCEPT RISK** — third-party L2 use **UNKNOWN** preserved | _(decided 2026-12-17)_ |
| **RR-03** | **Owner: ACCEPT RISK** — **A2 UNKNOWN** preserved | _(decided 2026-12-17)_ |
| **RR-04** | **Owner: ACCEPT RISK** — operator ~14 Dec **UNKNOWN** in notes | _(decided 2026-12-17)_ |
| **RR-05** | **Owner: ACCEPT RISK** — last API deploy op/commit **UNKNOWN** | _(decided 2026-12-17)_ |
| **RR-06** | **Owner: ACCEPT RISK** — intent sengaja/silap **not stated** in reply | _(decided 2026-12-17)_ |
| **RR-07** | **Owner: ACCEPT RISK** — OQ-E6-4 / custody / others **UNKNOWN** | _(decided 2026-12-17)_ |
| **RR-08** | **Owner: ACCEPT RISK** — n8n **VERIFIED**; org/Origin/Coolify UI **NOT VERIFIED** preserved | _(decided 2026-12-17)_ |
| **RR-09** | **Owner: ACCEPT RISK** — README discrepancy acknowledged | _(decided 2026-12-17)_ |
| **RR-10** | **Owner: ACCEPT RISK** — live SPA **NOT VERIFIED**; legacy N/A in repo | _(decided 2026-12-17)_ |
| **RR-11** | **Owner: ACCEPT RISK** — external callers **UNKNOWN** | _(decided 2026-12-17)_ |
| **RR-12** | **Owner: ACCEPT RISK** — capability; live off at audit | _(decided 2026-12-17)_ |

**K-Gate 1 G1-1:** **RR-01–RR-12** owner decisions **recorded** (all **ACCEPT RISK**, 2026-12-17). **Formal signatures** on worksheet §G and master §6 **PENDING**. **G1-2–G1-6:** unchanged.

---

## Rujukan silang

| Dokumen | Peranan |
|---------|---------|
| `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` | Daftar RR §6 — keputusan rasmi |
| `GOSME-PHASE-K-K-GATE-1-READINESS-REPORT-v1.0.md` | Matriks G1 |
| `GOSME-PHASE-K-SCHEDULED-JOBS-DEPLOYED-AUTOMATION-VERIFICATION-v1.0.md` §15–§16 | RR-08 n8n + GH mirror |

**Integriti operasi (pass ini):** Dokumentasi sahaja; tiada perubahan production, aplikasi, n8n, token, migrasi, atau commit/push.