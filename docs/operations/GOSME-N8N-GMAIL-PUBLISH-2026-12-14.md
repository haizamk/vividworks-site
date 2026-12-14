# GOSME — n8n Alert Notify + Gmail (2026-12-14)

**Workflow:** GOSME - Alert Notify (email) · ID `SbKCCgc6OpKVaoo8`  
**Webhook:** `POST https://n8n.vividai.my/webhook/gosme-alert-notify`  
**Gmail credential:** `gmailOAuth2` · owner name **n8n-GOSME-Gmail-OAuth** (n8n id `mpuPgzeVF6giTewr` at publish time)

---

## Status: **LIVE — VERIFIED**

| Item | Status |
|------|--------|
| Ops webhook → forward to `gosme-alert-notify` | **LIVE** — `CIBkVa0ackHvsjxQ` |
| Alert Notify → Gmail → `vpsrush@gmail.com` | **LIVE** — published `fc99db9a-e95b-43f0-95de-f423c54327ef` |
| Repo SDK sources | `gosme-ops-webhook-alert.workflow.ts`, `gosme-alert-notify.workflow.ts` |

### E2E evidence (2026-12-14)

| Execution | Workflow | Result |
|-----------|----------|--------|
| **#780** | Alert Notify | **Send Gmail** OK — message id `1a2742ca25cce100` |
| **#782** | Alert Notify | **Send Gmail** OK — message id `1a2742ced905b324` |
| **#779** | Ops Webhook Alert | Forward to notify **OK** (no 404) |

Executions end on **Stop and Error** nodes (`Record alert` / `Record for history`) so n8n lists them as **error** — that is intentional for ops visibility, not a failed send.

---

## Test

```bash
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"text":"GOSME ops alert manual test"}' \
  https://n8n.vividai.my/webhook/gosme-ops-alert
```

Expect: n8n executions on **Ops Webhook Alert** and **Alert Notify**, and Gmail to **vpsrush@gmail.com** (subject `GOSME ops alert`).

Direct notify webhook (optional):

```bash
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"text":"Direct gosme-alert-notify test"}' \
  https://n8n.vividai.my/webhook/gosme-alert-notify
```

---

## History

- **2026-12-14 AM:** Publish blocked until Gmail OAuth; forward returned **404**.
- **2026-12-14 ~10:50Z:** Owner connected Gmail; agent attached cred, published, verified send.