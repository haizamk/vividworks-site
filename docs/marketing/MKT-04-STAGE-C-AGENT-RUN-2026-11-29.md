# MKT-04 — Tahap C (agent run)

**Tarikh:** 29 November 2026 (UTC)  
**Pelaksana:** Cursor Cloud Agent (tanpa SSH VPS)  
**Candidate:** `https://marketing-prod-candidate.51-79-159-241.sslip.io`  
**Tag deploy (GitHub GHA):** `marketing-prod/v2026.11.28.1` — run [46260473653](https://github.com/haizamk/vividworks-site/actions/runs/46260473653) success

---

## 1. Smoke HTTP — candidate

| Ujian | HTTP | Catatan |
|-------|------|---------|
| `GET /api/health` | **200** | `{"ok":true,"service":"vividworks-my","storage":"file"}` |
| `GET /` | **200** | |
| `GET /pricing` | **200** | |
| `GET /contact` | **200** | |

## 2. Contact API — candidate

| Ujian | HTTP | Catatan |
|-------|------|---------|
| `POST /api/contact` | **201** | `saved: true`, `storage: "file"`, id `522fffd2-8259-4bda-8427-4bcc275b137c` |
| Payload | — | Nama `MKT-04 Stage C Agent`, e-mel `stagec-test+candidate@example.com`, mesej ujian ≥20 aksara |

## 3. Regression (bukan apex)

| Host | Ujian | HTTP |
|------|-------|------|
| `preview.vividworks.my` | `/`, `/pricing`, `/contact`, `/api/health` | **200** semua |
| `api-staging.vividworks.my` | `/api/health` | **200** |

`https://vividworks.my/api/health` → **503** (jangkaan — Tahap D/E belum).

## 4. Harness repo (lokal pada agent VM)

```text
bash deploy/production/test-mkt03r.sh → pass=28 fail=0
```

## 5. Belum disahkan agent (perlukan Guru / SSH)

| Item | Sebab |
|------|--------|
| Volume inquiries kekal selepas **restart container** | Tiada SSH ke `51.79.159.241` |
| Deploy tag kedua + rollback automatik | Ops — bukan smoke HTTP sahaja |
| `docker ps` / release dir pada VPS | SSH |
| Secret Origin `VIVIDPREVIEW_SSH_KEY` | Panel Origin — bukan dari agent |

---

## 6. Kesimpulan Tahap C

**PASS (skop agent):** halaman candidate, health, contact POST, regression preview + api-staging health, harness 28/28.

**PARTIAL:** ujian volume restart + rollback dua tag — jadualkan dengan Guru sebelum Tahap D.

**Seterusnya:** sediakan draf Tahap D (`VIVIDWORKS_PROD_GO_LIVE=approved-by-owner`) — keputusan Khairul sahaja.