# GOSME — Uptime Kuma (preview host)

**Status:** **INSTALLED** on Coolify preview VPS (2026-12-12)  
**Bind:** `127.0.0.1:3001` on preview host (not public until you add reverse proxy / tunnel)

---

## Install / upgrade

```bash
./docs/infrastructure/scripts/install-uptime-kuma-preview.sh
```

Compose: `docs/infrastructure/uptime-kuma/docker-compose.yml`

---

## First-time UI (owner)

1. SSH tunnel from laptop:  
   `ssh -L 3001:127.0.0.1:3001 USER@51.79.159.241` (preview SSH account from Cursor secrets)
2. Open `http://127.0.0.1:3001` → create your Kuma operator login.
3. Add **HTTP(s)** monitors (5 min interval):

| Name | URL | Nota |
|------|-----|------|
| GOSME prod API | `https://api.vividworks.my/api/health` | JSON `ok:true` |
| GOSME staging API | `https://api-staging.vividworks.my/api/health` | |
| GOSME SaaS apex | `https://gosme.my/` | SPA 200 |
| GOSME www redirect | `https://www.gosme.my/` | Jangka **301** → apex |
| GOSME edge demo | `https://demo-spae2e-demo.gosme.my/` | Staging edge |
| Owner pilot slug | `https://ayamkhairul.gosme.my/` | Prod terbitan (pilot) |

4. Configure notification (email/Telegram/Discord) in Uptime Kuma settings.

Redundant with n8n health monitor — intentional untuk **Trek D3** / **G-ALERT** (OD-13: Kuma **optional**).

**Tanpa UI Kuma:** jalankan skrip jarak jauh yang sama:

```bash
./docs/infrastructure/scripts/gosme-redundancy-http-check.sh
```