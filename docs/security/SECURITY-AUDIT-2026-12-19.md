# Laporan Audit Keselamatan — GOSME & VividWorks

**Tarikh:** 19 December 2026 (MYT)  
**Branch:** `cursor/antigravity-redesign-f4-011b`  
**Skop:** Monorepo akar (`src/`, `server/`), Admin Control Center (`platform-staff/`), konfigurasi CORS Laravel (`laravel/config/cors.php`), dan fail terjejak git.

---

## 1. Ringkasan Eksekutif

| Semakan | Status | Nota |
|---------|--------|------|
| Fail rahsia (`.env`, `.pem`, `.key`, SSH) dalam git | **BERSIH** | Hanya `.env.example` dijejak |
| Pola kunci rahsia *hardcoded* dalam kod sumber | **BERSIH** | Tiada AWS key, Stripe live key, atau private key dijumpai |
| Sink DOM tidak selamat (`dangerouslySetInnerHTML`, `eval`, `new Function`) | **BERSIH** | Hanya 1 bacaan `doc.body?.innerHTML?.trim()` dalam `DOMParser` (`previewHtmlForEditor.ts`) |
| `platform-staff/` prod dependencies (`npm audit --omit=dev`) | **0 kerentanan** | Bersih sepenuhnya |
| Akar (`gosme.my`) prod dependencies (`npm audit --omit=dev`) | **2 amaran tinggi** | `react-router` / `react-router-dom` `7.18.4` (`GHSA-2rq8-3rm6-2w8f`, `GHSA-qhgm-jj2j-75wj`) — kesan SSR/turbo-stream; disyorkan naik taraf patch pada PR penyelenggaraan |
| Header keselamatan HTTP (`server/index.js`) | **DIPERBAIKI** | Ditambah `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` |
| Kawalan akses `server/index.js` | **BAIK** | `x-powered-by` dimatikan, `timingSafeEqual` untuk token admin, had JSON `20kb`, rate limit 8/jam pada `/api/contact` |
| Konfigurasi CORS Laravel (`laravel/config/cors.php`) | **BAIK** | `allowed_origins` diketatkan kepada domain rasmi (`gosme.my`, `FRONTEND_URL`), `supports_credentials: false`, `allowed_headers` terhad |
| Pengasingan sesi Admin Staff | **BAIK** | `platform-staff/` menyimpan token dalam **`sessionStorage`** (`gosme.platform.staff.session`), bukan `localStorage` |

---

## 2. Cadangan Pengerasan Infrastruktur (VPS, n8n, Postgres & Cloudflare)

Kerana anda menjalankan **VPS sendiri (Laravel API, n8n, PostgreSQL)** dan **Cloudflare**, ini ialah senarai semak keselamatan utama apabila kita semak VPS nanti (dengan SSH key lokal `~/.ssh/`):

1. **Cloudflare Zero Trust / Access untuk `admin.vividworks.my` & n8n:**
   - Lindungi `admin.vividworks.my` dan UI editor n8n dengan **Cloudflare Access** (OTP email / Google SSO owner sahaja) supaya walaupun kata laluan terdedah, pihak luar tidak boleh capai halaman log masuk.
2. **Firewall & PostgreSQL:**
   - Pastikan port PostgreSQL (`5432`) **tidak dibuka ke internet awam** (`0.0.0.0/0`). Benarkan hanya melalui rangkaian peribadi / WireGuard / IP allowlist VPS aplikasi.
3. **n8n Security:**
   - Pastikan webhook n8n menggunakan header rahsia (`X-Webhook-Secret` / HMAC signature) sebelum memproses sebarang arahan daripada Laravel atau pihak luar.
   - Elakkan menyimpan kunci produksi di dalam nota workflow n8n — guna **n8n Credentials Vault**.
4. **SSH Hardening pada semua VPS:**
   - Kekalkan `PasswordAuthentication no` dan `PermitRootLogin no`, guna SSH key ed25519 sahaja, dan aktifkan `fail2ban` / `ufw`.
5. **PayPal Live Webhook:**
   - Sahkan semula isu sedia ada `PAYMENT.SALE.COMPLETED` `invalid_signature` (dicatat dalam rekod M3 Phase 3) sebelum menambah ciri lejar bayaran automatik.

---

## 3. Tindakan Susulan Kod (PR Penyelenggaraan Berasingan)

1. Jalankan `npm audit fix` terkawal untuk menaik taraf `react-router` / `react-router-dom` ke patch terkini (`> 7.18.4`) dan jalankan semula `npm test && npm run build`.
2. Tambah pembersihan berkala (*pruning*) pada `hits` `Map` dalam `server/index.js` atau pindah rate-limiting ke Cloudflare WAF / Reverse Proxy.
3. Semak `Content-Security-Policy` (CSP) secara berperingkat pada `gosme.my` dan `admin.vividworks.my` selepas deploy.
