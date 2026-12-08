# Konsultasi ChatGPT (Guru) — keutamaan I3 vs Dockerfile / Coolify

**Tarikh:** 8 December 2026 (MYT)  
**Guna:** salin **Konteks** + **Soalan utama** ke ChatGPT; lampirkan `CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-08.md` jika perlu.  
**Repo:** `khairul-haizam/vividworks-site` `main` @ `02d002d` (PR #42 merged)

---

## Konteks (paste ke ChatGPT)

```text
Projek: VividWorks — canonical repo khairul-haizam/vividworks-site (mirror haizamk/vividworks-site).

Infra: Central PostgreSQL 18 (staging + prod on hub). Supabase ops disengaged; rollback files only.

SELESAI:
- I1 production (A6) api.vividworks.my
- I2 dalam main (tenant, membership, subscription free, projects) — PR #40
- Staging API api-staging.vividworks.my @ image b8fefc2 (via stitch sync + Coolify redeploy)
- I2 acceptance D1–D7 HTTP PASS (8 Dec)
- I2 parallel onboarding smoke: 4 concurrent POST /api/onboarding → 1 tenant (PASS)
- I3 SPIKE sahaja (tiada kod): F1 POST /api/ai/design-generations masih AWAM pada staging

COOLIFY STAGING:
- Build source masih haizamk/stitch-vividworks branch vividworks/development-stitch
- Repoint ke vividworks-site BLOCKED: repo kanonikal tiada Laravel multi-stage Dockerfile + docker/ (top-level file ialah marketing Node sahaja)
- Interim: sync kod dari main → stitch sebelum redeploy (contoh b8fefc2)

I3 cadangan (spike):
- Route: auth:sanctum + verified pada design-generations
- Sebelum invoke: Project milik tenant user (projects.project_id) — D-TENANT-RES, D-EMAIL-V, D-LEGACY-47
- Callback /api/ai/design-callback kekal secret-auth; n8n W1 tidak ubah body

PROD I2: checklist draft sahaja; G5 belum — 8 migrations, tiada jadual I2 di prod.

FORK KEPUTUSAN (minta Guru):
Pilihan A — Implement I3 di main, sync stitch, redeploy staging, uji B1–B6
Pilihan B — Port Dockerfile + docker/ dari stitch ke vividworks-site, repoint Coolify ke main, kemudian I3
Pilihan C — Parallel (dua track): Dockerfile PR + I3 PR bertindih — nyatakan risiko drift

Khairul (owner) + Cursor Cloud Agent menunggu arahan bertulis sebelum kod/deploy seterusnya.
```

---

## Soalan utama untuk Guru

1. **Keutamaan:** Antara A / B / C di atas, mana satu untuk **minggu ini**, dan mengapa? Beri urutan langkah bernombor (max ~6 langkah).

2. **I3 legacy:** Untuk `project_id` tanpa baris `projects` (50 generations lama di staging) — adakah **403 ketat** untuk semua invoke baru sudah cukup, atau perlu pengecualian staging untuk n8n/ujian dalaman?

3. **Prod I2 vs I3:** Adakah **G3** (I3 staging sebelum prod I2 migrate) wajib, atau boleh prod I2 dulu dengan F1 masih tertutup pada prod?

4. **Coolify SoT:** Adakah stitch-vividworks masih dibenarkan sebagai build relay jangka pendek, atau Guru mahu **wajib** kanonikal `vividworks-site` sebelum I3 merge?

5. **Kelulusan gate:** Apakah teks approval yang Khairul patut beri Cursor untuk task seterusnya? (contoh: "AUTHORIZED: I3 staging implementation only")

---

## Rujukan fail dalam repo (untuk Guru / Khairul)

| Topik | Path |
|-------|------|
| Handoff ringkas | `docs/operations/CHATGPT-HANDOFF-PROJECT-STATUS-2026-12-08.md` |
| I3 spike | `docs/foundation-identity/I3-STAGING-AUDIT-REPORT.md` + `I3-API-CONTRACT-PROPOSAL.md` |
| Coolify block | `docs/foundation-identity/I2-COOLIFY-SOURCE-CONSOLIDATION-NOTE.md` |
| Prod I2 draft | `docs/foundation-identity/I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md` |

---

## Ruang jawapan Guru (isi selepas konsultasi)

| Soalan | Keputusan |
|--------|-----------|
| 1 Prioriti A/B/C | |
| 2 Legacy F1 | |
| 3 Prod I2 vs I3 | |
| 4 Coolify SoT | |
| 5 Teks approval Cursor | |