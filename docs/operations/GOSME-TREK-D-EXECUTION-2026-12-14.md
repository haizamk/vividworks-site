# GOSME — Trek D (post Grapes/C), 2026-12-14

**Skop:** D1–D3 daripada cadangan parallel trek; **D4 (billing / Grow-Pro)** **dikecualikan** — harga & fungsi komersial dibincang di luar repo.

| Item | Status | Bukti / fail |
|------|--------|----------------|
| **D1** Grapes → API | **DONE (MVP draf)** | PR #96, overlay render; OD-8 **N** — bukan SiteSpec revision |
| **D2** W2 / n8n async | **READINESS + verify OFF** | `GOSME-TREK-D2-W2-READINESS-2026-12-14.md`; n8n `sdbCW1olkS0QeMFf` **active: false** |
| **D3** Alerting redundancy | **PARTIAL** | n8n+B3 live; `gosme-redundancy-http-check.sh` **6/6 OK** (2026-12-14); Kuma UI optional |
| **D4** Billing / pelanggan | **DEFERRED** | Owner + ChatGPT |

---

## D1 — Grapes simpan ke API

**Dipersetujui untuk launch (bukan spike kosong):**

- `GET/PUT /api/generations/{id}/grapes-draft`, migrasi `grapes_editor_draft`
- SPA: muat pratonton + CSS templat, **Simpan draf**, warna tema `h2`
- Terbitan: render SiteSpec + overlay draf pada `pages/index.html`

**Sengaja luar skop (keputusan produk / ChatGPT):**

- Round-trip **SiteSpec JSON** daripada Grapes
- **OD-8 = Y** (wajib edit sebelum publish)

Rujukan: `GOSME-GRAPES-DRAFT-API-2026-12-14.md`, `GOSME-GRAPESJS-SPIKE-INSTALL-GUIDE-2026-12-14.md`.

---

## D2 — W2 async

Production **kekal sync W1**; W2 **tidak** diaktifkan tanpa keputusan **OD-5** berasingan.

---

## D3 — Redundancy (Kuma)

**OD-13:** Kuma UI **tidak wajib** untuk LAUNCH-READY-1; n8n + vm100 cron adalah laluan utama.

Owner boleh tambah monitor Kuma mengikut `GOSME-UPTIME-KUMA-2026-12-12.md` (dikemas kini 2026-12-14).

Skrip jarak jauh (tanpa UI): `gosme-redundancy-http-check.sh`.

---

## Runbook ringkas Studio

`GOSME-STUDIO-FAILURE-QUICK-RUNBOOK-2026-12-14.md` — penjanaan, pratonton, Grapes draf, terbitan.