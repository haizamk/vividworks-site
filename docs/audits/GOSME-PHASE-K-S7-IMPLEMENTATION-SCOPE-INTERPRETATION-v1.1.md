# GOSME ACC — Phase K S7 Implementation Scope Interpretation

| Field | Value |
|-------|--------|
| **Document** | `GOSME-PHASE-K-S7-IMPLEMENTATION-SCOPE-INTERPRETATION-v1.1.md` |
| **Version** | 1.1 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Prepared by** | Cursor (dokumentasi sahaja) |
| **Status** | **DRAFT — NOT ADOPTED** (informational only; see `GOSME-PHASE-K-S7-INTERPRETATION-DISPOSITION-v1.0.md`) |
| **Supersedes (for review)** | `GOSME-PHASE-K-S7-IMPLEMENTATION-SCOPE-INTERPRETATION-v1.0.md` (v1.0 kekal sebagai draf sejarah, tidak diubah) |

---

## 1. Status dokumen dan autoriti

| Aspek | Pernyataan |
|-------|------------|
| **Status** | **DRAFT — FOR OWNER REVIEW ONLY.** Dokumen ini **bukan** kelulusan, tandatangan, atau kebenaran operasi. |
| **Autoriti reka bentuk** | **Master Design Record (MDR) v1.2** (`docs/architecture/MDR-v1.2-PHASE-B-DATA-MODEL-DESIGN.md`) kekal **tidak diubah** dan **authoritative** untuk skop fasa, K1–K5, dan **K-Gate 0–4** (MDR §14). |
| **Autoriti gate berikat** | Sehingga ditandatangani secara formal, sumber berikat kekal: `GOSME-PHASE-K-IMPLEMENTATION-SCOPE-APPROVAL-v1.0.md` (**tidak diedit**), `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` **v2.7** (**tidak diedit**), dan dokumen gate yang dirujuk di §2. |
| **Jenis kandungan** | Bahagian **3–5** membezakan (**S**) keperluan / teks sumber, (**I**) cadangan interpretasi pemilik untuk semakan, dan **[I-proposed]** syarat tambahan yang **bukan** ayat literal dalam Implementation Scope Approval v1.0. Interpretasi **tidak** menggantikan teks sumber sehingga pemilik mengadopsinya. |
| **UNKNOWN / NOT VERIFIED** | Semua penemuan **UNKNOWN**, **NOT VERIFIED**, **PENDING**, dan status gate **NOT COMPLETE** dalam dokumen sumber **dikekalkan** — dokumen ini **tidak** menutup atau menaik taraf mana-mana baris bukti. |
| **Kelulusan formal** | **S6**, **G0-6**, dan **S7** kekal **perbincangan pemilik sahaja** dalam konteks audit Phase K — **bukan** rekod kelulusan atau tandatangan dalam fail ini. |

---

## 2. Latar belakang dan rujukan sumber

### 2.1 Konteks

Phase K kekal **NOT COMPLETE**. **K-Gate 0** dan **K-Gate 1** kekal **NOT COMPLETE** (Master **v2.7** §8; Sign-off pack **v1.3** §4). **RR-01–RR-12** **ACCEPT RISK** telah **direkod** (2026-12-17); semua tandatangan RR **PENDING**. Perbincangan pemilik (**bukan** tandatangan formal): S6 **APPROVE** (OQ sedia ada), G0-6 **RECONFIRM** (baseline Phase J), S7 **CLARIFY**.

### 2.2 Dokumen sumber utama

| Dokumen | Versi / status | Peranan |
|---------|----------------|---------|
| Master Owner Package | **v2.7** | §7 OQ; §8 G0/G1; §9 sempadan **A–G**; §10 sign-off |
| Owner Sign-off Readiness Pack | **v1.3** | **S6**, **S7** |
| Implementation Scope Approval | **v1.0** | §2 P1–P5; §3–§6 — **AWAITING OWNER SIGNATURE** |
| K-Gate 1 Readiness Report | **v1.7** | G1-6: VM **CONFIRMED**; Origin integration CI **NOT VERIFIED** |
| Owner Decision Addendum | **v1.0** | OQ rekod; Authorization scope |
| Owner Decision Package | **v1.0** | §5 OQ sign-off (pending) |
| Owner Gate Preparation | **v1.0** | K-Gate 0–1; migration **not authorized until K-Gate 2** |
| Phase J owner review audit | **v1.0** | **VERIFIED — APPROVED FOR OWNER REVIEW**; ops **NOT VERIFIED** |
| G1-5 Staging Ops Outline | **v1.0** | **OUTLINE ONLY** |
| Interpretasi sejarah | **v1.0** | Draf awal (fail berasingan, tidak diubah) |

### 2.3 Asas skop (sumber)

- MDR **§14**: Phase K **NOT AUTHORIZED FOR IMPLEMENTATION** sehingga kelulusan pemilik berasingan.
- Implementation Scope **§1**: Tandatangan meluluskan **skop** §3 — **bukan** cutover/migrate/retirement automatik.
- Master **§9**: **C** (OQ) ≠ **D** (implementation scope) ≠ **E–G** (ops staging/production, retirement).

---

## 3. Interpretasi P1–P5

Legenda: **(S)** sumber · **(I)** interpretasi cadangan · **[I-proposed]** tambahan pemilik — **bukan** teks literal Implementation Scope v1.0.

### P1 — Phase J sebagai baseline perancangan

**(S)** Implementation Scope **§2 P1**; Master **§8 G0-6**; Phase J audit §1 (**APPROVED FOR OWNER REVIEW**; ops/shared DB **NOT VERIFIED**).

**(I)** Phase J sebagai **planning baseline**; **UNKNOWN** / **NOT VERIFIED** kekal. G0-6 reconfirm **PENDING** sehingga direkod formal (contohnya ☐ P1 §2 Implementation Scope).

### P2 — S6 dan S7 sebagai kelulusan berasingan

**(S)** Implementation Scope **§2 P2**: “K-Gate 0 decisions **recorded**”; ☑ Policy recorded ☐ Signed. Master **§7**: **Recorded ≠ signed.** Master **§9**: kategori **C** (OQ) ≠ **D** (scope). Sign-off **S6** / **S7** berasingan (pack **v1.3** §2).

**[I-proposed]** *(bukan keperluan literal dalam Implementation Scope Approval v1.0):* Pemilik mencadangkan **S6** (tandatangan formal OQ **OQ-5 – OQ-9d**) **ditandatangani dan bertarikh** sebelum skop **S7** dianggap **actionable** untuk tujuan perancangan implementasi. Cadangan ini **mengetatkan** P2 sumber (“recorded”) kepada “signed S6” — **tidak** mengubah teks Implementation Scope melainkan pemilik mengadopsi lampiran ini kelak.

**(I)** **S6** dan **S7** kekal **kelulusan berasingan** (OQ vs implementation scope). **Kedua-duanya tidak** membenarkan operasi **staging** atau **production** (migrate, bootstrap, flag, deploy, cutover, token/route retirement) — Master **§9 E–F**; Implementation Scope **§4**.

### P3 — Integration baseline, P3, dan G1-6 (berasingan)

**(S)** Implementation Scope **§2 P3**: “ACC merged or integration branch agreed — **PR / CI green**.” K-Gate **v1.7** §10.1: cawangan integrasi **`main`** post-ACC; §10.3–§10.4: Origin integration CI **NOT VERIFIED**; **G1-6 overall NOT COMPLETE**. Gate-prep **§5 G1-6**: ujian automatik hijau pada cawangan integrasi.

**(I)** Tiga konsep **berasingan** — jangan dicampuradukkan:

| Konsep | Maksud | Status semasa (sumber) |
|--------|--------|-------------------------|
| **Integration baseline** | Pemilik bersetuju cawangan integrasi (kini **`main`** post-merge, K-Gate §10.1) sebagai asas perancangan Phase K | Boleh direkod untuk perancangan; **bukan** bukti CI hijau |
| **P3 precondition** | Memenuhi teks sumber P3 memerlukan bukti yang memuaskan keperluan asal **“PR / CI green”** (Implementation Scope §2 P3), **bukan** sekadar persetujuan nama cawangan | **NOT VERIFIED** untuk Origin integration CI pada laluan merge (K-Gate §10.3) |
| **G1-6 gate criterion** | Kriteria gate **G1-6** matriks tersendiri (Master §8; K-Gate §2) — platform + legacy tests green dengan bukti yang boleh diterima untuk penutupan gate | **NOT COMPLETE** / Origin CI **NOT VERIFIED** |

**(I)** Persetujuan bahawa **`main`** ialah **integration baseline** **tidak** membuktikan **CI green** dan **tidak** menutup **G1-6**. **Origin integration CI** kekal **NOT VERIFIED** sehingga disokong oleh bukti (contohnya Origin CI lulus pada merge path) atau **explicit owner-approved alternative** bertulis dengan lampiran bukti (contohnya log ujian pada commit `main` yang dinyatakan). VM PHPUnit/npm **CONFIRMED** (K-Gate §10.2) **tidak**, dengan sendirinya, menutup **G1-6** tanpa keputusan pemilik bertulis.

### P4 — Pelan staging ops-ready

**(S)** Implementation Scope **§2 P4**; Master **§8 G1-5**; G1-5 Outline **OUTLINE ONLY**; Master **§9 E**.

**(I)** **P4** = pelan **ops-ready** diluluskan bertulis; kelulusan pelan **≠** pelaksanaan. **G1-5 NOT COMPLETE** sehingga pelan wujud + diluluskan.

### P5 — Semakan inventori (P5) vs gate G1-1 (berasingan)

**(S)** Implementation Scope **§2 P5**: “External consumer inventory **reviewed**” — `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`. **G1-1** (berasingan): Master **§8**; gate-prep **§5 G1-1**; Sign-off **S1–S3**; **ACK-E1–E12**; R-register; formal RR sign-off.

**(I)** **P5** (precondition Implementation Scope §2) bermaksud pemilik telah **menyemak** inventori pengguna luaran dan bukti E1–E12 yang berkaitan — **satu** keperluan prasyarat, **bukan** keseluruhan gate **G1-1**.

**(I)** **G1-1** kekal **gate penerimaan berasingan** dengan keperluan sendiri: **ACK-E1–E12** (Master §4), semakan **R-01–R-15** (§10.2), ratifikasi tandatangan **RR-01–RR-12** (**S1** / §10.3), serta keperluan inventori/risiko sisa mengikut Master §8 dan gate-prep §5 G1-1. Dokumen ini **tidak** mengembangkan atau mentakrif semula **P5** sebagai keseluruhan **G1-1**.

**(I)** **RR-01–RR-12 ACCEPT RISK** (direkod) **tidak** menggantikan **ACK-E**, **tidak** menggantikan semakan R-register, **tidak** melengkapkan **G1-1**, dan **tidak** menutup **UNKNOWN** / **NOT VERIFIED**. **G1-1** kekal **NOT COMPLETE** (Master §8).

---

## 4. Sempadan dokumentasi, perancangan, dan “implementation starts”

### 4.1 Aktiviti dokumentasi dan persediaan **(S + I)**

**(S)** Addendum **Authorization scope**: repository analysis dan documentation updates dalam sempadan sedia ada. Implementation Scope **§1**: implementation beyond repository analysis **NOT AUTHORIZED** until signed.

**(I)** Aktiviti berikut ialah **dokumentasi / persediaan**, bukan “implementation starts”: **repository analysis**, read-only verification, audit documentation, gate checklists, kemas kini draf audit Phase K, **semakan** inventori (P5), dan **draf** pelan migration/rollback atau G1-5 (outline → ops-ready **draft**).

**(I)** **Menyediakan atau menyemak draf** pelan migration/rollback **tidak** meluluskan pelan tersebut. **Kelulusan pemilik** pelan ops-ready (**P4**) adalah **berasingan** daripada kebenaran **pelaksanaan** (Master **§9 E**). **Tiada** migrate, bootstrap, flag enablement, deployment, atau tindakan production dibenarkan oleh dokumen interpretasi ini.

### 4.2 Definisi “implementation starts” **(I — cadangan)**

**“Implementation starts”** bermaksud apabila kerja **substansif** kod atau konfigurasi yang **dimaksudkan** untuk melaksanakan workstream **K1–K5** (MDR §14; Implementation Scope §3) **bermula**, termasuk:

- penulisan atau pengubahan kod/auth/policy/security remediation untuk penghantaran Phase K; dan
- **penyediaan atau penyerahan** pull request (PR) implementasi K1–K5,

**tanpa** mengira sama ada perubahan tersebut telah **merged** ke cawangan integrasi. **Merge** adalah bukti aliran kerja, **bukan** definisi tunggal permulaan implementasi.

### 4.3 S7, P1–P5, dan kebenaran bertulis **(I — cadangan)**

**Menandatangani S7 sahaja** **tidak** boleh ditafsirkan sebagai kebenaran untuk **memulakan** implementasi sebelum:

1. prasyarat **P1–P5** Implementation Scope §2 dipenuhi mengikut tafsiran pemilik yang diadopsi; dan  
2. **kebenaran bertulis** pemilik untuk subset K1–K5 yang dibenarkan (jika ada), mengikut gate yang berkenaan.

**[I-proposed]** S6 ditandatangani sebelum S7 **actionable** (§3 P2) adalah syarat perancangan pemilik tambahan, **bukan** pengganti P1–P5.

### 4.4 K3 dan K5 **(S + I)**

**(S)** Gate-prep **§5.2**: migration **not authorized until K-Gate 2**. Implementation Scope **§5** K-Gate 2.

**(I)** **K3** (consumer migration **execution**) tertakluk **K-Gate 2** dan kebenaran persekitaran. **K5** (staging verification, browser role-matrix) tertakluk **separate staging authorization** — **tidak** tersirat daripada S7 atau kelulusan pelan P4.

---

## 5. Pengecualian kebenaran

Senarai **explicitly excluded** melainkan kelulusan berasingan (Implementation Scope **§4**; Master **§9**; MDR **§14**). Dokumen ini **tidak** memberi kebenaran:

Shared DB migrations · platform superuser bootstrap (real env) · `PLATFORM_STAFF_API_ENABLED` · staging/production deployment · production cutover · `LEGACY_BEARER_TOKEN` removal / legacy route retirement · **K-Gate 3** retirement · **OQ-9d** deletion **job** implementation/execution (polisi ≠ job).

---

## 6. Hubungan dengan gate (tiada gate ditanda lengkap)

| Unsur | G0-6 | G1-1 | G1-5 | G1-6 | K-Gate 0 | K-Gate 1 | K-Gate 2 |
|-------|------|------|------|------|----------|----------|----------|
| P1 Phase J baseline | reconfirm **PENDING** | — | — | — | G0-6 **NOT COMPLETE** | — | — |
| P2 / [I-proposed] S6 before S7 actionable | — | — | — | — | G0-1–G0-4 sign **PENDING** | — | — |
| P3 baseline vs PR/CI vs G1-6 | — | — | — | **NOT COMPLETE**; Origin CI **NOT VERIFIED** | P3 (bukti CI) open | G1-6 open | — |
| P4 ops-ready plan | — | — | **NOT COMPLETE** | — | — | G1-5 | exec → ops **not authorized** |
| **P5** inventory **reviewed** | — | — | — | — | — | prasyarat P5 | — |
| **G1-1** gate (ACK-E, R, RR sign) | — | **NOT COMPLETE** | — | — | — | G1-1 | — |
| G1-2–G1-4 ack | — | — | — | — | — | ack **PENDING** | — |
| S7 scope (jika ditandatangani kelak) | — | — | — | — | G0-5 **PENDING** | — | — |
| K3 execution | — | — | — | — | — | prereq | **not reached** |

**K-Gate 0 complete?** **NO**. **K-Gate 1 complete?** **NO**. **K-Gate 2:** **not reached**.

### 6.1 Lampiran S7 kelak (cadangan — tiada tandatangan dalam draf ini)

Rujuk §3–§4 dokumen ini; **tiada** tandatangan, kotak ☑ lengkap, atau gate closure dalam fail draf.

---

## 7. Keputusan pemilik tertunggak

| # | Item | Status (sumber) |
|---|------|-----------------|
| 1 | **S6** formal | Direkod ☑ · Sign ☐ · **perbincangan APPROVE — bukan tandatangan** |
| 2 | **G0-6** / P1 | **Assumed** · reconfirm **PENDING** · **perbincangan RECONFIRM — bukan tandatangan** |
| 3 | **S7** formal | **AWAITING OWNER SIGNATURE** · **perbincangan CLARIFY — bukan tandatangan** |
| 4–8 | **G1-1 – G1-6**, E6, ops, OQ-9d job, permit PR bertulis | Semua **PENDING** / **NOT COMPLETE** / **not reached** seperti v1.0 §7 |

---

## 8. Sejarah perubahan

| Versi | Tarikh | Ringkasan |
|-------|--------|-----------|
| **1.1** | 2026-12-17 | Pisahkan P5 vs G1-1; perjelas P3 (baseline / P3 / G1-6); label [I-proposed] P2; definisi implementation starts (PR/merge); sempadan dokumentasi/perancangan; ganti 触发 (v1.0) dengan **memulakan**; tiada kelulusan direkod. |
| **1.0** | 2026-12-17 | Draf awal (fail berasingan `…-v1.0.md`, tidak diubah). |

---

## Rujukan silang pantas

| Istilah | Dokumen |
|---------|---------|
| **S6 / S7** | Sign-off pack **v1.3** §2 |
| **P1–P5** | Implementation Scope **§2** |
| **P5 vs G1-1** | §2 P5 vs Master **§8 G1-1**, gate-prep **§5 G1-1** |
| **K-Gate 0–2** | Implementation Scope **§5**; MDR **§14** |

**Penafian:** **DRAFT — FOR OWNER REVIEW ONLY.** **Tidak** mengubah MDR v1.2 atau Implementation Scope v1.0. **Tidak** rekod kelulusan S6, G0-6, atau S7.