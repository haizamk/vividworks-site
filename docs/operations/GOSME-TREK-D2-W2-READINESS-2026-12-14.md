# GOSME — Trek D2: W2 async readiness (tanpa aktivasi prod)

**Tarikh:** 14 Dis 2026  
**Gate:** **OD-5** / [I4.31](./I4.31-W2-ASYNC-PRODUCT-POSITION-2026-12-09.md) — **tiada** perubahan production dalam Trek D.

---

## Keadaan disahkan (2026-12-14 UTC)

| Komponen | Nilai |
|----------|--------|
| W1 sync `fg1kGKB6ciYADxu9` | Aktif (n8n) |
| W2 async `sdbCW1olkS0QeMFf` | **`active: false`** |
| Webhook W2 (jika diaktifkan kelak) | `POST https://n8n.vividai.my/webhook/vividai/design-agent-async` |
| Laravel callback | `POST https://api.vividworks.my/api/ai/design-callback` + `X-VividAI-Callback-Token` |
| W2 callback dalam workflow semasa | Menghantar ke **staging** API sahaja (`api-staging.vividworks.my`) |

---

## Sebelum owner hidupkan W2 (checklist)

1. **Keputusan produk** — SPA/Laravel mengendali generasi **pending** + notifikasi (bukan sync 202 tunggu).
2. **Env vm100** — `VIVIDAI_CALLBACK_TOKEN` prod dipadankan dengan n8n credential callback.
3. **URL forward** — Laravel forward ke W2 (bukan W1) — konfig berasingan daripada Gate 2 W1 forward.
4. **Staging E2E** — satu larian penuh: async accept → callback → SiteSpec pada projek ujian.
5. **Kuota / ENT-FREE-1** — semak sama ada satu permintaan async = satu kuota penjanaan.
6. **Publish workflow** — **inactive** di n8n; **publish** di UI n8n hanya selepas (1)–(5) lulus.

---

## Apa Trek D2 *tidak* buat

- Tidak `publish` workflow W2
- Tidak mengubah `main` Laravel forward prod
- Tidak mengaktifkan laluan pelanggan async di `gosme.my`

**Rujukan staging:** `I4-W1-STAGING-RUNBOOK.md`, `GOSME-W1-STAGING-AND-PROD-COMPLETION-STEPS-2026-12-14.md`.