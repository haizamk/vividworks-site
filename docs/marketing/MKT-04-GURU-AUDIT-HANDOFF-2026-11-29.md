# MKT-04 — Audit handoff (ChatGPT / Guru)

**Untuk:** Khairul → salin/forward ke ChatGPT untuk konteks bersambung  
**Repo:** `khairul-haizam/vividworks-site` (Origin) · mirror GitHub `haizamk/vividworks-site`  
**Tarikh audit:** 29 November 2026 (UTC)  
**Status MKT-04:** **COMPLETE** — 30 November 2026 ([penutupan](./MKT-04-CLOSURE-COMPLETE-2026-11-30.md))  
**Skop:** Laman marketing **`vividworks.my`** pada VPS `51.79.159.241` — **bukan** Laravel API `api.vividworks.my`

---

## 1. Ringkasan eksekutif

Marketing production **live** pada apex:

- `https://vividworks.my/` — **200**
- `https://vividworks.my/api/health` — **200**, storan inquiry **file** + volume Docker
- `https://www.vividworks.my/` — **301** ke apex (Cloudflare)
- Preview `https://preview.vividworks.my` — masih **200** (tiada regresi direkod)

Aliran MKT-04 **A–F** dilaksanakan melalui agent + GHA (SSH) dalam sesi 28–29 Nov 2026. Kelulusan go-live owner: Khairul (*"Teruskan ke peringkat seterusnya"*).

**Release production semasa:** tag `marketing-prod/v2026.11.29.1`, SHA `5f8fa7b` (kod F).  
**Contact build:** `support@vividworks.my` via secret `MARKETING_VITE_CONTACT_EMAIL`; redeploy GHA [46267294550](https://github.com/haizamk/vividworks-site/actions/runs/46267294550).

---

## 2. Tahap MKT-04 — status

| Tahap | Apa | Status | Bukti / nota |
|-------|-----|--------|----------------|
| **A** | Merge PR #13 → `main` | ☑ | Merge `68f73cb` / rangkaian MKT-03R |
| **B** | Tag + workflow production | ☑ | `marketing-prod/v2026.11.28.1`, GHA berjaya |
| **C** | Smoke **candidate** | ☑ (agent) | [MKT-04-STAGE-C-AGENT-RUN-2026-11-29.md](./MKT-04-STAGE-C-AGENT-RUN-2026-11-29.md) — volume/SSH ☐ |
| **D** | Go-live apex (`approved-by-owner`) | ☑ | GHA [46261323711](https://github.com/haizamk/vividworks-site/actions/runs/46261323711) |
| **E** | DNS/TLS/smoke awam | ☑ | Tahap E + **MKT-04E** CF Full (strict) verified |
| **F** | VITE build, navbar, env | ☑ | [MKT-04-STAGE-F-AGENT-RUN-2026-11-29.md](./MKT-04-STAGE-F-AGENT-RUN-2026-11-29.md) |
| **Ops** | SSH read-only | ☑ | **MKT-04C** — container, labels, volume mount |

Checklist induk: [MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md](./MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md)

---

## 3. Infrastruktur & deploy

| Komponen | Nilai |
|----------|--------|
| VPS | `51.79.159.241` (`ubuntu@`) |
| Container | `vividworks-prod-site` |
| Traefik `Host()` production | `vividworks.my` |
| Candidate sslip.io | **503** selepas apex (satu host/router setiap deploy MKT-03) |
| Volume | `vividworks-prod-inquiries-data` → `/app/data` |
| Skrip remote | `/home/ubuntu/bin/vividworks-prod-deploy` |
| Workflow GHA | `.github/workflows/production-deploy.yml` |
| Secret SSH | `VIVIDPREVIEW_SSH_KEY` |
| Secret build | `MARKETING_VITE_CONTACT_EMAIL` = `support@vividworks.my` |

**Trigger production:**

- Push tag `marketing-prod/vYYYY.MM.DD.N` → deploy **candidate** sahaja  
- `workflow_dispatch` + input `ref`, `routing_host`, `go_live_approval=approved-by-owner` → apex

**Validator:** `deploy/production/validate-release-ref.sh`, `validate-routing-host.sh`  
**Ujian tempatan:** `bash deploy/production/test-mkt03r.sh` (**32/32**)

---

## 4. Kod penting (sesi ini)

| Perubahan | Fail |
|-----------|------|
| Gate apex dalam workflow | `.github/workflows/production-deploy.yml` |
| VITE bake + ops env | `Dockerfile`, `vividworks-prod-deploy.sh` |
| Contoh env VPS | `deploy/production/production-build.env.example` |
| Navbar F: Hubungi | `src/frontpage/content.ts` |
| Harness apex/candidate | `deploy/production/test-mkt03r.sh` |

**Dual repo:** Origin = sumber kerja harian; GitHub `haizamk/vividworks-site` = mirror untuk Actions. Sync: `.github/scripts/push-to-github.sh`.

---

## 5. Produk / env (F)

| Pembolehubah | Production |
|--------------|------------|
| `VITE_SITE_URL` | `https://vividworks.my` (GHA) |
| `VITE_CONTACT_EMAIL` | `support@vividworks.my` (secret GHA) |
| `VITE_SAAS_*` | Kosong → CTA ke `/akan-datang` |
| `DATABASE_URL` / `ADMIN_TOKEN` | Tidak digunakan minimum go-live |

**Navbar (MKT-03A):** frontpage one-page + `Header` halaman dalam; tambahan **Hubungi** pada frontNav.

---

## 6. Ops backlog (selepas MKT-04 COMPLETE)

Lihat [MKT-04-CLOSURE-COMPLETE-2026-11-30.md](./MKT-04-CLOSURE-COMPLETE-2026-11-30.md) — restart persistence test, rollback 2-tag, candidate host, SaaS URLs, inquiry e-mel automatik, Laravel API.

**Trek seterusnya:** foundation / API / produk — bukan marketing go-live minimum.

---

## 7. Ujian cepat (copy untuk Guru)

```bash
curl -sfS https://vividworks.my/api/health
curl -sfS -o /dev/null -w '%{http_code}\n' https://vividworks.my/contact
curl -sfS -o /dev/null -w '%{http_code}\n' https://preview.vividworks.my/api/health
```

---

## 8. Dokumen rujukan (urutan baca)

1. MKT-04 checklist (induk)  
2. STAGE-C / D / E / F agent runs (29 Nov)  
3. MKT-03 + MKT-03R (asas deploy)  
4. MKT-04-STAGE-B-GURU-DRAFT (format mesej Guru)  
5. `deploy/production/README.md`

---

## 9. Mesej siap salin untuk ChatGPT

```
MKT-04 COMPLETE (30 Nov 2026). Marketing live: https://vividworks.my — tag marketing-prod/v2026.11.29.1, SHA 5f8fa7b, contact support@vividworks.my, container vividworks-prod-site @ 51.79.159.241. CF Full (strict) verified. Ops backlog: restart volume test, SaaS VITE_*, inquiry email notify — bukan blocking.

Repo: khairul-haizam/vividworks-site (Origin); Actions: haizamk/vividworks-site. Bukan skop: api.vividworks.my (Laravel).

Dokumen: docs/marketing/MKT-04-CLOSURE-COMPLETE-2026-11-30.md
```

---

## 10. Penutupan

| Medan | Nilai |
|-------|--------|
| Status | **COMPLETE** |
| Tarikh | 2026-11-30 |
| Kelulusan | Khairul — tutup MKT-04 (docs sahaja, tiada deploy) |
| Checklist | [MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md](./MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md) |

*Dijana oleh Cursor Cloud Agent — kemas kini tag/SHA pada release production seterusnya.*