# MKT-04 — Tahap E (DNS, TLS, smoke awam)

**Tarikh:** 29 November 2026 (UTC)  
**Pelaksana:** Cursor Cloud Agent  
**Deploy asas:** Tahap D — GHA [46261323711](https://github.com/haizamk/vividworks-site/actions/runs/46261323711)  
**Tag release:** `marketing-prod/v2026.11.28.1`

---

## 1. Smoke awam (melalui Cloudflare)

| Ujian | HTTP | Catatan |
|-------|------|---------|
| `https://vividworks.my/api/health` | **200** | `ok: true`, `storage: file` |
| `GET /`, `/pricing`, `/contact` | **200** | |
| `POST /api/contact` | **201** | inquiry ujian Tahap E |
| `https://preview.vividworks.my/api/health` | **200** | tiada regresi |

**Header:** `server: cloudflare`, `cf-cache-status: DYNAMIC` — trafik proxied.

---

## 2. TLS — edge vs origin

| Laluan | Sijil `subject` | `issuer` |
|--------|-----------------|----------|
| Cloudflare edge (`vividworks.my:443`) | `CN = vividworks.my` | Google Trust Services (WE1) |
| Origin terus (`--resolve` → `51.79.159.241`) | `CN = vividworks.my` | **Let's Encrypt (YR1)** |
| Origin health terus | **200** | Traefik/router apex aktif |

**Gejala 526 (MKT-01) tidak berulang** pada semakan ini — serasi dengan **Full (strict)** dan sijil LE pada origin. Mod SSL per-host di dashboard Cloudflare **tidak dibaca API** (masih NOT VERIFIED dari panel).

---

## 3. www → apex

| Ujian | Hasil |
|-------|--------|
| `GET https://www.vividworks.my/` (no follow) | **301** `Location: https://vividworks.my/` |
| Ikut redirect | **200** pada apex `/` |

Redirect dikendalikan di **Cloudflare** (bukan middleware Traefik dalam MKT-03) — diterima untuk minimum go-live.

---

## 4. SHA / image release

| Medan | Nilai |
|-------|--------|
| Tag | `marketing-prod/v2026.11.28.1` |
| SHA sumber (deploy GHA) | `be49f7f52f2d13c8dd9e9f0101d2ed364db1f6df` |
| Label Docker (skrip) | `vividworks.git.sha` / `vividworks.release.tag` pada image `vividworks-prod-site` — **tidak disemak SSH** |

---

## 5. Kesimpulan Tahap E

**PASS (smoke + TLS fungsian):** apex boleh diakses awam dengan health, halaman, borang hubungi; origin LE; www mengarah ke apex.

**NOT VERIFIED (ops pilihan):** tetapan eksplisit SSL mode di Cloudflare UI; banding label OCI pada VPS; smoke `www` tanpa Cloudflare (DNS-only).

**Marketing live (teknikal minimum):** checklist MKT-04 boleh menandakan **E lengkap** untuk akses awam; **F** kekal untuk env/kandungan operasi.