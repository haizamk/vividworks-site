# Handoff audit — A4 Production (VM100) untuk semakan ChatGPT

**Tarikh:** 26 November 2026 (Asia/Kuala_Lumpur)  
**Audiens:** ChatGPT / pemilik (Khairul) — baca **sebelum** angkat gate atau buka endpoint write Production  
**Repo / PR:** branch `cursor/a4-17-migration-readiness-c0e9` → [PR #5](https://cursor.com/codebase/khairul-haizam/vividworks-site/pull/5)

---

## 1. Ringkasan eksekutif

| Bidang | Status |
|--------|--------|
| Laravel 13 di VM100 (`/var/www/vividworks-api`) | Deployed (SHA audit asal `12aa29f…`; repo `main` terkini ada doc sahaja) |
| Supabase **Production** schema | **Siap** — 5 migration Laravel, 8 jadual F1 + `migrations`, **0 baris data** |
| Supabase **Staging** | Schema + data ujian F1/W2 (tidak disalin ke Production) |
| `php artisan migrate --force` pada VM | **Selesai** 26 Nov (operator) |
| Health awam `https://api.vividworks.my/api/health` | **503** plaintext Nginx |
| Health loopback TLS ke vhost 443 | **503** plaintext — **gate dalam Nginx**, bukan Cloudflare sahaja |
| Laravel `HealthController` di Production | **Belum dibuktikan** (trafik tidak sampai PHP) |
| W2 n8n / F1 staging | Berasingan; pelaksanaan 119 (msg+desc) lulus pada staging |

**Keputusan setakat ini:** Database Production siap untuk F1 **kosong**; API **belum dibuka** pada lapisan Nginx; tiada ujian write Production.

---

## 2. Kronologi (26 Nov 2026)

### 2.1 Cursor Cloud Agent (tanpa SSH VM)

1. **A4.17** — Audit kesediaan migrate: 5 fail migration, parity Staging, Production kosong → `READY`.
2. **A4.18** — Skrip `a4-18-vm-migrate.sh`, SQL audit, runbook.
3. **Ujian W2 staging (n8n)** — Pelaksanaan 119: `item.error` dengan `message` + `description`; `message` menang; Laravel staging `applied: true`.
4. **A4.19** — Runbook gate + health; pengesahan awam 503 plaintext; staging health 200 JSON.

### 2.2 Operator pada VM100 (`admin@vividworks-vm100`)

| Langkah | Output / hasil |
|---------|----------------|
| `cd /var/www/vividworks-api` + `git pull` | `fatal: not a git repository` — deploy **bukan** git checkout |
| `sudo -u www-data php artisan migrate:status` | `Migration table not found` |
| `sudo -u www-data php artisan migrate --force` | 5 migration **DONE**, batch **[1]** |
| `migrate:status` selepas | Semua **Ran** |
| `curl http://127.0.0.1/.../health` + Host | **301** HTML (force SSL — normal) |
| `curl https://api.vividworks.my/api/health` dengan `--resolve :443:127.0.0.1 -k` | **503** plaintext `Service temporarily unavailable` |

### 2.3 Verifikasi bebas (Supabase MCP + curl awam)

- Production: 9 objek `public`, 5 baris `migrations`, semua jadual app **0 rows**.
- Indeks/FK kritikal F1 wujud (sama set dengan A4.17).
- Awam + staging health: seperti §1.

---

## 3. Rujukan checkpoint (salin ke semakan ChatGPT)

```text
PHASE=A4_LARAVEL13_PRODUCTION
DEPLOY_VM=vividworks-vm100
APP_ROOT=/var/www/vividworks-api
DOMAIN=api.vividworks.my
DB=vividworks-production (Supabase ap-northeast-1)

A4.16_OBJECT_COUNT=0 (pre-migrate)
A4.17_READINESS=READY_FOR_EMPTY_PRODUCTION_MIGRATE
A4.18_MIGRATE_RAN=yes
A4.18_MIGRATION_ROWS=5
A4.18_APP_TABLES=8
A4.18_DATA_ROWS=0
A4.18_SCHEMA_OBJECT_COUNT=9

A4.19_HTTP_PORT80=301_FORCE_SSL
A4.19_HTTP_LOCAL_TLS=503_PLAINTEXT_NGINX
A4.19_HTTP_PUBLIC=503_PLAINTEXT_NGINX
A4.19_GATE_LAYER=nginx (inference; PHP not yet observed)
A4.19_LARAVEL_HEALTH_PROVEN=no

STAGING_HEALTH=200_JSON_ok_true
```

---

## 4. Apa yang **telah** dibuat (skop)

| Item | Ya / tidak |
|------|------------|
| Production `migrate --force` | **Ya** |
| Seeder / salin Staging | **Tidak** |
| DDL manual selain Laravel migrate | **Tidak** |
| Ubah migration PHP | **Tidak** |
| Terbitkan W2 n8n | **Tidak** |
| Uji POST `design-generations` / callback Production | **Tidak** |
| Sanctum / D-GEN-AUTH | **Tidak** |
| Angkat gate Nginx 503 | **Tidak** |
| Dokumen A4.17–A4.19 + skrip `scripts/ops/` | **Ya** (dalam repo / PR #5) |

---

## 5. Apa yang **belum** dibuktikan

1. PHP-FPM memproses `/api/health` pada Production selepas gate dilucutkan.
2. `.env` Production (`VIVIDAI_*`, `DB_*`, `APP_KEY`) selari Staging dari segi **nama** pembolehubah (nilai tidak dalam repo).
3. Laravel maintenance mode (`storage/framework/maintenance.php`).
4. Lokasi tepat `return 503` dalam fail Hestia (`/home/*/conf/web/api.vividworks.my/`).
5. Sama ada gate **sengaja** (polisi pre-launch) atau **tertinggal** dari fasa A4 pra-migrate.

---

## 6. Isu operasi untuk dibincangkan

| Isu | Bukti | Implikasi |
|-----|-------|-----------|
| `/var/www/vividworks-api` bukan git repo | `git pull` gagal | Skrip `scripts/ops/` perlu disalin via rsync/CI; versi kod pada disk mungkin sahaja `12aa29f` |
| Gate 503 loopback = gate vhost | curl TLS local 503 plaintext | Angkat gate memerlukan edit Nginx + `nginx -t` + reload — bukan artisan |
| `page_count_check` pada Staging sahaja | A4.17 drift | Production tanpa CHECK; aplikasi hadkan 1–3 |
| Health staging vs prod | Staging 200, prod 503 | Staging boleh uji F1; prod schema ready tetapi API tertutup |

---

## 7. Senarai fail rujukan dalam repo

| Fail | Kandungan |
|------|-----------|
| `docs/A4-production-audit-2026-11-26.md` | Ringkasan PDF audit 26 Nov |
| `docs/A4.17-migration-readiness-2026-11-26.md` | Kesediaan migrate |
| `docs/A4.18-production-migrate-2026-11-26.md` | Migrate + rekod VM |
| `docs/A4.19-gate-and-health-2026-11-26.md` | Gate & health |
| `docs/f1-dan-ujian-staging-2026-11-22.md` | W2 pelaksanaan 82–119 |
| `scripts/ops/a4-18-vm-migrate.sh` | Migrate |
| `scripts/ops/a4-19-gate-health-audit.sh` | Audit gate |

---

## 8. Soalan untuk **pendapat ChatGPT** (jawab sebelum teruskan)

Guna konteks di atas. Minta ChatGPT beri pendapat **berstruktur** (risiko + cadangan), bukan arahan operasi buta.

### A. Gate Nginx

1. Adakah selamat **angkat gate 503** sekarang hanya demi `GET /api/health` 200, sementara **POST** write masih perlu kekal tidak digunakan / tidak didokumen untuk publik?
2. Checklist minimum sebelum `reload nginx`: backup, `nginx -t`, semakan rate limit, log, fail2ban?
3. Perlukah **dua peringkat** gate: health 200 publik, tetapi `location ^~ /api/ai/` masih `deny` atau IP allowlist sementara?

### B. Deploy / VM100

4. Cadangan **sumber kebenaran** untuk VM (`git clone` vs artefak release vs rsync) selaras backup A4?
5. Bagaimana pastikan `composer.json` pada disk = SHA yang diluluskan tanpa `.git`?

### C. Database & F1

6. Production kosong + schema OK — bila wajar buka `POST /api/ai/design-generations` (auth, D-GEN-AUTH, rate limit)?
7. Adakah perlu migration susulan untuk `page_count_check` parity Staging?

### D. Urutan kerja

8. Susun semula: **(i)** lift gate + health, **(ii)** identity, **(iii)** n8n prod callback URL, **(iv)** W2 publish — adakah tertib ini betul?
9. Apa **kriteria keluar** A4.19 (checkpoint `STEP=A4.19_COMPLETE`)?

### E. Ujian yang masih patut pada Staging (bukan Prod)

10. W2: `statusCode` rentetan, laluan `usage` — teruskan sebelum apa-apa pada Production?

---

## 9. Cadangan prompt untuk paste ke ChatGPT

```text
Anda ialah penasihat teknikal VividWorks. Baca handoff di bawah (fakta checkpoint A4.17–A4.19).
Jangan cadangkan migrate semula atau salin data Staging ke Production.
Beri pendapat pada 10 soalan dalam §8: risiko (tinggi/sederhana/rendah), cadangan keputusan, dan urutan langkah seterusnya.
Jika gate 503 patut dikekalkan sementara, nyatakan kriteria bila boleh angkat.

[Paste §1, §3, §5, §6, §8 dari dokumen ini]
```

---

## 10. Langkah segera selepas semakan ChatGPT (operator VM)

**Hanya jika ChatGPT + pemilik setuju angkat gate:**

```bash
sudo grep -rn 'return 503\|Service temporarily unavailable' /home/*/conf/web/api.vividworks.my/ 2>/dev/null
# backup → edit → nginx -t → systemctl reload nginx
curl -sS -H 'Accept: application/json' --resolve api.vividworks.my:443:127.0.0.1 https://api.vividworks.my/api/health -k
```

**Jika kekal gate:** tandakan `GATE_ACTION=hold` dan teruskan Staging W2 / identity tanpa sentuh Production HTTP.

---

*Dokumen ini disediakan oleh Cursor Cloud Agent; output terminal VM disuplai oleh pemilik. Nilai rahsia (.env, token) sengaja tidak dimasukkan.*