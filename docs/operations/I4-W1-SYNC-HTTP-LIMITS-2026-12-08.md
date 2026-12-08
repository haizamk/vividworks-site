# I4 — W1 synchronous HTTP limits (timeout & response size)

**Date:** 2026-12-08 (Asia/Kuala_Lumpur)  
**Related:** PR #49, W1 `fg1kGKB6ciYADxu9`, `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` (W1 sync ~3 minutes).

This document describes **configuration only**. Default values were not raised without infrastructure confirmation.

---

## 1. Timeout relationship (stack)

| Layer | Config / control | Requirement |
|-------|------------------|-------------|
| **Laravel HTTP client** | `VIVIDAI_DESIGN_AGENT_TIMEOUT` → `DesignAgentHttpLimits::timeoutSeconds()` | Upper bound for Guzzle `timeout` on the W1 POST |
| **PHP `max_execution_time`** | `php.ini` / FPM pool | Must be **≥** client timeout + Laravel overhead |
| **PHP-FPM** | `request_terminate_timeout` | Must be **≥** client timeout (or slightly above) |
| **Reverse proxy** | e.g. nginx `proxy_read_timeout`, Traefik, Coolify ingress | Must be **≥** client timeout |
| **n8n W1 webhook** | Workflow / instance wait for `responseNode` | Must be **≥** expected OpenRouter + validation duration (~**3 min** documented for W1) |

**Effective rule:** The **minimum** of these limits wins. A 120s Laravel client against a ~180s W1 path causes **client-side** timeout → F1 `delivery_classification: unknown` (ambiguous), not `sync_completed`.

**Current default:** **`120` seconds** — intentionally conservative until staging measures W1 p95 and owners confirm FPM/proxy/n8n ceilings.

**Raising `VIVIDAI_DESIGN_AGENT_TIMEOUT`:** Only after written confirmation that **every** row above is at least the new value. Do not copy callback or arbitrary 180/240s without measurement.

---

## 2. Synchronous response size (separate from callback)

| Setting | Env | Default | Applies to |
|---------|-----|---------|------------|
| Callback body | `VIVIDAI_CALLBACK_MAX_BYTES` | 20480 | `POST /api/ai/design-callback` middleware |
| **Sync invoke response** | `VIVIDAI_DESIGN_AGENT_MAX_RESPONSE_BYTES` | 20480 | `HttpDesignAgentClient` **raw body** before `json_decode` |

Oversized W1 HTTP bodies throw `DesignAgentResponseTooLargeException` → stub maps to **`unknown`**; **`sync_completed` never applies**.

Increase `VIVIDAI_DESIGN_AGENT_MAX_RESPONSE_BYTES` only after measuring a real W1 success payload size on staging.

---

## 3. Code references

- `DesignAgentHttpLimits`
- `HttpDesignAgentClient` (size guard + timeout)
- `HttpDesignInvokeStub` (oversized → `unknown`)