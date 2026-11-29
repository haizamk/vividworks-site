# MKT-04 — Tahap D (go-live apex routing)

**Untuk:** Khairul (owner)  
**Tarikh:** 29 November 2026  
**Kelulusan direkod:** Khairul — *"Teruskan ke peringkat seterusnya"* (agent chat, selepas Tahap C)

---

## Apa Tahap D lakukan

Deploy semula image production yang sama tetapi Traefik `Host()` = **`vividworks.my`** (bukan candidate), dengan:

```bash
VIVIDWORKS_PROD_GO_LIVE=approved-by-owner
VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my
```

**Tidak termasuk:** www redirect, suntingan Cloudflare, DNS baru (itu **Tahap E**).

---

## Cara 1 — GitHub Actions (disyorkan selepas merge)

Workflow: **Deploy marketing production (tagged)** (`production-deploy.yml`)

| Input | Nilai |
|-------|--------|
| `ref` | `marketing-prod/v2026.11.28.1` (atau tag release terkini) |
| `routing_host` | `vividworks.my` |
| `go_live_approval` | `approved-by-owner` |

Tag push (`marketing-prod/v*`) **sentiasa** ke candidate sahaja — go-live **hanya** `workflow_dispatch`.

---

## Cara 2 — SSH manual

```bash
ssh ubuntu@51.79.159.241
export VIVIDWORKS_PROD_GO_LIVE=approved-by-owner
export VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my
export VIVIDWORKS_GIT_SHA=<sha>
export VIVIDWORKS_RELEASE_TAG=marketing-prod/v2026.11.28.1
# Jalankan deploy dengan tarball / current/ seperti MKT-03
```

---

## Selepas deploy D

1. **Tahap E** — semak `https://vividworks.my/api/health` (Cloudflare **Full strict**, sijil origin).
2. Jika masih **526/503** — diagnosis CF/origin, bukan rollback candidate (candidate kekal boleh diuji pada sslip.io).

---

## Gate kekal

Skrip `vividworks-prod-deploy.sh` menolak `vividworks.my` / `www.vividworks.my` tanpa `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner`. Validator `validate-routing-host.sh` menolak host lain dan apex tanpa token dalam workflow.