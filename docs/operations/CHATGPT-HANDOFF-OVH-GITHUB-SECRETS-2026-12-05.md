# Handoff untuk ChatGPT (Guru) — OVH S3 / restic, GitHub, Postgres staging secrets

**Tarikh (UTC):** 2026-12-05  
**Untuk:** Khairul → tampal blok **「Arahan untuk ChatGPT」** di bawah ke ChatGPT  
**Sumber kebenaran tempatan:** Cloud Agent run *Semak semua key*; environment `ca5115ab-d05a-11f1-89ee-7aa6f0729b11`

**Jangan tampal nilai secret dalam chat.** Hanya nama pemboleh ubah, host, dan hasil ujian.

---

## Keputusan yang sudah dibuat (Cursor)

| Item | Keputusan |
|------|-----------|
| Postgres staging (nama canonical) | **`VIVIDWORKS_STAGING_POSTGRES_PASSWORD` sahaja** — selari `A4.45`, `A4.62` |
| `SUPABASE_STAGING_POSTGRES_PASSWORD` | **Buang** daripada app bindings Cursor (unbind diminta); Sahkan buangan dalam form Cursor Secrets |
| `restic` | Dipasang pada VM agent semasa; **dicadangkan** dalam `environment.json` `install` untuk build akan datang (restic + `python3-boto3`) |
| GitHub username `khairul-haizam` | **Tidak wujud / tidak diperlukan** — lihat § GitHub |

---

## Hasil ujian (tanpa nilai rahsia)

| Ujian | Hasil |
|-------|--------|
| `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` → Supabase pooler `aws-1-ap-northeast-1.pooler.supabase.com:5432`, user `postgres.tnvjesekmmnvbfevlwmd` | **OK** (`current_user = postgres`) |
| `GITHUB_TOKEN` dalam Cloud Agent | **OK** — API login **`haizamk`**; scopes `repo`, `workflow`; repo `haizamk/vividworks-site` boleh dibaca |
| `GITHUB_TOKEN` → `khairul-haizam/vividworks-site` pada **github.com** | **404** (jangkaan — repo canonical GitHub ialah `haizamk/vividworks-site`) |
| OVH S3 (`boto3` ListObjects / HeadBucket) | **Gagal** — `SignatureDoesNotMatch` / `403 Forbidden` |
| `restic snapshots` ke `s3:<endpoint>/<bucket>` | **Gagal** — `Access Denied` (konsisten dengan kredensial/endpoint/region atau repo belum di-`init`) |
| SSH keys (VM100, PVE, Central PG, Coolify) | **OK** (semakan terdahulu dalam run yang sama) |
| Resend MCP | **OK** — kunci bernama `vividworks-stagingv2`, `vividworks-production`; domain mail prod/staging **verified** |

---

## GitHub — dual repo (bukan username Khairul-haizam)

| Remote | Forge | Tujuan |
|--------|-------|--------|
| `origin.cursor.com/git/khairul-haizam/vividworks-site` | **Origin** | Sumber harian Cursor Cloud Agent |
| `github.com/haizamk/vividworks-site` | **GitHub** | Mirror awam + GitHub Actions (preview/prod marketing deploy) |

- **`GITHUB_TOKEN` / `secrets.GITHUB_TOKEN` dalam Actions** patut token **akaun `haizamk`** (atau fine-grained PAT yang ada akses ke `haizamk/vividworks-site`), **bukan** username GitHub `khairul-haizam`.
- Mirror: `.github/scripts/push-to-github.sh` + `GITHUB_TOKEN` pada mesin/agent.
- Tiada keperluan untuk mencipta user GitHub `khairul-haizam` melainkan Khairul mahu rebranding akaun (luar skop teknikal semasa).

**Tindakan ChatGPT disarankan:** semak dokumentasi dual-repo dalam `docs/PROJECT-AUDIT-2026-11-24.md` dan `/cursor/stores/user/vividworks-dual-repo-and-github-hold.md` (jika Khairul kongsi teks); sahkan Actions secrets pada repo **GitHub** `haizamk/vividworks-site` masih sah.

---

## Selarasan Postgres staging (SUPABASE vs VIVIDWORKS)

1. **Satu nama sahaja untuk automation:** `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`
2. Dalam **Cursor → Cloud Agent environment secrets** (`khairul-haizam/vividworks-site`), pastikan nama itu **di-inject** ke pod (sudah ada dan berfungsi pada 2025-12-05).
3. **Padam atau abaikan** `SUPABASE_STAGING_POSTGRES_PASSWORD` dalam Cursor app/team secrets selepas Khairul **sahkan unbind** dalam Grok Build / Secrets (permintaan pending dari agent).
4. Jika nilai lama berbeza: set semula password di **Supabase dashboard** (staging project `tnvjesekmmnvbfevlwmd` / `vividworks-staging`) **atau** salin password DB semasa ke secret `VIVIDWORKS_STAGING_POSTGRES_PASSWORD` sahaja — **jangan** simpan dua nama dengan dua nilai berbeza.

**Sambungan yang berjaya dalam agent (rujukan runbook):**

- Host: `aws-1-ap-northeast-1.pooler.supabase.com`
- Port: `5432`
- User: `postgres.tnvjesekmmnvbfevlwmd`
- Database: `postgres`
- SSL: `sslmode=require`

---

## OVH Object Storage + restic — apa yang perlu Guru semak

Gejala: **`SignatureDoesNotMatch`** hampir selalu bermaksud salah satu:

1. **Secret key** tidak sepadan dengan **access key**
2. Nilai **OVH_S3_REGION** tidak sepadan dengan **OVH_S3_ENDPOINT** yang dipaparkan OVH Manager untuk bucket yang sama
3. Kunci S3 dicipta untuk projek/bucket lain
4. Bucket policy / user policy menghalang `s3:ListBucket` / `s3:GetObject`

**ChatGPT patut arahkan Khairul (OVH Manager, read-only checklist):**

1. Object Storage → bucket yang dimaksud → semak **region** dan **endpoint URL**
2. Users & roles → user S3 → **access key** aktif → jana **secret key baru** jika perlu (rotate), kemas kini **Cursor secrets** `OVH_S3_ACCESS_KEY` / `OVH_S3_SECRET_KEY` tanpa chat
3. Pastikan pemboleh ubah **bukan rahsia** di environment/agent selari dashboard:
   - `OVH_S3_BUCKET`
   - `OVH_S3_ENDPOINT` (HTTPS URL exactly as shown in OVH Manager for that bucket’s region)
   - `OVH_S3_REGION` (contoh `sgp`)
4. Ujian dari mesin yang sama selepas rotate:

```bash
export AWS_ACCESS_KEY_ID="<dari Cursor>"
export AWS_SECRET_ACCESS_KEY="<dari Cursor>"
export AWS_DEFAULT_REGION="<OVH_S3_REGION>"
export RESTIC_PASSWORD="<dari Cursor>"
export RESTIC_REPOSITORY="s3:${OVH_S3_ENDPOINT}/${OVH_S3_BUCKET}"
restic snapshots
```

5. Jika bucket kosong dan belum pernah backup: `restic init` **sekali** (dalam tetingkap yang diluluskan), kemudian `restic snapshots`.

**Nota:** `RESTIC_PASSWORD` salah akan nampak seperti "repository tidak wujud" — beza daripada SignatureDoesNotMatch.

---

## Dua lapisan secret Cursor (penting untuk ChatGPT)

| Lapisan | Di mana | Contoh nama |
|---------|---------|-------------|
| **Cloud Agent environment secrets** | Dashboard environment → inject ke **pod** agent | `CURSOR_VM100_SSH_*`, `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`, `OVH_S3_*`, `GITHUB_TOKEN` untuk agent |
| **App / publish bindings** (`bind-app-secrets`) | Untuk **published app** Cursor | Overlap sebahagian; OVH bucket/endpoint/region kadang disimpan sebagai env biasa pada VPS |

ChatGPT perlu pastikan Khairul isi **environment secrets** untuk backup/SSH, bukan hanya app bindings.

**Senarai inject pod yang diamalkan (20 nama, 2025-12-05):**  
`CURSOR_CENTRAL_PG_SSH_{HOST,KEY,USER}`, `CURSOR_PVE_SSH_{HOST,KEY,USER}`, `CURSOR_VM100_SSH_{HOST,KEY,USER}`, `GITHUB_TOKEN`, `N8N_API_KEY`, `OVH_S3_{ACCESS_KEY,BUCKET,ENDPOINT,REGION,SECRET_KEY}`, `RESTIC_PASSWORD`, `VIVIDPREVIEW_SSH_KEY`, `VIVIDWORKS_BACKUP_GPG_PASSPHRASE`, `VIVIDWORKS_STAGING_POSTGRES_PASSWORD`.

---

## Blok salin-tampal: Arahan untuk ChatGPT

```text
Konteks: VividWorks marketing + Laravel staging. Saya (Khairul) guna Cursor Cloud Agent dengan environment vividworks-site (Origin: khairul-haizam/vividworks-site di origin.cursor.com). GitHub awam: haizamk/vividworks-site — tiada username GitHub "khairul-haizam".

Tugas anda:
1. OVH Object Storage: Jelaskan langkah demi langkah bagaimana saya semak access key, secret key, region, dan endpoint supaya selari dengan env OVH_S3_* (tanpa minta saya paste secret dalam chat). Gejala sekarang: boto3 SignatureDoesNotMatch dan restic Access Denied pada bucket sgp.
2. restic: Beri runbook init + snapshots + backup satu fail ujian ke bucket OVH, termasuk format RESTIC_REPOSITORY yang betul untuk OVH.
3. Postgres staging Supabase: Sahkan satu nama secret canonical — VIVIDWORKS_STAGING_POSTGRES_PASSWORD — dan cadangan buang SUPABASE_STAGING_POSTGRES_PASSWORD dari Cursor selepas saya sahkan unbind. Sambungan pooler: aws-1-ap-northeast-1.pooler.supabase.com:5432, user postgres.tnvjesekmmnvbfevlwmd.
4. GitHub: Terangkan kenapa GITHUB_TOKEN haizamk sahaja mencukupi untuk mirror/Actions; Origin kekal di Cursor. Senaraikan secrets GitHub Actions yang perlu pada haizamk/vividworks-site (contoh VIVIDPREVIEW_SSH_KEY).
5. Hasilkan checklist "hijau" 10 item yang saya boleh tick selepas rotate OVH keys dan sahkan backup.

Jangan minta nilai password/API key dalam chat. Guna rujukan fail projek: docs/operations/CHATGPT-HANDOFF-OVH-GITHUB-SECRETS-2026-12-05.md, docs/foundation-identity/A4.45-STAGING-LOGICAL-BACKUP-REPORT-2026-11-27.md, README.md § deploy.
```

---

**Prepared by:** Cloud Agent (Cursor) — read-only tests + documentation only; no OVH rotate, no Supabase password change, no git push implied by this file alone.
