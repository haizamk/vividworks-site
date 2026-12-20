# GOSME n8n workflows (`n8n.vividai.my`)

| Workflow | ID | Schedule | Purpose |
|----------|-----|----------|---------|
| GOSME - API Health Monitor | `hVb9F1OnXtmcyU57` | 5 min | Prod + staging `/api/health`; `errorWorkflow` → handler |
| GOSME - API Health Error Handler | `os46ZHIchdv4uxzJ` | On error | Escalates failed health-monitor runs |
| GOSME - Ops Webhook Alert | `CIBkVa0ackHvsjxQ` | Webhook POST → forwards to Alert Notify | `https://n8n.vividai.my/webhook/gosme-ops-alert` |
| GOSME - Edge Delivery Watch | `4leorw9srUYJi5fN` | Daily 08:00 UTC | `GET https://demo-spae2e-demo.gosme.my/` |
| GOSME - Alert Notify (email) | `SbKCCgc6OpKVaoo8` | Webhook (draft) | Attach **Gmail OAuth** then publish — `gosme-alert-notify` |

Sources: `*.workflow.ts` in this directory (Workflow SDK). Recreate via `validate_workflow` + `create_workflow_from_code` on the n8n MCP host.

## W1 Dynamic Template Registry Synchronizer (20 -> 50+ Templates)

Workflow `fg1kGKB6ciYADxu9` (`VividAI - Design Agent` / W1) is upgraded to read `active_templates` and optional `template_profiles` dynamically from Laravel's webhook payload via `sync-w1-dynamic-templates.mjs` (backed by `shared/template-registry.json`). W2 (`sdbCW1olkS0QeMFf`) remains strictly OFF.

```bash
# 1. Inspect live W1 nodes (read-only; requires N8N_API_KEY in shell env — never commit keys)
node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --inspect

# 2. Dry-run node patch diff (saves local 0600 backup to /tmp/n8n-w1-backup-*.json)
node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --dry-run

# 3. Apply dynamic template upgrade to W1
node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --apply
```

**vm100:** `install-vm100-health-alert-webhook.sh` wires cron to post on health failure (webhook URL stored in `~/bin/gosme-health-alert.env` on vm100 only).