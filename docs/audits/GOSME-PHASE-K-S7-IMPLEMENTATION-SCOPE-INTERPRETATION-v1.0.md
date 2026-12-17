# GOSME ACC — Phase K S7 Implementation Scope Interpretation

| Field | Value |
|-------|--------|
| **Document** | `GOSME-PHASE-K-S7-IMPLEMENTATION-SCOPE-INTERPRETATION-v1.0.md` |
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Prepared by** | Cursor (dokumentasi sahaja) |
| **Status** | **DRAFT — FOR OWNER REVIEW ONLY** |

---

## 1. Status dokumen dan autoriti

| Aspek | Pernyataan |
|-------|------------|
| **Status** | **DRAFT — FOR OWNER REVIEW ONLY.** Dokumen ini **bukan** kelulusan, tandatangan, atau kebenaran operasi. |
| **Autoriti reka bentuk** | **Master Design Record (MDR) v1.2** (`docs/architecture/MDR-v1.2-PHASE-B-DATA-MODEL-DESIGN.md`) kekal **tidak diubah** dan **authoritative** untuk skop fasa, K1–K5, dan **K-Gate 0–4** (MDR §14). |
| **Autoriti gate berikat** | Sehingga ditandatangani secara formal, sumber berikat kekal: `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md`, `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` **v2.7**, dan dokumen gate yang dirujuk di §2. |
| **Jenis kandungan** | Bahagian **3–5** membezakan (**a**) keperluan sedia ada dalam dokumen sumber dan (**b**) **cadangan interpretasi** untuk penjelasan S7 (P1–P5, implementation start, exclusions). Interpretasi **tidak** menggantikan teks sumber sehingga pemilik mengadopsinya (contohnya lampiran kepada tandatangan S7 kelak). |
| **UNKNOWN / NOT VERIFIED** | Semua penemuan **UNKNOWN**, **NOT VERIFIED**, **PENDING**, dan status gate **NOT COMPLETE** dalam dokumen sumber **dikekalkan** — dokumen ini **tidak** menutup atau menaik taraf mana-mana baris bukti. |

---

## 2. Latar belakang dan rujukan sumber

### 2.1 Konteks

Phase K kekal **NOT COMPLETE**. **K-Gate 0** dan **K-Gate 1** kekal **NOT COMPLETE** dalam paket pemilik terkini (Master **v2.7** §8; Sign-off pack **v1.3** §4). **RR-01–RR-12** **ACCEPT RISK** telah **direkod** (2026-12-17); semua tandatangan RR **PENDING**. Perbincangan pemilik (bukan tandatangan formal): S6 **APPROVE** (OQ sedia ada), G0-6 **RECONFIRM** (baseline Phase J), S7 **CLARIFY** — **tidak** direkod sebagai kelulusan dalam fail ini.

### 2.2 Dokumen sumber utama

| Dokumen | Versi / status | Peranan |
|---------|----------------|---------|
| Master Owner Package | **v2.7** | §7 OQ; §8 G0/G1; §9 sempadan kelulusan **A–G**; §10 medan sign-off |
| Owner Sign-off Readiness Pack | **v1.3** | **S6** (OQ-5–OQ-9d), **S7** (G0-5 / Implementation Scope §6) |
| Implementation Scope Approval | **v1.0** | §2 P1–P5; §3 K1–K5; §4 out of scope; §5 gate sequence; §6 owner approval — **AWAITING OWNER SIGNATURE** |
| K-Gate 1 Readiness Report | **v1.7** | Matriks G1-1–G1-6; §10 G1-6 (VM **CONFIRMED**, Origin CI **NOT VERIFIED**) |
| Owner Decision Addendum | **v1.0** | Rekod OQ; Authorization scope (analisis repo + dokumentasi) |
| Owner Decision Package | **v1.0** | §5 sign-off OQ-6/7/9; OQ-5/8 preserved |
| Owner Gate Preparation | **v1.0** | §4 K-Gate 0; §5 K-Gate 1; §5.2 migration **not authorized until K-Gate 2** |
| Phase J owner review audit | **v1.0** | Phase J **VERIFIED — APPROVED FOR OWNER REVIEW**; ops/shared DB **NOT VERIFIED** |
| G1-5 Staging Ops Readiness Outline | **v1.0** | **OUTLINE ONLY — no operations authorized** |
| Commit audit pack (referensi) | `8f2dae8` pada `cursor/phase-k-rr-03-12-accept-1e6e` | Lima dokumen audit selaras RR/OQ (bukan dokumen ini) |

### 2.3 Asas undang-undang skop (sumber, bukan interpretasi baru)

- MDR **§14**: Phase K **PROPOSED SCOPE — NOT AUTHORIZED FOR IMPLEMENTATION** sehingga kelulusan pemilik berasingan.
- Implementation Scope **§1**: Menandatangani meluluskan **skop** §3 — **bukan** automatic production cutover, migration execution, atau token retirement.
- Master **§9**: Kelulusan **C** (OQ) ≠ **D** (implementation scope) ≠ **E–G** (ops staging/production, retirement).

---

## 3. Interpretasi P1–P5

Setiap subseksyen: **(S)** = keperluan / teks sumber; **(I)** = cadangan interpretasi untuk semakan pemilik.

### P1 — Phase J sebagai baseline perancangan

**(S)** Implementation Scope **§2 P1**: “Phase J accepted”; bukti dipetik **VERIFIED — APPROVED FOR OWNER REVIEW** (Phase J audit §1). Master **§8 G0-6**: Phase J accepted baseline — ☑ **Assumed** pending explicit **reconfirm**. Phase J audit §1: **NOT VERIFIED** untuk shared/staging/production migrate, bootstrap platform superuser pada data sebenar, `PLATFORM_STAFF_API_ENABLED` pada persekitaran kongsi, deploy platform staff SPA production, smoke pelayar empat peranan penuh.

**(I)** Pemilik **menerima Phase J** sebagai **planning baseline** untuk Phase K (reconfirm G0-6 apabila direkod secara formal, contohnya ☐ P1 Implementation Scope §2). **Semua** penemuan operasi **UNKNOWN** / **NOT VERIFIED** dalam audit E1–E12 dan Phase J **kekal tidak berubah**; P1 **tidak** menyatakan production/shared DB verified.

### P2 — S6 sebelum skop S7 actionable

**(S)** Implementation Scope **§2 P2**: “K-Gate 0 decisions recorded”; lajur pemilik: ☑ Policy recorded ☐ Signed. Master **§7**: **Recorded ≠ signed.** Master **§9 C**: Formal OQ sign-off berasingan daripada skop implementasi **D**. Sign-off pack **S6** → Master **§7** (OQ-5 – OQ-9d).

**(I)** **P2 complete** memerlukan **formal owner sign-off S6** pada **OQ-5 melalui OQ-9d** (Addendum v1.0; Decision Package §5; Master §7), **bukan** sekadar “recorded” / “owner-selected”. **Skop implementasi S7 tidak actionable** sehingga **S6** ditandatangani dan bertarikh. Menandatangani S7 **tanpa** S6 **tidak** memenuhi interpretasi P2 ini.

### P3 — Merge `main` ≠ penutupan G1-6 (Origin integration CI)

**(S)** Implementation Scope **§2 P3**: “ACC merged or integration branch agreed — PR / CI green.” K-Gate report **v1.7** §10.1: integration branch **`main`** post-ACC **#103**; §10.3–§10.4: Origin integration CI **NOT VERIFIED / insufficient**; **G1-6 overall NOT COMPLETE**. Gate-prep **§5 G1-6**: automated tests green on integration branch (CI atau owner-run log).

**(I)** **P3** dipenuhi untuk **perancangan** apabila pemilik bersetuju **`main`** (post-merge) ialah **integration baseline** (K-Gate §10.1). **P3 tidak** menutup **G1-6**: merge ACC ke **`main` tanpa** bukti CI integrasi yang boleh diterima **tidak** menyamai “Origin integration CI completion.” **G1-6 kekal NOT COMPLETE / NOT VERIFIED** sehingga bukti CI Origin pada laluan merge (atau **explicit owner-approved alternative** bertulis dengan lampiran bukti, contohnya log ujian pada commit `main` yang dinyatakan). VM PHPUnit/npm **CONFIRMED** (K-Gate §10.2) **tidak** menggantikan keperluan G1-6 untuk penutupan gate tanpa keputusan pemilik bertulis.

### P4 — Pelan staging ops-ready; kelulusan ≠ pelaksanaan

**(S)** Implementation Scope **§2 P4**: “Staging migrate + bootstrap plan approved (separate ops gate) — Ticket.” Master **§8 G1-5**: outline sahaja; **ops NOT authorized**. G1-5 Outline **v1.0**: **OUTLINE ONLY**; prerequisites P4 explicit owner message **NOT GIVEN**. Master **§9 E**: staging operations **not implied** by kelulusan lain.

**(I)** **P4** memerlukan pelan **ops-ready** (G1-5) **berasingan** daripada outline `GOSME-PHASE-K-G1-5-STAGING-OPS-READINESS-OUTLINE-v1.0.md`. **P4 satisfied** hanya apabila pemilik **meluluskan secara berasingan** pelan itu secara bertulis (tiket, emel, atau rujukan checklist ditandatangani). **Kelulusan pelan** = perancangan + bukti gate sahaja; **tidak** membenarkan staging migrate, bootstrap, **platform staff API enablement** (`PLATFORM_STAFF_API_ENABLED`), atau operasi menyentuh production. **G1-5 plan approval bukan G1-5 execution.**

### P5 — Semakan inventori pengguna luaran

**(S)** Implementation Scope **§2 P5**: “External consumer inventory reviewed” — `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`. Gate-prep **§5 G1-1**: inventory complete **or** residual risk explicitly accepted; formal sign paths. Master **§8 G1-1**: RR ACCEPT **tidak** menggantikan formal sign §10.3 + **ACK-E1–12** + R-review. Sign-off **S2–S3**, **S1**.

**(I)** **P5** memerlukan pemilik **menyemak** inventori luaran dan laluan **G1-1**: **ACK-E1–E12** (Master §4), **R-01–R-15** (§10.2), ratifikasi **RR** (**S1** / §10.3). **RR-01–RR-12 ACCEPT RISK** (direkod) **tidak** menggantikan ACK-E, **tidak** menutup **UNKNOWN** / **NOT VERIFIED**, **tidak** melengkapkan **G1-1** tanpa tandatangan formal.

---

## 4. Sempadan “implementation starts”

### 4.1 Kerja yang dibenarkan tanpa “implementation starts” **(S + I selari addendum)**

**(S)** Addendum **Authorization scope**: Phase K **repository analysis** and **documentation updates** remain within prior authorized boundaries. Implementation Scope **§1**: implementation beyond repository analysis **NOT AUTHORIZED** until signed.

**(I)** Yang berikut **kekal dibenarkan** tanpa触发 “implementation starts”: **repository analysis**, read-only technical verification, dokumentasi semakan pemilik, checklist gate, kemas kini audit Phase K, semakan inventori, **migration/rollback planning**, dan **G1-5 plan authoring** (outline → ops-ready draft), selaras Addendum Authorization scope.

### 4.2 Definisi “implementation starts” **(I — cadangan)**

**“Implementation starts”** bermaksud perubahan **merged** yang tujuan utamanya ialah melaksanakan atau menyampaikan workstream **K1–K5** (MDR §14; Implementation Scope §3), termasuk tetapi tidak terhad kepada: security-remediation PRs, auth-hardening PRs, perubahan consumer cutover, kod enforcement polisi (K4), atau konfigurasi yang menjejaskan staging/production untuk penghantaran Phase K.

### 4.3 S7 dan permit bertulis **(I — cadangan)**

**Menandatangani S7 sahaja tidak membenarkan mana-mana PR implementasi K1–K5.** Sebelum penutupan **K-Gate 1**, dan sebelum setiap **gate** kemudian yang berkenaan, pemilik mesti **menyatakan secara bertulis** subset K1–K5 yang dibenarkan (jika ada), tertakluk P1–P5, Implementation Scope §4–§5, dan dokumen sumber.

### 4.4 K3 dan K5 **(S + I)**

**(S)** Gate-prep **§5.2**: consumer migration sequence **not authorized until K-Gate 2**. Implementation Scope **§5**: **K-Gate 2** — controlled consumer migration on **approved environments only**. MDR §14 K3: disable legacy paths only after **K-Gate 3**. G1-5 Outline §2 P4: explicit owner authorization for staging ops **NOT GIVEN**.

**(I)** **K3** (consumer migration execution) memerlukan **K-Gate 2** lengkap dan **environment-specific authorization**. **K5** bahagian staging verification / browser role-matrix memerlukan **separate staging authorization**; **tidak** tersirat daripada S7 atau kelulusan pelan P4 sahaja.

---

## 5. Pengecualian kebenaran (tidak dibenarkan oleh S7 atau dokumen interpretasi ini sahaja)

Senarai berikut **explicitly excluded** melainkan kelulusan berasingan mengikut Master **§9**, Implementation Scope **§4**, atau gate yang berkenaan. Dokumen ini **tidak** memberi kebenaran tersebut.

| Kategori | Rujukan sumber / gate |
|----------|------------------------|
| Shared DB **migrations** (production / tanpa gate) | Implementation Scope §4; MDR §14 |
| **platform superuser bootstrap** pada persekitaran sebenar | Implementation Scope §4 (Phase E execution gate) |
| **Platform flag enablement** (`PLATFORM_STAFF_API_ENABLED`) staging atau production | Implementation Scope §4; Master §9 **E–F** |
| **Staging** atau **production deployment** (termasuk cutover) | Implementation Scope §4; **K-Gate 2+** |
| **Production cutover** | Implementation Scope §1, §4 |
| **`LEGACY_BEARER_TOKEN` removal** atau **legacy route retirement** | Implementation Scope §4; **K-Gate 3** (MDR §14) |
| **OQ-9d** automated **deletion job** — implementation atau execution | Master §7 OQ-9d; Addendum (job **not authorized** until separate engineering) |

**Nota:** Polisi OQ-9d boleh **membenarkan** deletion selepas 7 tahun pada peringkat polisi; **pelaksanaan job** kekal **not authorized** sehingga kebenaran kejuruteraan berasingan.

---

## 6. Hubungan dengan gate sedia ada (pemetaan — tiada gate ditanda lengkap)

| Unsur interpretasi | G0-6 | G1-1 | G1-2 | G1-3 | G1-4 | G1-5 | G1-6 | K-Gate 0 | K-Gate 1 | K-Gate 2 |
|--------------------|------|------|------|------|------|------|------|----------|----------|----------|
| P1 Phase J baseline | **Assumed** / reconfirm **PENDING** | — | — | — | — | — | — | G0-6 **NOT COMPLETE** | — | — |
| P2 S6 before S7 actionable | — | — | — | — | — | — | — | G0-1–G0-4 sign **PENDING** | — | — |
| P3 `main` baseline vs CI | — | — | — | — | — | — | **NOT COMPLETE** | P3 partial | G1-6 open | — |
| P4 ops-ready plan | — | — | — | — | — | **NOT COMPLETE** | — | — | G1-5 | exec → ops gate |
| P5 inventory + ACK-E | — | **NOT COMPLETE** | Prepared, ack **PENDING** | Prepared, ack **PENDING** | Prepared, ack **PENDING** | — | — | — | G1-1 | — |
| S7 scope boundary (when signed) | — | — | — | — | — | — | — | G0-5 **PENDING** | — | — |
| K3 execution | — | — | — | — | — | — | — | — | prereq | **Not reached** |
| §5 exclusions (migrate, flag, token) | — | — | — | — | — | — | — | — | — | **Not authorized** |

**K-Gate 0 complete?** **NO** (Master §8). **K-Gate 1 complete?** **NO** (Master §8; K-Gate v1.7 §2). **K-Gate 2:** **not reached** (Implementation Scope §5).

### 6.1 Klausa interpretasi gabungan (cadangan lampiran S7 kelak — **bukan** tandatangan dalam draf ini)

> **Owner interpretation of Implementation Scope Approval v1.0 (S7) — intent for future signature**
>
> Dengan menandatangani §6 Implementation Scope kelak, pemilik meluluskan **scope** §3 (K1–K5) tertakluk §4, §5, dan interpretasi dalam dokumen ini §3–§5, tanpa menutup **UNKNOWN** / **NOT VERIFIED**, tanpa melengkapkan **G1-1–G1-6**, dan tanpa membenarkan ops §5 kecuali gate dan kebenaran berasingan dipenuhi.

*(Teks penuh klausa 8 titik untuk lampiran S7 boleh disalin daripada semakan pemilik ke atas draf ini; draf repo **tidak** mengandungi tandatangan.)*

---

## 7. Keputusan pemilik yang masih tertunggak

| # | Item | Status semasa (sumber) | Medan / dokumen |
|---|------|------------------------|-----------------|
| 1 | **S6** formal — OQ-5 – OQ-9d | Direkod ☑ · Sign ☐ | Sign-off **S6**; Decision Package **§5**; Master **§7** |
| 2 | **G0-6** / **P1** Phase J reconfirm | **Assumed** · reconfirm **PENDING** | Implementation Scope **§2 P1** ☐ |
| 3 | **S7** formal + lampiran interpretasi (jika diadopsi) | **AWAITING OWNER SIGNATURE** | Implementation Scope **§6** |
| 4 | **G1-1** | **NOT COMPLETE** | **S1, S2, S3**; Master §10.1–10.3 |
| 5 | **G1-2 – G1-4** | Ack **PENDING** | **S5**; Master §10.4 |
| 6 | **G1-5 / P4** | Outline sahaja; plan approval **PENDING** | Kelulusan bertulis ops-ready |
| 7 | **G1-6** | **NOT COMPLETE** | Bukti CI atau alternatif bertulis pemilik |
| 8 | **E6** | Sign **PENDING**; **A2/A3 UNKNOWN** | Sign-off **S4** |
| 9 | **K-Gate 2+** / ops | **Not reached** | Kebenaran persekitaran berasingan |
| 10 | **OQ-9d deletion job** | Policy recorded; job **not authorized** | Kejuruteraan berasingan |
| 11 | **Permit bertulis PR K1–K5** (jika sebelum K-Gate 1) | Tiada medan repo standard | Tiket / emel / komen PR pemilik |

**Tiada** item di atas ditandakan selesai oleh dokumen interpretasi ini.

---

## 8. Sejarah perubahan

| Versi | Tarikh | Ringkasan |
|-------|--------|-----------|
| **1.0** | 2026-12-17 | Draf awal untuk semakan pemilik — interpretasi cadangan S7, P1–P5, implementation start, exclusions; **tiada** kelulusan direkod. |

---

## Rujukan silang pantas

| Istilah | Dokumen |
|---------|---------|
| **S6 / S7** | Sign-off pack **v1.3** §2 |
| **P1–P5** | Implementation Scope **§2** |
| **K-Gate 0–2** | Implementation Scope **§5**; MDR **§14**; gate-prep §4–§5 |
| **RR / ACK-E** | Master **v2.7** §4, §6, §8 |

**Penafian:** Fail ini adalah **DRAFT — FOR OWNER REVIEW ONLY.** Ia **tidak** mengubah MDR v1.2, **tidak** menggantikan Implementation Scope Approval v1.0, dan **tidak** merupakan rekod tandatangan S6, G0-6, atau S7.