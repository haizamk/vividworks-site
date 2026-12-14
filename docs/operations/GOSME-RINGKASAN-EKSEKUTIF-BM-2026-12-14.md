# GOSME — ringkasan eksekutif (Bahasa Malaysia)

**Tarikh:** 14 Disember 2026  
**Untuk:** Khairul / pemegang kepentingan / perunding (ChatGPT)  
**Spesifikasi teknikal penuh (Inggeris, lengkap):** [`GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md`](./GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md)  
**Postur pelancaran:** [`GOSME-LAUNCH-STATE-2026-12-14.md`](./GOSME-LAUNCH-STATE-2026-12-14.md)

---

## 1. Apa yang sudah dibina

**GOSME** ialah produk bina laman web SME: pelanggan daftar di **`gosme.my`**, jalankan wizard + AI (W1), pratonton dalam Studio, sunting visual (Grapes — simpan draf), dan terbit ke **`https://nama-anda.gosme.my`**.

| Lapisan | Keadaan hari ini |
|---------|------------------|
| **Aplikasi pelanggan** | `gosme.my` — log masuk, wizard, papan pemuka, editor, pratonton |
| **API perniagaan** | `api.vividworks.my` (pelayan produksi vm100, pangkalan data Central PostgreSQL) |
| **Penghantaran laman terbit** | Cloudflare Worker + storan R2/KV untuk semua `*.gosme.my` |
| **AI reka bentuk (sync)** | **Aktif** pada production (Gate 2/3 lulus) |
| **Pilot pemilik** | **https://ayamkhairul.gosme.my/** — aliran penuh daftar → jana → terbit |
| **B7 — amaran Gmail (n8n)** | **SELESAI** 14 Dis — workflow Alert Notify **published** + E2E hantar ke `vpsrush@gmail.com` |

**VividWorks** (`vividworks.my`) kekal jenama induk / pemasaran; **GOSME** ialah app SaaS utama untuk pembina laman ini.

---

## 2. Di mana ia berjalan (ringkas)

| Peranan | Host / domain |
|---------|----------------|
| App GOSME + build imej API | VPS pratinjau Coolify **`51.79.159.241`** |
| API production | **vm100** (Docker di belakang nginx) |
| Pangkalan data | **Central PostgreSQL** (hub; bukan Supabase untuk operasi) |
| Automasi AI & amaran | **n8n.vividai.my** |
| Edge pelanggan | **Cloudflare** (zon `gosme.my`) |

Staging: API `api-staging.vividworks.my` dan laman demo `demo-{nama}.gosme.my`.

---

## 3. Apa pelanggan boleh buat (production)

| Langkah | Siap? |
|---------|-------|
| Daftar, sah e-mel, log masuk | Ya |
| Onboarding + cipta projek | Ya |
| Penjanaan reka bentuk AI (pelan percuma: **1** kali) | Ya |
| Pratonton HTML dalam Studio | Ya |
| Editor Grapes (warna templat + **simpan draf** ke API) | Ya |
| Terbit slug `.gosme.my` | Ya |

**Belum wajib:** editor mesti sunting sebelum terbit (keputusan **OD-8 = tidak**). Suntingan Grapes disimpan sebagai **draf HTML**, bukan semula tulis SiteSpec JSON.

---

## 4. Keselamatan operasi & data

- Kredensial (**kata laluan DB, kunci SSH, token R2**, dll.) disimpan dalam Cursor/GitHub Secrets — **jangan** dimuat naik ke chat.  
- Ejen dan ChatGPT patut guna **nama** pembolehubah sahaja.  
- Migrasi pangkalan data production memerlukan **kebenaran penyelenggaraan** eksplisit.  
- Laluan rollback Supabase kekal di pelayan untuk kecemasan; **bukan** operasi harian.

---

## 5. Apa yang masih belum / ditangguh

| Item | Kenapa |
|------|--------|
| **Harga, Grow-Pro, bil** | Trek D4 — sesi produk dengan ChatGPT |
| **Grapes ↔ SiteSpec penuh** | Keputusan produk; MVP guna draf HTML |
| **AI async (W2)** | Sengaja **mati** — perlu keputusan OD-5 + ujian staging |
| **Domain sendiri pelanggan** (luar `*.gosme.my`) | Belum dalam skop |
| **Monitor Uptime Kuma (UI)** | Dipasang; konfigurasi UI pilihan (OD-13) |
| **Pelanggan luar sign-off** | Hanya pilot pemilik setakat ini |

---

## 6. Pantauan & insiden

- Kesihatan API: n8n (5 min) + cron vm100 + webhook ops.  
- **B7 Gmail (tutup — jangan ulang publish/credential):** `POST …/webhook/gosme-ops-alert` → **GOSME - Alert Notify (email)** (`SbKCCgc6OpKVaoo8`) → **Gmail LIVE** — bukti `GOSME-N8N-GMAIL-PUBLISH-2026-12-14.md`.  
- Laluan terbit: ujian sintetik **harian** pada vm100 (B3).  
- Runbook: `GOSME-G-ALERT-RUNBOOK`, `GOSME-G-RTO-RUNBOOK`, `GOSME-STUDIO-FAILURE-QUICK-RUNBOOK`.

Semakan pantas URL (tanpa login):

```bash
./docs/infrastructure/scripts/gosme-redundancy-http-check.sh
```

(Status terakhir direkod dalam spesifikasi teknikal penuh.)

---

## 7. Seterusnya (cadangan perbincangan dengan ChatGPT)

1. **Model harga & had pelan** (free vs berbayar) — selari OD-3 sedia ada.  
2. Sama ada **W2 async** diperlukan sebelum skala.  
3. Roadmap **editor → SiteSpec** vs kekal draf HTML.  
4. SLA sokongan & amaran tambahan (Telegram, Kuma UI).

Semua cadangan teknikal deploy mesti merujuk skrip dalam repo dan **§18 larangan** dalam dokumen teknikal penuh.

---

## 8. Rujukan satu muka surat

| Dokumen | Tujuan |
|---------|--------|
| `GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md` | Inventori host, domain, API, siap/belum, arahan ChatGPT |
| `GOSME-LAUNCH-STATE-2026-12-14.md` | Keputusan pelancaran Dis 14 |
| `GOSME-OWNER-DECISIONS-2026-12-12.md` | Register OD-8, OD-11, staging browse, dll. |
| `GOSME-PILOT-SIGNOFF-ayamkhairul-2026-12-14.md` | Bukti pilot production |

---

*Dikemas kini bersama snapshot teknikal `main` @ semasa commit fail ini.*