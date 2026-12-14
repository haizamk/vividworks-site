# GOSME Studio — runbook ringkas (gagal penjanaan / pratonton / terbit)

**Untuk:** Khairul / ops semasa pilot `gosme.my`  
**API:** `https://api.vividworks.my`  
**SPA:** `https://gosme.my`

---

## 1. Penjanaan reka bentuk (W1) gagal atau tertahan

| Gejala | Semak | Tindakan |
|--------|-------|----------|
| Kuota percuma | Mesej `quota.generation` | Jangkaan ENT-FREE-1; naik taraf / OD-3 |
| 409 request_id | Wizard console / sessionStorage intent | Mulakan cubaan wizard baharu (`?new=1`) |
| invoking lama | `GET /api/projects/{id}` latest generation | Tunggu / semak W1 n8n; **W2 OFF** — tiada callback async |
| 503 design agent | n8n W1 execution | `GOSME-G-ALERT-RUNBOOK`; jangan hidupkan W2 tanpa D2 checklist |

---

## 2. Pratonton / Grapes tiada gaya atau hitam

| Gejala | Semak | Tindakan |
|--------|-------|----------|
| Pratonton kosong | `POST …/render` kemudian `GET …/preview/pages/index.html` | Auth + generation `has_sitespec` |
| Grapes tanpa CSS | Build `grapes_api_save=1` | Redeploy SPA; hard refresh |
| Tajuk `h2` hitam | Draf lama tanpa CSS | Muat semula tanpa draf atau simpan draf selepas fix CSS |

---

## 3. Simpan draf Grapes gagal

| HTTP | Punca | Tindakan |
|------|-------|----------|
| 401 | Sesi tamat | Log masuk semula |
| 422 `sitespec_missing` | Tiada SiteSpec | Selesaikan penjanaan dahulu |
| 404 | API lama | Deploy API + `migrate` `grapes_editor_draft` |

---

## 4. Terbit ke `{slug}.gosme.my` gagal

Ikut **GOSME-G-ALERT-RUNBOOK** §4 dan `GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md`.

Synthetic harian: vm100 `prod-gosme-b3-publish-alert-wrapper.sh` (03:00 UTC).

---

## 5. Rujukan pantas

- Launch posture: `GOSME-LAUNCH-STATE-2026-12-14.md`
- Smoke Studio: `GOSME-PROD-SMOKE-E2E-STUDIO-2026-12-14.md`
- Grapes API: `GOSME-GRAPES-DRAFT-API-2026-12-14.md`