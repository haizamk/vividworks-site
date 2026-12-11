# gosme.my + R2 staging — operator secrets checklist

**Date (UTC):** 2026-12-11  
**After:** R2 enabled on **Soyahosting** Cloudflare account (`soyahosting@gmail.com`) — not another login.

**Account ID (Soyahosting):** `c94c29ad05e4f2515ebfe1163b150478`

## 1. Bucket (Soyahosting, created 2026-12-11)

- Name: **`vividworks-site-releases-staging`**
- Location: **APAC**, storage class Standard, jurisdiction default

## 2. KV (already created via API)

| Field | Value |
|-------|--------|
| Title | `vividworks-gosme-publish-staging` |
| ID | `00c24917ab1b43f987238912683a16ab` |

## 3. API token (dashboard → My Profile → API Tokens)

Create token with:

- **Account** → R2 → Edit
- **Account** → Workers KV Storage → Edit
- **Zone** → `gosme.my` → Read (optional, for future automation)

Store as **`CLOUDFLARE_API_TOKEN`** in Cursor Cloud environment secrets (`khairul-haizam/vividworks-site`) and in Coolify **vividworks-laravel-staging-api** env (never commit).

**Account ID:** `c94c29ad05e4f2515ebfe1163b150478` → `CLOUDFLARE_ACCOUNT_ID`

Coolify **vividworks-laravel-staging-api** (2026-12-11): env keys above are set in Coolify DB + on-disk `.env` (token not committed). `SITE_PUBLISH_R2_ENABLED=true`. Redeploy after Coolify UI edits so the container keeps them.

## 4. Coolify API container env

```bash
SITE_PUBLISH_R2_ENABLED=true
SITE_PUBLISH_R2_BUCKET=vividworks-site-releases-staging
SITE_PUBLISH_KV_NAMESPACE_ID=00c24917ab1b43f987238912683a16ab
CLOUDFLARE_ACCOUNT_ID=c94c29ad05e4f2515ebfe1163b150478
CLOUDFLARE_API_TOKEN=<from step 3>
SITE_PUBLISH_PARENT_HOST=gosme.my
```

Redeploy API after env change.

## 5. Smoke test

After publish with slug on staging API:

- R2 bucket contains `releases/{uuid}/manifest.json`
- KV key `pub:gosme.my:{slug}` exists (Cloudflare dashboard → KV → browse)

## Note on agent MCP

MCP on Soyahosting can list R2/KV. Laravel on the VPS uses `CLOUDFLARE_API_TOKEN` (R2 + KV write). First smoke (2026-12-11): R2 `releases/fe55a256-…/{manifest.json,pages/index.html,assets/site.css}` and KV `pub:gosme.my:spae2e-demo`.