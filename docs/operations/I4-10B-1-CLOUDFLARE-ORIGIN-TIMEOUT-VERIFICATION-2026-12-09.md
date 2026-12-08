# I4.10B.1 — Cloudflare origin timeout verification (read-only)

**Date:** 9 December 2026 (MYT)  
**Production API:** `https://api.vividworks.my`  
**Related:** [I4.10B production deploy runbook](./I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md)

## Executive verdict (summary)

**READY WITH CONDITIONS** — `api.vividworks.my` is **DNS-only** (`proxied: false`); Cloudflare HTTP proxy is **not** on the production API path today, so **125s Proxy Read Timeout does not apply** to current ingress. **Condition:** Re-enabling orange-cloud without Enterprise timeout increase would **BLOCK** 270–360s synchronous W1. **Update (I4.10C.1, 9 Dec 2026):** vm100 host timeouts (PHP **540** / FPM **630** / nginx **720s**) are **applied** — origin stack no longer limited to PHP 30s / default fastcgi for long sync **once** Gate 2 forwarding is enabled.

Full report: agent I4.10B.1 deliverable (9 Dec 2026).