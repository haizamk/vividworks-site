# GOSME — n8n Alert Notify publish status (2026-12-14)

**Workflow:** GOSME - Alert Notify (email) · ID `SbKCCgc6OpKVaoo8`  
**Webhook:** `POST https://n8n.vividai.my/webhook/gosme-alert-notify`

---

## Completed this turn

| Item | Status |
|------|--------|
| Ops webhook → forward to `gosme-alert-notify` | **LIVE** — node **Forward email notify** on `CIBkVa0ackHvsjxQ` (published) |
| `gosme-ops-webhook-alert.workflow.ts` (repo) | Updated to match |

---

## Blocked: publish Alert Notify

```
Cannot publish workflow: Node "Send Gmail": Missing required credential: gmailOAuth2
```

**No Gmail OAuth credential** exists yet in n8n (credential list checked 2026-12-14).

### Owner steps (~5 min)

1. n8n → **Credentials** → **Add credential** → **Gmail OAuth2** (Google Cloud project for `n8n.vividai.my`).
2. Open workflow **GOSME - Alert Notify (email)** (`SbKCCgc6OpKVaoo8`).
3. **Send Gmail** node → select the new credential (To: `vpsrush@gmail.com` already set).
4. **Publish** workflow.
5. Test: re-run B3 failure drill or `curl -X POST …/webhook/gosme-ops-alert` — expect Gmail delivery + n8n execution on Alert Notify.

Until step 4, ops alerts remain visible in n8n **Executions** (ops webhook **Record alert**) but **not** in email inbox.

---

## Test (ops path only, no Gmail)

```bash
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"text":"GOSME ops alert manual test"}' \
  https://n8n.vividai.my/webhook/gosme-ops-alert
```

Check n8n executions for **GOSME - Ops Webhook Alert** and optional **Alert Notify** (may error on Gmail until cred attached).