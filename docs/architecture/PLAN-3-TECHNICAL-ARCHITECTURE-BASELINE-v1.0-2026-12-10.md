# VividWorks Plan 3 — Technical Architecture Baseline v1.0

| Field | Value |
|-------|--------|
| **Project** | VividWorks AI Website Builder SaaS |
| **Document type** | Technical Architecture Baseline |
| **Version** | 1.0 |
| **Date** | 10 December 2026 |
| **Status** | **Planning approved — implementation not started** |
| **Repository** | `khairul-haizam/vividworks-site` |

**Related (current product track):** [Project completion roadmap](../roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md), [customer domain decision `*.gosme.my`](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md), [Central PostgreSQL ops](../infrastructure/CENTRAL-POSTGRESQL-BACKUP-ARCHITECTURE-OVH.md). Plan 3 describes a **future** e-commerce tier; it does **not** supersede PMR v1.12 or live Laravel DB layout until separately authorized.

---

## 1. Purpose

Dokumen ini menetapkan hala tuju seni bina teknikal bagi **Plan 3** VividWorks, iaitu pakej yang menyokong pelanggan dengan keperluan perniagaan dan e-commerce.

Matlamat utama:

- Menyediakan platform e-commerce yang boleh diskalakan.
- Mengasingkan database setiap pelanggan.
- Menggunakan shared infrastructure sebagai pilihan standard.
- Menawarkan dedicated VPS sebagai pilihan naik taraf.
- Mengekalkan satu codebase rasmi untuk semua pelanggan.
- Mengawal kos operasi tanpa mengorbankan kebolehskalaan.

Dokumen ini merupakan **baseline perancangan**. Ia **bukan** arahan untuk memulakan pembangunan atau mengubah infrastruktur.

---

## 2. Approved architecture decisions

| ID | Perkara | Keputusan |
|----|---------|-----------|
| **P3-AD-01** | Hosting model | Hybrid |
| **P3-AD-02** | Standard hosting | Shared application cluster |
| **P3-AD-03** | Upgrade hosting | Dedicated VPS |
| **P3-AD-04** | Database isolation | Isolated per customer |
| **P3-AD-05** | Database topology | Shared PostgreSQL cluster, separate database per customer |
| **P3-AD-06** | Backend direction | Laravel 13 modular monolith |
| **P3-AD-07** | Codebase | One official codebase |
| **P3-AD-08** | Deployment management | Coolify |
| **P3-AD-09** | Static storefront delivery | Cloudflare CDN direction |

Semua keputusan di atas merupakan hala tuju seni bina yang dipersetujui untuk **perancangan**.

---

## 3. High-level architecture

Sistem dibahagikan kepada empat lapisan utama.

### 3.1 Control plane

Komponen pusat yang menguruskan keseluruhan platform VividWorks.

**Tanggungjawab:**

- Customer and tenant registry.
- User and organisation management.
- Subscription and plan management.
- Project and website management.
- Database mapping.
- Provisioning orchestration.
- Deployment records.
- Tenant and platform governance.

**Cadangan teknologi:** Laravel 13 dan PostgreSQL.

Control plane menggunakan **Central Database** tersendiri. Ia tidak berkongsi database transaksi e-commerce pelanggan.

### 3.2 Application layer

Application layer menjalankan fungsi e-commerce pelanggan.

**Shared hosting — standard Plan 3**

- Aplikasi berjalan dalam shared application cluster.
- Pelanggan menggunakan codebase dan release rasmi yang sama.
- Setiap request perlu dikenal pasti mengikut tenant.
- Setiap tenant menggunakan database masing-masing.

**Dedicated hosting — upgrade**

- Pelanggan boleh diberikan VPS khusus.
- Deployment menggunakan codebase rasmi yang sama.
- Konfigurasi dan sumber operasi boleh diasingkan mengikut keperluan.
- Pengurusan deployment melalui Coolify.

Dedicated VPS ialah pilihan naik taraf, bukan keperluan untuk setiap pelanggan Plan 3.

### 3.3 Database layer

Model database yang dipersetujui:

**Shared PostgreSQL cluster + separate database per customer**

Contoh nama teknikal:

- `vw_customer_001`
- `vw_customer_002`
- `vw_customer_003`

Setiap database menyimpan data e-commerce pelanggan masing-masing.

**Central registry** menyimpan pemetaan tenant kepada database dan cluster yang betul.

### 3.4 Storefront and delivery layer

Cadangan:

- Storefront statik disampaikan melalui **Cloudflare CDN**.
- Dynamic API requests dihantar kepada application layer.
- Media dan static release artifacts boleh menggunakan **Cloudflare R2** tertakluk kepada reka bentuk dan pengesahan kos.
- Database transaksi kekal di PostgreSQL.

Cloudflare R2 dan Workers masih merupakan komponen cadangan teknikal; konfigurasi sebenar **belum** dilaksanakan atau dimuktamadkan.

---

## 4. Database architecture

### 4.1 Central database

Central database menyimpan maklumat platform:

- Users
- Organisations
- Tenants
- Subscriptions
- Plans and entitlements
- Projects
- Websites
- Database mappings
- Deployment records
- Provisioning status

Central database **tidak** menyimpan transaksi operasi kedai pelanggan.

### 4.2 Customer commerce database

Setiap pelanggan mempunyai database sendiri.

**Cadangan modul data:**

| Module | Data |
|--------|------|
| Catalogue | Products, variants, categories |
| Inventory | Stock levels, stock movements |
| Cart | Shopping carts and cart items |
| Orders | Orders and order items |
| Customers | Customer profiles |
| Payments | Gateway transaction references and payment status |
| Shipping | Delivery and fulfilment |
| Promotions | Coupons and promotions |

Maklumat kad pembayaran penuh **tidak** disimpan dalam database VividWorks. Integrasi pembayaran menggunakan payment gateway yang berkenaan.

### 4.3 Database naming

Database menggunakan nama teknikal yang stabil dan tidak bergantung kepada nama kedai pelanggan.

Contoh: `vw_customer_001`

Nama kedai, domain dan maklumat perniagaan disimpan sebagai metadata tenant.

### 4.4 Database migration

- Satu set migration rasmi digunakan untuk semua customer database.
- Migration perlu dijalankan secara terkawal.
- Migration perlu mempunyai rekod status bagi setiap tenant.
- Kegagalan migration perlu boleh dikenal pasti dan dipulihkan.
- Backup dan ujian restore perlu menjadi sebahagian daripada operasi.

---

## 5. Tenant resolution and database routing

Aliran request yang dicadangkan:

1. Request diterima oleh application layer.
2. Sistem mengenal pasti tenant berdasarkan identiti atau domain yang sah.
3. Backend mendapatkan tenant record daripada central registry.
4. Sistem mengesahkan status tenant.
5. Backend mendapatkan database mapping.
6. Laravel tenant-aware connection manager memilih database yang betul.
7. Commerce service menjalankan operasi menggunakan database tenant tersebut.
8. Tenant context dibersihkan selepas request selesai.

Database mapping dikawal oleh backend. Browser pelanggan tidak menentukan nama database atau connection string.

---

## 6. Connection management

Seni bina perlu mengelakkan satu sambungan PostgreSQL kekal bagi setiap pelanggan.

**Keperluan reka bentuk:**

- Connection reuse dan pooling.
- Had maksimum sambungan.
- Idle connection management.
- Tenant context reset.
- Tenant ID dibawa secara eksplisit dalam background jobs.
- Pengasingan connection bagi operasi yang memerlukan database berlainan.

Bilangan pelanggan tidak boleh diterjemahkan secara langsung kepada bilangan sambungan database yang sentiasa terbuka.

---

## 7. Deployment architecture

### 7.1 Shared application cluster

Untuk pelanggan Plan 3 standard:

- Shared Laravel application environment.
- Shared queue worker pool.
- Shared cache service dengan tenant namespace.
- Central deployment management.
- Customer-specific database.

### 7.2 Dedicated VPS

Untuk pelanggan yang membeli dedicated hosting:

- VPS khusus untuk workload pelanggan.
- Codebase dan release rasmi yang sama.
- Deployment dan monitoring khusus.
- Database kekal mengikut model pengasingan yang ditetapkan.
- Pilihan pemindahan workload daripada shared kepada dedicated perlu disediakan.

Skop sebenar pemisahan komponen untuk dedicated VPS masih memerlukan reka bentuk lanjut.

### 7.3 Coolify

Coolify digunakan sebagai deployment management layer.

Coolify **bukan** portal pelanggan dan tidak akan diberikan sebagai akses pengurusan website kepada pelanggan biasa.

---

## 8. Customer provisioning workflow

Aliran provisioning yang dicadangkan:

1. Pelanggan membeli Plan 3.
2. Subscription disahkan.
3. Tenant record diwujudkan.
4. Customer database diperuntukkan.
5. Database migrations dijalankan.
6. Initial tenant data disediakan.
7. Database mapping didaftarkan.
8. Commerce application dikonfigurasi.
9. Storefront dan domain disediakan.
10. Health checks dijalankan.
11. Tenant diaktifkan.

Provisioning mesti direka supaya:

- Boleh disambung semula selepas kegagalan.
- Tidak menghasilkan rekod atau database pendua.
- Setiap langkah mempunyai status.
- Kegagalan boleh dicuba semula.
- Kes yang memerlukan campur tangan manusia boleh dikenal pasti.

---

## 9. Backup, recovery and operations

Keperluan operasi:

- PostgreSQL cluster backup.
- Customer database restore.
- Backup verification.
- Per-customer restore testing.
- Database size monitoring.
- Connection monitoring.
- Application health checks.
- Queue monitoring.
- Deployment history.
- Tenant provisioning logs.

Pemulihan satu pelanggan perlu boleh dilakukan tanpa memulihkan keseluruhan platform secara tidak perlu.

---

## 10. Scaling strategy

Model multi-cluster dicadangkan untuk pertumbuhan.

| Customer scale | Architecture direction |
|----------------|------------------------|
| 10 | Satu cluster jika kapasiti mencukupi |
| 50 | Satu cluster jika prestasi dan sumber mencukupi |
| 100 | Penilaian kapasiti dan kemungkinan pemisahan |
| 500 | Multi-cluster allocation berkemungkinan diperlukan |
| 1,000 | Multi-cluster architecture dan capacity planning |

Angka ini ialah panduan perancangan, bukan had kapasiti yang telah diuji.

Keputusan pemindahan tenant antara cluster perlu menggunakan database mapping dalam central registry.

---

## 11. Proposed implementation milestones

Milestone berikut dicadangkan untuk perancangan. Ia **belum** menjadi arahan pembangunan yang diluluskan.

| Milestone | Skop |
|-----------|------|
| **P3-ARCH-01** | Architecture baseline |
| **P3-DB-01** | Central registry and database mapping |
| **P3-DB-02** | Database provisioning and migration manager |
| **P3-DB-03** | Tenant-aware connection manager |
| **P3-COM-01** | Commerce data model and API |
| **P3-OPS-01** | Backup, restore and monitoring |
| **P3-DEP-01** | Shared and dedicated deployment manager |
| **P3-SCALE-01** | Multi-cluster allocation |

Pelaksanaan perlu mengikut governance dan roadmap utama VividWorks serta bermula di staging.

---

## 12. Outstanding architecture decisions

Perkara berikut masih perlu diperincikan sebelum pelaksanaan:

1. **Commerce service boundary** — Sama ada commerce kekal sebagai modul dalam Laravel modular monolith atau dipisahkan sebagai service pada masa hadapan. Cadangan semasa: bermula sebagai modular monolith.

2. **Dedicated VPS scope** — Sama ada dedicated VPS menjalankan keseluruhan commerce API atau workload terpilih sahaja.

3. **Database capacity thresholds** — Penetapan had berdasarkan database size, connection usage, workload dan prestasi sebenar.

4. **Cluster allocation policy** — Kaedah menentukan pelanggan baharu ditempatkan pada PostgreSQL cluster yang mana.

5. **Backup and retention policy** — Tempoh simpanan, kekerapan backup dan prosedur pemulihan.

6. **Cloudflare delivery design** — Reka bentuk akhir R2, CDN, Workers dan domain routing (berkait dengan [gosme.my customer domain](../governance/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md) dan **OD-6** hosting stack).

Semua perkara ini memerlukan pengesahan sebelum menjadi spesifikasi pelaksanaan.

---

## 13. Governance and change control

Dokumen ini **tidak** memberikan kebenaran untuk:

- Mengubah production environment.
- Mengubah database sedia ada.
- Mengubah DNS atau Cloudflare configuration.
- Membuat deployment.
- Mengubah VPS atau infrastruktur.
- Mengubah repository atau Git branches (kecuali menambah dokumen perancangan ini).
- Mengaktifkan fungsi AI atau integrasi baharu.

Sebarang pelaksanaan memerlukan arahan dan kelulusan yang berasingan.

Perubahan seni bina perlu direkodkan melalui versi dokumen baharu atau Architecture Decision Record (ADR).

---

## 14. Baseline summary

VividWorks Plan 3 menggunakan pendekatan:

**Hybrid hosting + isolated customer database + shared PostgreSQL cluster + Laravel modular monolith.**

Shared application cluster ialah pilihan standard. Dedicated VPS disediakan sebagai naik taraf.

Setiap pelanggan mempunyai database tersendiri, manakala satu codebase rasmi digunakan untuk semua deployment.

Cloudflare dicadangkan untuk penghantaran storefront statik dan Coolify untuk pengurusan deployment.

**Final status:**

| Item | Status |
|------|--------|
| Architecture direction | **APPROVED FOR PLANNING** |
| Implementation | **NOT STARTED** |
| Production changes | **NOT AUTHORIZED** |
| Infrastructure changes | **NOT AUTHORIZED** |
| Database provisioning | **NOT STARTED** |
| Deployment | **NOT STARTED** |

---

*End of document — VividWorks Plan 3 Technical Architecture Baseline v1.0, 10 December 2026*