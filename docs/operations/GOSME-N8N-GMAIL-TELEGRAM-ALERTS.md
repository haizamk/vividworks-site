# GOSME — n8n Gmail / Telegram alerts

**Status:** Webhook + failed executions **LIVE**; Gmail/Telegram need credentials in n8n (one-time OAuth / bot token).

---

## What works without Gmail/Telegram

| Channel | URL / ID |
|---------|-----------|
| Ops webhook | `POST https://n8n.vividai.my/webhook/gosme-ops-alert` body `{"text":"..."}` |
| Failed executions | Health monitor → Error Handler `os46ZHIchdv4uxzJ` |

vm100 cron posts to the webhook on `prod-api-health-watch.sh` failure (`~/bin/gosme-health-alert.env`).

---

## Gmail (recommended)

1. Open n8n → **Credentials** → **Create** → **Gmail OAuth2** (Google Cloud consent for `n8n.vividai.my`).
2. Open workflow **GOSME - Alert Notify (email)** (`docs/infrastructure/n8n/gosme-alert-notify.workflow.ts` after import).
3. Attach Gmail credential to **Send Gmail** node; set **To** to ops inbox.
4. **Publish** the workflow.
5. Optional: add **GOSME - API Health Error Handler** → **HTTP Request** POST to `https://n8n.vividai.my/webhook/gosme-alert-notify` (template in repo).

---

## Telegram (optional)

1. Create bot via `@BotFather`; copy token.
2. n8n → **Credentials** → **Telegram API** → paste token.
3. Get `chat_id` (message the bot, call `getUpdates`).
4. Import/extend `gosme-alert-notify` with **Telegram → Send Message** node; publish.

---

## Test

```bash
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"text":"GOSME alert test"}' \
  https://n8n.vividai.my/webhook/gosme-ops-alert
```

Check n8n **Executions** (expect **Error** on Record alert node — intentional visibility).