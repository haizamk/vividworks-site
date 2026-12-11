# gosme.my — reset Cloudflare account (wrong login)

**Date (UTC):** 2026-12-11  
**Reason:** R2 / dashboard work done while logged into the **wrong** Cloudflare account. Reconcile everything under **one** canonical account.

## Current state (agent/MCP view)

| Asset | Where it lives today | Notes |
|-------|----------------------|--------|
| Zone `gosme.my` | **Soyahosting@gmail.com's Account** | Zone ID `f9398de8615fb996429ce98c96a91e49`, **Active**, NS `joan` / `tim` |
| Spaceship NS | Points at NS above | Spaceship shows **ONLINE** |
| R2 bucket `vividworks-site-releases-staging` | **Wrong account** (owner dashboard) | Discard — recreate on canonical account |
| KV `vividworks-gosme-publish-staging` | Created on Soyahosting account (`00c24917ab1b43f987238912683a16ab`) | Recreate on canonical account if not Soyahosting |

**Laravel / VPS** are unchanged: `SITE_PUBLISH_PARENT_HOST=gosme.my`, Traefik `*.gosme.my` on staging VPS.

---

## Target end state

Single Cloudflare account (owner picks email) holds:

1. Zone **gosme.my** — Active  
2. DNS **A** `*` → `51.79.159.241` (Proxied) — Phase A  
3. **R2** enabled + bucket `vividworks-site-releases-staging`  
4. **KV** namespace `vividworks-gosme-publish-staging`  
5. API token (R2 Edit + KV Edit) → Coolify `CLOUDFLARE_*` + optional Cursor secrets  

---

## Step A — Clean wrong account(s)

On every account that is **not** canonical:

1. **Websites** → `gosme.my` → **Remove site** (only if this account should not host the zone).  
   - If zone stays on Soyahosting, skip remove there and only clean the other login.
2. **R2** → delete bucket `vividworks-site-releases-staging` (empty bucket).  
3. **Workers → KV** → delete namespace `vividworks-gosme-publish-staging` if created on wrong account.

Do **not** change Spaceship nameservers until Step C nameservers are known.

---

## Step B — Canonical account setup

Log in to the **correct** Cloudflare account.

1. **Add site** `gosme.my` (Full setup) if zone not already on this account.  
2. Copy the **two nameservers** Cloudflare assigns (may differ from `joan` / `tim`).  
3. **DNS:** `A` record, name `*`, content `51.79.159.241`, **Proxied**.  
4. **SSL/TLS** → **Full** (origin is VPS Traefik).  
5. **R2** → Enable → create bucket `vividworks-site-releases-staging`.  
6. **KV** → Create `vividworks-gosme-publish-staging` → note **namespace ID**.  
7. **API token** → R2 Edit + Workers KV Storage Edit → store as `CLOUDFLARE_API_TOKEN`.

Record in this file (or ask agent to update after MCP reconnect):

| Field | Value (fill after reset) |
|-------|---------------------------|
| Account email | _TBD_ |
| `CLOUDFLARE_ACCOUNT_ID` | _TBD_ |
| Zone ID | _TBD_ |
| Nameservers | _TBD_ / _TBD_ |
| KV namespace ID | _TBD_ |

---

## Step C — Spaceship nameservers

If Step B nameservers **≠** current `joan.ns.cloudflare.com` / `tim.ns.cloudflare.com`:

1. Spaceship → `gosme.my` → **Change nameservers** → paste **new** pair from Step B.  
2. Wait until Cloudflare zone = **Active** and Spaceship = **ONLINE**.  

If canonical account **reuses** the same zone on Soyahosting (only R2 was on wrong login), **no NS change** — only R2 + KV + token on Soyahosting.

---

## Step D — Coolify staging API env

```text
SITE_PUBLISH_R2_ENABLED=true
SITE_PUBLISH_R2_BUCKET=vividworks-site-releases-staging
SITE_PUBLISH_KV_NAMESPACE_ID=<new KV id>
CLOUDFLARE_ACCOUNT_ID=<canonical account id>
CLOUDFLARE_API_TOKEN=<token>
SITE_PUBLISH_PARENT_HOST=gosme.my
```

Redeploy API. Test publish → objects under `releases/{uuid}/` in R2.

---

## Step E — Cursor agent

Reconnect **Cloudflare MCP** (or add `CLOUDFLARE_API_TOKEN` to Cloud environment secrets) for the **canonical** account so the agent can verify buckets/KV without wrong-account login.

---

## Superseded IDs (do not use after reset)

| Item | Old value |
|------|-----------|
| KV (Soyahosting API create) | `00c24917ab1b43f987238912683a16ab` |
| Zone (if moved off Soyahosting) | `f9398de8615fb996429ce98c96a91e49` |