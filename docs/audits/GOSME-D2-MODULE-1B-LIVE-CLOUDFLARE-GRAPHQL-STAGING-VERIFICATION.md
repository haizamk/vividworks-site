# GOSME D2 Module 1B — Live Cloudflare GraphQL Integration Verification (Isolated Staging Clone)

**Decision Reference:** `GOSME-D2-OD-02`
**Branch:** `redesign/gosme-dashboard-d2`
**Accepted Implementation Commit:** `a19cef7`
**Audit Reference Commit:** `3403b2d`
**Test Date:** `2026-12-24` (MYT / `UTC+8`)
**Overall Status:** `PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION`

---

## 1. Executive Summary

A read-only live integration test of `CloudflareGraphqlBandwidthClient` and `CloudflareBandwidthCollectorService` was executed against the live Cloudflare GraphQL Analytics API (`httpRequestsAdaptiveGroups`) for zone `gosme.my` and an **isolated PostgreSQL 15 staging clone** (`d2-live-pg` / `vividworks_staging_clone`) restored from a read-only `pg_dump` of `vividworks_staging_db`.

| Verification Area | Status | Summary |
|---|---|---|
| Branch, HEAD & Pre-Flight | **PASS** | `redesign/gosme-dashboard-d2` at `a19cef7`; clean tracked tree |
| Read-Only Token Boundary | **PASS** | Account API Token (`cfat_...`, 53 chars) succeeded on GraphQL Analytics (HTTP `200`, `errors: null`) and was rejected on DNS records (HTTP `403`, `Authentication error`) |
| Isolated PG15 Clone | **PASS** | Restored read-only `vividworks_staging_db` dump into isolated Docker PG15 container `d2-live-pg` (no host port binding); migrations applied cleanly |
| Live GraphQL Smoke Test | **PASS** | Canonical `clientRequestHttpHost`, `cacheStatus`, `sum.edgeResponseBytes`, `count` returned complete un-truncated data (`truncated: false`) for both `2026-12-23` and `2026-12-24` MYT |
| Exclusion & Quarantine Logic | **PASS** | Live `m.gosme.my`, `www.gosme.my`, `gosme.my`, `demo-spae2e-demo.gosme.my`, `bisnesanda.gosme.my`, and `notexistsapp.gosme.my` all excluded/quarantined accurately |
| Active Customer Hostname Mapping | **NOT VERIFIED** | Staging clone `site_publications` contains only `demo-spae2e-demo.gosme.my` (excluded by policy). Zero active customer hostnames with live traffic existed in the clone — no synthetic mappings were fabricated |
| Byte Aggregation & Cache Breakdown | **PASS** | Exact byte-for-byte match between Cloudflare GraphQL (`18,192` bytes, `30` requests) and PG15 clone (`18,192` bytes, `30` requests) for `2026-12-23` MYT; zero double counting |
| Idempotency (Sync ×2) | **PASS** | Running `hosting:sync-bandwidth --date=2026-12-23 --force` twice produced 2 `SUCCESS` rows in `hosting_bandwidth_sync_runs` and identical 5 rows (`18,192` bytes) in `hosting_bandwidth_unmapped_daily` with zero duplicates |
| Failure Handling (8/8 Scenarios) | **PASS** | PHPUnit suite passed **15/15 (98 assertions, 0.447s)** plus inline checks for `MISSING_CONFIG` (missing zone ID only) and `ConnectionException` timeout with `[REDACTED]` token protection |
| Production & Scope Safeguards | **PASS** | Zero production DB writes, zero live staging DB writes, zero Cloudflare config mutations; all 4 runtime guards remain OFF |

---

## 2. Commit and Branch Verification

- **Branch:** `redesign/gosme-dashboard-d2`
- **HEAD Commit:** `a19cef7` (`feat(hosting): implement D2 Module 1B Cloudflare GraphQL bandwidth collector (OD-02)`)
- **Previous Audit Commit:** `3403b2d` (`docs(audit): add GOSME D2 Module 1B bandwidth metering architecture audit`)
- **Untracked Files:** 6 pre-existing untracked files under `laravel/` were untouched.
- **Application Code Changes:** **None** (no bugs encountered in `CloudflareGraphqlBandwidthClient`, `HostnameTenantMapper`, or `CloudflareBandwidthCollectorService`).

---

## 3. Cloudflare Token Scope Verification (Sanitized — No Token Values)

Credential source: `/tmp/gosme-cf-analytics-ro.env` on `ag-coolify` (owner-injected, read only in memory; never printed, logged, or stored in Git/DB).

| Check | Result | Sanitized Evidence |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` presence | `SET` | Length `53` chars after stripping surrounding `<...>` brackets in memory |
| Token type | Account API Token | `HAS_CFAT_PREFIX=True`, `HAS_CFUT_PREFIX=False` |
| `CLOUDFLARE_ZONE_ID` match | **YES** | Matches `f9398de8615fb996429ce98c96a91e49` (`gosme.my`) |
| `GET /client/v4/user/tokens/verify` | HTTP `401` (Expected for `cfat_` Account Token) | `{"success":false,"errors":[{"code":1000,"message":"Invalid API Token"}]}` — `/user/tokens/verify` only validates User API Tokens (`cfut_`) |
| `POST /client/v4/graphql` (1-row `httpRequestsAdaptiveGroups` read-only check) | **HTTP `200`** | `{"data":{"viewer":{"zones":[{"httpRequestsAdaptiveGroups":[{"count":1}]}]}},"errors":null}` |
| `GET /client/v4/zones/{zone_id}/dns_records?per_page=1` (scope boundary check) | **HTTP `403`** | `{"success":false,"errors":[{"code":10000,"message":"Authentication error"}]}` — confirms token lacks DNS read/write access |

> **Operational Hygiene Resolution (2026-12-24):**
> - The token value inside `/tmp/gosme-cf-analytics-ro.env` had originally been wrapped in literal angle brackets (`<...>`) with permissions `664` (`-rw-rw-r--`).
> - Following owner authorization on `2026-12-24`, the temporary secret file `/tmp/gosme-cf-analytics-ro.env` has been **deleted** from `ag-coolify` (`TEMP_SECRET_DELETED=YES`) without reading, printing, or logging its token value.

---

## 4. Database Isolation Evidence

- **Database Host:** `d2-live-pg` (ephemeral `postgres:15-alpine` container on isolated Docker network `d2-live-net`, **no host port binding**)
- **Database Name:** `vividworks_staging_clone`
- **Source Dump:** Read-only stream from `ag-centralpg` (`sudo -u postgres pg_dump --no-owner --no-acl vividworks_staging_db`), piped through `grep -v '^SET transaction_timeout'` for PG17→PG15 compatibility.
- **Live Staging DB / Production DB Touched:** **NO**
- **Migrations Applied to Clone:**
  - `2026_12_20_210000_create_media_assets_table` (17.63ms)
  - `2026_12_20_211000_add_grace_period_to_billing_subscriptions` (0.88ms)
  - `2026_12_21_150000_add_paypal_sync_columns_to_billing_catalog_prices` (15.67ms)
  - `2026_12_21_173000_create_promotions_table` (11.56ms)
  - `2026_12_21_201000_create_support_tickets_tables` (20.45ms)
  - `2026_12_24_210000_add_hosting_quotas_to_billing_plans_table` (10.76ms)
  - `2026_12_24_210100_add_total_bytes_to_site_releases_table` (3.46ms)
  - `2026_12_24_210200_create_tenant_hosting_usage_tables` (21.83ms)
  - `2026_12_24_220000_evolve_tenant_bandwidth_daily_for_cloudflare_graphql` (36.97ms)
- **Verified Tables Present in Clone:**
  - `tenant_bandwidth_daily`
  - `hosting_bandwidth_unmapped_daily`
  - `hosting_bandwidth_sync_runs`
  - `tenant_hosting_usage`
  - `tenant_hosting_usage_monthly`
- **Clone `site_publications` Snapshot (Before Test):**

| `id` | `tenant_id` | `slug` | `parent_host` | `has_active_release` |
|---|---|---|---|---|
| `219b8c31-6ded-455f-962f-637810faa67d` | `01a26542-219b-7135-af84-d23557cbe317` | `demo-spae2e-demo` | `gosme.my` | `true` |

---

## 5. Live GraphQL Query Evidence

Executed via `App\Services\Hosting\Bandwidth\CloudflareGraphqlBandwidthClient::fetchWindow()` inside `vividworks-platform-staging:20261128T142623Z` (PHP `8.4.28`).

Canonical fields queried:
- `clientRequestHttpHost` (NOT deprecated `clientRequestHTTPHost`)
- `cacheStatus`
- `sum.edgeResponseBytes`
- `count`

### Completed Day: `2026-12-23` MYT (`2026-12-22T16:00:00Z` → `2026-12-23T15:59:59Z`)

- `status`: `OK`
- `truncated`: `false`
- `error_message`: `null`
- `raw_row_count`: `5`
- `distinct_hostnames`: `5`
- `total_bytes`: `18,192`
- `total_requests`: `30`
- `cacheStatus` distribution: `none` (`18,192` bytes, `30` requests, bucket=`miss`)

| Hostname | `edgeResponseBytes` | Requests | `cacheStatus` |
|---|---:|---:|---|
| `m.gosme.my` | `7,120` | `12` | `none` |
| `www.gosme.my` | `7,041` | `14` | `none` |
| `demo-spae2e-demo.gosme.my` | `2,243` | `1` | `none` |
| `bisnesanda.gosme.my` | `1,238` | `2` | `none` |
| `notexistsapp.gosme.my` | `550` | `1` | `none` |

### Partial Day: `2026-12-24` MYT (`2026-12-23T16:00:00Z` → `2026-12-24T15:59:59Z`)

- `status`: `OK`
- `truncated`: `false`
- `error_message`: `null`
- `raw_row_count`: `4`
- `distinct_hostnames`: `4`
- `total_bytes`: `20,583`
- `total_requests`: `26`
- `cacheStatus` distribution: `none` (`20,583` bytes, `26` requests, bucket=`miss`)

| Hostname | `edgeResponseBytes` | Requests | `cacheStatus` |
|---|---:|---:|---|
| `www.gosme.my` | `6,645` | `13` | `none` |
| `m.gosme.my` | `5,930` | `10` | `none` |
| `gosme.my` | `5,763` | `2` | `none` |
| `demo-spae2e-demo.gosme.my` | `2,245` | `1` | `none` |

---

## 6. Query Window and Completeness

- Both MYT calendar windows returned `truncated: false` with `raw_row_count` far below `query_limit` (`10,000`).
- `2026-12-23` MYT (`2026-12-22T16:00:00Z` to `2026-12-23T15:59:59Z`) was selected for the controlled collector sync because it represents a complete 24-hour MYT day.
- `httpRequestsAdaptiveGroups` adaptive sampling may apply at higher traffic volumes on Cloudflare Free plans; at the observed volume (`26–30` requests/day), no truncation or error occurred.

---

## 7. Hostname Mapping Results

Evaluated using `App\Services\Hosting\Bandwidth\HostnameTenantMapper` against `vividworks_staging_clone.site_publications`:

| Hostname | Date(s) Observed | Classification | `reason` | Tenant Assigned |
|---|---|---|---|---|
| `m.gosme.my` | `2026-12-23`, `2026-12-24` | Excluded | `reserved_subdomain` | None |
| `www.gosme.my` | `2026-12-23`, `2026-12-24` | Excluded | `reserved_subdomain` | None |
| `gosme.my` | `2026-12-24` | Excluded | `apex_host` | None |
| `demo-spae2e-demo.gosme.my` | `2026-12-23`, `2026-12-24` | Excluded | `staging_prefix_excluded` | None |
| `bisnesanda.gosme.my` | `2026-12-23` | Unmapped (quarantined) | `no_active_publication` | None |
| `notexistsapp.gosme.my` | `2026-12-23` | Unmapped (quarantined) | `no_active_publication` | None |

- **Mapped customer hostnames:** `0`
- **Mapping conflicts:** `0`
- **Clone publications with zero traffic:** `0` (only `demo-spae2e-demo` existed in clone, and it had traffic that was correctly excluded via `staging_prefix_excluded`).
- **Honest Status:** **Active customer hostname-to-tenant live mapping is `NOT VERIFIED`** because no active non-`demo-` customer publication existed in the staging clone. No synthetic records were created.

---

## 8. Cache Status and Byte Aggregation

- Every live row returned `cacheStatus = "none"`, classified by `CacheStatusClassifier::classify('none')` as `"miss"`.
- Formula invariant verified: `bytes_sent = SUM(edgeResponseBytes) = cache_hit_bytes + cache_miss_bytes + unknown_cache_bytes`.
- For `2026-12-23` MYT:
  - Cloudflare GraphQL total: `18,192` bytes, `30` requests
  - `cache_hit_bytes`: `0`
  - `cache_miss_bytes`: `18,192`
  - `unknown_cache_bytes`: `0`
  - `tenant_bandwidth_daily` rows: `0` (all 5 hostnames excluded/quarantined)
  - `hosting_bandwidth_unmapped_daily` total: `18,192` bytes, `30` requests (**exact match, zero double counting**)

---

## 9. PostgreSQL Clone Write Verification

Command executed (process-level env injection only; no `--final-month-end`, no rollover):

```bash
php artisan hosting:sync-bandwidth --date=2026-12-23 --force
```

### Run 1 Output (`exit=0`)

```text
Bandwidth sync date=2026-12-23 status=SUCCESS hostnames=5 tenants=0 inserted=0 updated=0 skipped=0 unmapped=5
```

### `hosting_bandwidth_unmapped_daily` (Identical After Run 1 and Run 2)

```text
 usage_date |         hostname          |       source       |         reason          | bytes_sent | request_count
------------+---------------------------+--------------------+-------------------------+------------+---------------
 2026-12-23 | bisnesanda.gosme.my       | cloudflare_graphql | no_active_publication   |       1238 |             2
 2026-12-23 | demo-spae2e-demo.gosme.my | cloudflare_graphql | staging_prefix_excluded |       2243 |             1
 2026-12-23 | m.gosme.my                | cloudflare_graphql | reserved_subdomain      |       7120 |            12
 2026-12-23 | notexistsapp.gosme.my     | cloudflare_graphql | no_active_publication   |        550 |             1
 2026-12-23 | www.gosme.my              | cloudflare_graphql | reserved_subdomain      |       7041 |            14
(5 rows)
```

Aggregate check:

```text
 total_unmapped_bytes | total_unmapped_requests | unmapped_rows
----------------------+-------------------------+---------------
                18192 |                      30 |             5
```

---

## 10. Idempotency Results

### Run 2 Output (`exit=0`)

```text
Bandwidth sync date=2026-12-23 status=SUCCESS hostnames=5 tenants=0 inserted=0 updated=0 skipped=0 unmapped=5
```

### `hosting_bandwidth_sync_runs` (2 Execution Records Confirmed)

```text
                  id                  |    mode    |       source       | status  | usage_date | period_key | hostname_count | tenant_count | records_inserted | records_updated | records_skipped | unmapped_records |      window_start      |       window_end
--------------------------------------+------------+--------------------+---------+------------+------------+----------------+--------------+------------------+-----------------+-----------------+------------------+------------------------+------------------------
 8553af38-9a76-4604-a507-fc2fe94d3733 | daily_sync | cloudflare_graphql | SUCCESS | 2026-12-23 | 2026-12    |              5 |            0 |                0 |               0 |               0 |                5 | 2026-12-22 16:00:00+00 | 2026-12-23 15:59:59+00
 453cce0f-5a0f-4438-bf06-10817b0f43c7 | daily_sync | cloudflare_graphql | SUCCESS | 2026-12-23 | 2026-12    |              5 |            0 |                0 |               0 |               0 |                5 | 2026-12-22 16:00:00+00 | 2026-12-23 15:59:59+00
```

- Duplicate rows created: **0**
- Bytes increased on retry: **0** (`18,192` → `18,192`)
- `tenant_bandwidth_daily` rows: **0** → **0**
- Rollover invoked: **NO**

---

## 11. Failure Handling Results

### PHPUnit Suite (`PHP 8.4.28`, `PHPUnit 12.5.40`)

```text
vendor/bin/phpunit \
  tests/Unit/Hosting/BandwidthCollectorUnitTest.php \
  tests/Feature/HostingBandwidthCollectorTest.php \
  tests/Feature/HostingUsageApiTest.php

OK (15 tests, 98 assertions) — Time: 00:00.447
```

### Section 10 Failure Matrix (8/8 Scenarios Verified)

| # | Scenario | Result | Verification Method |
|---|---|---|---|
| 1 | HTTP `500` | **PASS** | `HostingBandwidthCollectorTest::test_od_02_04_final_sync_failure_blocks_rollover_and_retry_succeeds_idempotently` (preserves prior `5,000` bytes, blocks period close) |
| 2 | GraphQL errors | **PASS** | `BandwidthCollectorUnitTest::test_client_redacts_token_on_graphql_error_and_handles_http_failure` (`status=FAILED`, token redacted to `[REDACTED]`) |
| 3 | Timeout (`ConnectionException`) | **PASS** | Inline container check against `CloudflareGraphqlBandwidthClient` (`status=FAILED`, `complete=false`, `leaked=false`, `redacted=true`) |
| 4 | Missing token | **PASS** | `BandwidthCollectorUnitTest::test_client_returns_missing_config_when_token_or_zone_absent` (`status=MISSING_CONFIG`, `isComplete()=false`) |
| 5 | Missing zone ID (token set) | **PASS** | Inline container check against `CloudflareGraphqlBandwidthClient` (`status=MISSING_CONFIG`, `complete=false`, `leaked=false`) |
| 6 | Truncated / incomplete result | **PASS** | `BandwidthCollectorUnitTest::test_client_parses_valid_response_and_detects_truncated_window` (`status=INCOMPLETE`, `truncated=true`) |
| 7 | Unknown hostname | **PASS** | Live GraphQL test (`bisnesanda.gosme.my`, `notexistsapp.gosme.my`) + `HostingBandwidthCollectorTest::test_mapping_filters_reserved_demo_foreign_and_quarantines_unmapped_hosts` |
| 8 | Unknown cache status | **PASS** | `BandwidthCollectorUnitTest::test_cache_status_classifier_groups_hit_miss_and_unknown_statuses` + `HostingBandwidthCollectorTest::test_cache_accounting_counts_edge_response_bytes_once_and_logs_unknown_status` |

---

## 12. Limitations and Unresolved Issues

1. **Active customer hostname live mapping (`NOT VERIFIED`):** Staging clone `site_publications` contains only `demo-spae2e-demo.gosme.my`, and production has no published customer websites yet. End-to-end live mapping of an active customer `*.gosme.my` hostname into `tenant_bandwidth_daily` should be verified once the first real customer publication goes live (or in a dedicated staging test with an approved non-`demo-` publication).
2. **Temporary secret file hygiene (`RESOLVED`):** `/tmp/gosme-cf-analytics-ro.env` on `ag-coolify` (which originally had `<...>` angle brackets and mode `664`) has been deleted on `2026-12-24` (`TEMP_SECRET_DELETED=YES`) as it is no longer required.
3. **Cloudflare Adaptive Sampling:** `httpRequestsAdaptiveGroups` may sample data at high traffic volumes on the Free plan. No sampling/truncation occurred at the observed volume (`26–30` reqs/day).
4. **Separate Ops Issue (Unchanged, Out of Scope):** `vividworks-platform-staging-api` on `ag-coolify` still points to the retired Supabase pooler hostname (`aws-1-ap-northeast-1.pooler.supabase.com`). Not modified in this task.
5. **Capability URL Exclusion (OD-02-03):** `/api/site-releases/*` on `api.vividworks.my` remains intentionally excluded from customer bandwidth quotas.

---

## 13. Final Scope Control Verification

Confirmed in `laravel/config/hosting-usage.php`:

```php
'scheduler_enabled'   => (bool) env('HOSTING_USAGE_SCHEDULER_ENABLED', false),
'enforcement_enabled' => (bool) env('HOSTING_USAGE_ENFORCEMENT_ENABLED', false),
'bandwidth_enabled'   => (bool) env('HOSTING_USAGE_BANDWIDTH_ENABLED', false),
'bandwidth_source'    => (string) env('HOSTING_USAGE_BANDWIDTH_SOURCE', 'none'),
```

Cleanup confirmed on `ag-coolify`:
- `d2-live-pg` container removed.
- `d2-live-net` Docker network removed.
- `/tmp/d2-live-verify` and `/tmp/d2-live-restore.log` removed.
- `sudo docker ps -a | grep d2-live` returned `NONE`.
- `/tmp/gosme-cf-analytics-ro.env` deleted on `ag-coolify` (`TEMP_SECRET_DELETED=YES`).
- Zero production DB writes, zero production migrations, zero Cloudflare configuration changes, zero merge/push/deploy.

---

## 14. Owner Acceptance Recommendation

**Recommendation:** Accept **Live Cloudflare GraphQL Connectivity, Query Schema, Exclusion/Quarantine Logic, Clone Write Accuracy, Idempotency, and Failure Handling** as **VERIFIED**.

Keep **Active Customer Hostname Live Mapping** flagged as **`NOT VERIFIED`** until the first real active customer `*.gosme.my` publication receives live traffic.

Do **NOT** activate `HOSTING_USAGE_BANDWIDTH_ENABLED`, `HOSTING_USAGE_SCHEDULER_ENABLED`, `HOSTING_USAGE_ENFORCEMENT_ENABLED`, or change `HOSTING_USAGE_BANDWIDTH_SOURCE=none` in production yet. Separate owner approval is required for production activation.

---

## 15. Owner Partial Acceptance Decision (`2026-12-24`)

**Decision:** **`PARTIAL ACCEPTANCE`** — Approved by Project Owner on `2026-12-24`.
**Final Status:** **`PARTIAL ACCEPTED — CORE LIVE INTEGRATION VERIFIED — CUSTOMER HOSTNAME MAPPING PENDING REAL CUSTOMER PUBLICATION`**

### Accepted as `VERIFIED` (10/10 Core Items)

1. Live Cloudflare GraphQL connectivity (`POST /client/v4/graphql`).
2. Canonical query schema (`clientRequestHttpHost`, `cacheStatus`, `sum.edgeResponseBytes`, `count`).
3. Read-only token boundary (`cfat_...` Account API Token accepted on GraphQL Analytics `200`, rejected on DNS records `403`).
4. Isolated PostgreSQL 15 staging clone (`d2-live-pg` / `vividworks_staging_clone`).
5. Exclusion and quarantine logic (`reserved_subdomain`, `apex_host`, `staging_prefix_excluded`, `no_active_publication`).
6. Byte aggregation accuracy (`18,192` bytes / `30` requests exact match for `2026-12-23` MYT).
7. Cache accounting (single-count `edgeResponseBytes`; `cacheStatus = "none"` bucketed as `miss`).
8. Clone write accuracy (`hosting_bandwidth_unmapped_daily` exact parity with Cloudflare GraphQL source).
9. Idempotency (2 consecutive runs, 2 `SUCCESS` sync run records, 0 duplicate rows, 0 byte drift).
10. Failure handling (8/8 scenarios passed via PHPUnit 15/15 + inline `MISSING_CONFIG` / timeout checks with `[REDACTED]` token protection).

### Explicitly `NOT VERIFIED` (Outstanding Verification Item)

- **Active customer hostname-to-tenant mapping:** No active non-`demo-` customer publication existed in the isolated staging clone. No synthetic customer mapping was fabricated.
- **Re-test condition:** Re-verify once a real active customer `*.gosme.my` publication receives live traffic, or through a dedicated owner-approved staging publication.

### Follow-Up & Hygiene Actions Recorded

- This report is retained as the official live integration evidence record.
- Partial acceptance recorded across `docs/audits/GOSME-D2-MODULE-1B-BANDWIDTH-COLLECTOR-STAGING-VERIFICATION.md` and `docs/audits/GOSME-D2-MODULE-1B-BANDWIDTH-METERING-ARCHITECTURE-AUDIT.md`.
- Temporary secret file `/tmp/gosme-cf-analytics-ro.env` on `ag-coolify` deleted (`TEMP_SECRET_DELETED=YES`); no token values printed or logged.
- Zero application code modified (no bugs found during live verification).
- Zero merge, push, or deployment performed.

### Production Boundary & Runtime Controls

- All runtime controls remain **OFF**:
  - `HOSTING_USAGE_SCHEDULER_ENABLED=false`
  - `HOSTING_USAGE_ENFORCEMENT_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_ENABLED=false`
  - `HOSTING_USAGE_BANDWIDTH_SOURCE=none`
- **No production activation is authorized by this decision.** Any production activation requires separate owner approval after reviewing the operations plan, sync schedule, data validation, and customer hostname mapping readiness.
