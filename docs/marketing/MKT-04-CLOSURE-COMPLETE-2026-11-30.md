# MKT-04 — Penutupan (COMPLETE)

**Status:** **COMPLETE** — marketing production minimum go-live  
**Tarikh tutup:** 30 November 2026  
**Diluluskan tutup:** Khairul (arahan agent: tutup MKT-04, kemas kini docs sahaja — tiada deploy)

---

## Production canonical

| Medan | Nilai |
|-------|--------|
| URL | `https://vividworks.my` |
| Release tag | `marketing-prod/v2026.12.07.2` (I1 A6 G8 — reset/forgot UI + `VITE_LARAVEL_API_URL`) |
| Git SHA (label VPS) | `83bcbe5` (+ docs on `main` @ `e4da340`) |
| Contact (VITE) | `support@vividworks.my` |
| Container | `vividworks-prod-site` @ `51.79.159.241` |
| Inquiries | File storage, volume `vividworks-prod-inquiries-data` → `/app/data` |
| Build env (VPS) | `~/vividworks-prod/production-build.env` — `VITE_LARAVEL_API_URL=https://api.vividworks.my` |
| Deploy | Git tag + **workflow_dispatch** apex only (tag `push` auto-deploy disabled 7 Dec 2026) |

**Arkib MKT-04 asal:** `marketing-prod/v2026.11.29.1` @ `5f8fa7b`, image `vividworks-prod:20261129T132447Z`.

---

## Tahap A–F — ringkasan tutup

| Tahap | Result |
|-------|--------|
| A | Merge PR #13 / MKT-03R ke `main` |
| B | Tag + GHA production |
| C | Candidate smoke (agent); mount verified SSH — restart test **deferred** |
| D | Apex `vividworks.my` + `approved-by-owner` |
| E | TLS/smoke + **Cloudflare Full (strict)** verified (MKT-04E read-only audit, 2026-11-29) |
| F | VITE pipeline + `support@` secret |

**Nota:** Laporan audit berasingan (fail artifak, tidak semua dalam repo): MKT-04E Cloudflare SSL, MKT-04C SSH ops — disertakan dalam [GURU-AUDIT-HANDOFF](./MKT-04-GURU-AUDIT-HANDOFF-2026-11-29.md).

---

## Ops backlog (bukan sebahagian MKT-04)

Item ini **tidak** menyekat penutupan; trek baharu (contoh MKT-05 atau tiket ops):

1. **Restart persistence test** — ✅ [MKT-05-OPS-RUN](./MKT-05-OPS-RUN-2026-11-30.md) (2026-11-30).
2. **Deploy tag kedua + ujian rollback** — ✅ dual-tag + pulihan apex (GHA); rollback-on-fail kekal harness sahaja.
3. **Candidate + apex (build sama)** — ✅ MKT-06 + `marketing-prod/v2026.11.30.1`.
4. **CF hardening** — `always_use_https`, `min_tls_version` (pilihan).
5. **`VITE_SAAS_*`** — apabila URL platform siap.
6. **E-mel inquiry automatik** (Resend / foundation) — trek produk berasingan.

---

## Rujukan dokumen

- Checklist induk (ditandakan COMPLETE): [MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md](./MKT-04-VIVIDWORKS-MARKETING-GO-LIVE-CHECKLIST.md)
- Handoff ChatGPT: [MKT-04-GURU-AUDIT-HANDOFF-2026-11-29.md](./MKT-04-GURU-AUDIT-HANDOFF-2026-11-29.md)
- Run logs: STAGE-C / D / E / F agent runs (2026-11-29)