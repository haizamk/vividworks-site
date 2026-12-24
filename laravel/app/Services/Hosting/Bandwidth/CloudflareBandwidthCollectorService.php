<?php

namespace App\Services\Hosting\Bandwidth;

use App\Models\HostingBandwidthSyncRun;
use App\Models\HostingBandwidthUnmappedDaily;
use App\Models\TenantBandwidthDaily;
use App\Models\TenantHostingUsage;
use App\Models\TenantHostingUsageMonthly;
use App\Services\Hosting\HostingQuotaResolver;
use App\Services\Hosting\TenantBandwidthRolloverService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Authoritative Phase 1B Bandwidth Collector (GOSME-D2-OD-02).
 * - Source: Cloudflare GraphQL httpRequestsAdaptiveGroups (clientRequestHttpHost + edgeResponseBytes)
 * - Strategy: idempotent upsert-overwrite per (tenant_id, usage_date, hostname, source) — NEVER `+=`
 * - Excludes demo-*, reserved subdomains, apex, foreign hosts, and /api/site-releases/* capability URLs (OD-02-03)
 * - Never overwrites valid data with zeros on API failure / incomplete windows
 * - Protects closed OD-01 periods from silent mutation
 */
final class CloudflareBandwidthCollectorService
{
    public const SOURCE = 'cloudflare_graphql';

    public function __construct(
        private CloudflareGraphqlBandwidthClient $client,
        private HostnameTenantMapper $mapper,
        private HostingQuotaResolver $quotaResolver,
        private TenantBandwidthRolloverService $rolloverService,
    ) {}

    /**
     * Sync a single MYT calendar date from Cloudflare GraphQL.
     */
    public function syncDate(
        CarbonImmutable $mytDate,
        bool $isFullWindow = true,
        string $mode = 'daily_sync',
    ): HostingBandwidthSyncRun {
        $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');
        $dayStartMyt = $mytDate->setTimezone($tz)->startOfDay();
        $dayEndMyt = $dayStartMyt->endOfDay();
        $usageDate = $dayStartMyt->toDateString();
        $periodKey = $dayStartMyt->format('Y-m');
        $startedAt = CarbonImmutable::now('UTC');

        $run = HostingBandwidthSyncRun::query()->create([
            'id' => (string) Str::uuid(),
            'mode' => $mode,
            'source' => self::SOURCE,
            'status' => 'INCOMPLETE',
            'usage_date' => $usageDate,
            'period_key' => $periodKey,
            'window_start' => $dayStartMyt->utc(),
            'window_end' => $dayEndMyt->utc(),
            'started_at' => $startedAt,
        ]);

        $result = $this->client->fetchWindow($dayStartMyt->utc(), $dayEndMyt->utc());

        if ($result->status === 'MISSING_CONFIG') {
            $run->forceFill([
                'status' => 'SKIPPED',
                'error_message' => $result->errorMessage,
                'finished_at' => CarbonImmutable::now('UTC'),
            ])->save();

            Log::info('hosting_bandwidth.sync_skipped', ['usage_date' => $usageDate, 'reason' => 'missing_config']);

            return $run;
        }

        if ($result->status === 'FAILED') {
            $run->forceFill([
                'status' => 'FAILED',
                'error_message' => $result->errorMessage,
                'finished_at' => CarbonImmutable::now('UTC'),
            ])->save();

            Log::warning('hosting_bandwidth.sync_failed', ['usage_date' => $usageDate, 'error' => $result->errorMessage]);

            return $run;
        }

        if ($result->status === 'INCOMPLETE' || $result->truncated) {
            $run->forceFill([
                'status' => 'INCOMPLETE',
                'error_message' => $result->errorMessage,
                'finished_at' => CarbonImmutable::now('UTC'),
            ])->save();

            Log::warning('hosting_bandwidth.sync_incomplete', ['usage_date' => $usageDate, 'error' => $result->errorMessage]);

            return $run;
        }

        // Aggregate raw rows by normalized hostname
        /** @var array<string, array{bytes_sent: int, cache_hit_bytes: int, cache_miss_bytes: int, unknown_cache_bytes: int, request_count: int}> $byHost */
        $byHost = [];
        /** @var list<string> $unknownStatuses */
        $unknownStatuses = [];

        foreach ($result->rows as $row) {
            $normalizedHost = HostnameTenantMapper::normalizeHostname($row['hostname']);
            if ($normalizedHost === '') {
                continue;
            }

            if (! isset($byHost[$normalizedHost])) {
                $byHost[$normalizedHost] = [
                    'bytes_sent' => 0,
                    'cache_hit_bytes' => 0,
                    'cache_miss_bytes' => 0,
                    'unknown_cache_bytes' => 0,
                    'request_count' => 0,
                ];
            }

            $bytes = max(0, (int) $row['edge_response_bytes']);
            $count = max(0, (int) $row['count']);
            $classification = CacheStatusClassifier::classify($row['cache_status']);

            // Official total counted ONCE via edgeResponseBytes regardless of cache status
            $byHost[$normalizedHost]['bytes_sent'] += $bytes;
            $byHost[$normalizedHost]['request_count'] += $count;

            if ($classification === 'hit') {
                $byHost[$normalizedHost]['cache_hit_bytes'] += $bytes;
            } elseif ($classification === 'miss') {
                $byHost[$normalizedHost]['cache_miss_bytes'] += $bytes;
            } else {
                $byHost[$normalizedHost]['unknown_cache_bytes'] += $bytes;
                $rawCache = strtolower(trim((string) $row['cache_status']));
                $unknownStatuses[] = $rawCache === '' ? '(empty)' : $rawCache;
            }
        }

        $unknownStatuses = array_values(array_unique($unknownStatuses));
        if ($unknownStatuses !== []) {
            Log::warning('hosting_bandwidth.unknown_cache_status', [
                'usage_date' => $usageDate,
                'statuses' => $unknownStatuses,
            ]);
        }

        $inserted = 0;
        $updated = 0;
        $skipped = 0;
        $unmapped = 0;
        $affectedTenantIds = [];
        $seenTenantHostPairs = [];
        $syncedAt = CarbonImmutable::now('UTC');

        DB::transaction(function () use (
            $byHost,
            $usageDate,
            $periodKey,
            $dayStartMyt,
            $dayEndMyt,
            $syncedAt,
            $isFullWindow,
            $mode,
            &$inserted,
            &$updated,
            &$skipped,
            &$unmapped,
            &$affectedTenantIds,
            &$seenTenantHostPairs,
        ): void {
            foreach ($byHost as $hostname => $metrics) {
                $mapping = $this->mapper->resolve($hostname);
                if (! $mapping['mapped'] || $mapping['tenant_id'] === null) {
                    $unmapped++;
                    $this->upsertUnmapped($usageDate, $hostname, $metrics, $mapping['reason'], $dayStartMyt, $dayEndMyt, $syncedAt);
                    continue;
                }

                $tenantId = $mapping['tenant_id'];

                // Closed-period protection (OD-01 / Section 8.3): never silently mutate closed months
                $isClosed = TenantHostingUsageMonthly::query()
                    ->where('tenant_id', $tenantId)
                    ->where('period_key', $periodKey)
                    ->exists();

                if ($isClosed && $mode !== 'final_month_end') {
                    $skipped++;
                    Log::warning('hosting_bandwidth.late_data_closed_period', [
                        'tenant_id' => $tenantId,
                        'hostname' => $hostname,
                        'usage_date' => $usageDate,
                        'period_key' => $periodKey,
                        'bytes_sent' => $metrics['bytes_sent'],
                    ]);
                    continue;
                }

                if ($isClosed) {
                    $skipped++;
                    continue;
                }

                $affectedTenantIds[$tenantId] = true;
                $seenTenantHostPairs[$tenantId.'|'.$hostname] = true;

                $existing = TenantBandwidthDaily::query()
                    ->where('tenant_id', $tenantId)
                    ->where('usage_date', $usageDate)
                    ->where('hostname', $hostname)
                    ->where('source', self::SOURCE)
                    ->first();

                $attrs = [
                    'bytes_sent' => $metrics['bytes_sent'],
                    'cache_hit_bytes' => $metrics['cache_hit_bytes'],
                    'cache_miss_bytes' => $metrics['cache_miss_bytes'],
                    'unknown_cache_bytes' => $metrics['unknown_cache_bytes'],
                    'request_count' => $metrics['request_count'],
                    'window_start' => $dayStartMyt->utc(),
                    'window_end' => $dayEndMyt->utc(),
                    'synced_at' => $syncedAt,
                ];

                if ($existing === null) {
                    TenantBandwidthDaily::query()->create(array_merge([
                        'id' => (string) Str::uuid(),
                        'tenant_id' => $tenantId,
                        'usage_date' => $usageDate,
                        'hostname' => $hostname,
                        'source' => self::SOURCE,
                    ], $attrs));
                    $inserted++;
                } else {
                    // Upsert-overwrite (NEVER increment)
                    $existing->forceFill($attrs)->save();
                    $updated++;
                }
            }

            // Full-window reconciliation: zero stale open-period rows missing from complete response
            if ($isFullWindow) {
                $existingDayRows = TenantBandwidthDaily::query()
                    ->where('usage_date', $usageDate)
                    ->where('source', self::SOURCE)
                    ->get();

                foreach ($existingDayRows as $row) {
                    $key = $row->tenant_id.'|'.$row->hostname;
                    if (isset($seenTenantHostPairs[$key])) {
                        continue;
                    }

                    $isClosed = TenantHostingUsageMonthly::query()
                        ->where('tenant_id', $row->tenant_id)
                        ->where('period_key', $periodKey)
                        ->exists();

                    if ($isClosed) {
                        continue;
                    }

                    if ((int) $row->bytes_sent !== 0 || (int) $row->request_count !== 0) {
                        $row->forceFill([
                            'bytes_sent' => 0,
                            'cache_hit_bytes' => 0,
                            'cache_miss_bytes' => 0,
                            'unknown_cache_bytes' => 0,
                            'request_count' => 0,
                            'window_start' => $dayStartMyt->utc(),
                            'window_end' => $dayEndMyt->utc(),
                            'synced_at' => $syncedAt,
                        ])->save();
                        $updated++;
                        $affectedTenantIds[(string) $row->tenant_id] = true;
                    }
                }
            }

            // Recompute monthly aggregate for affected tenants strictly within current MYT period
            $cycle = $this->quotaResolver->currentCycle($dayStartMyt);
            foreach (array_keys($affectedTenantIds) as $tenantId) {
                $isClosed = TenantHostingUsageMonthly::query()
                    ->where('tenant_id', $tenantId)
                    ->where('period_key', $periodKey)
                    ->exists();

                if ($isClosed) {
                    continue;
                }

                $sumBytes = (int) TenantBandwidthDaily::query()
                    ->where('tenant_id', $tenantId)
                    ->where('source', self::SOURCE)
                    ->whereBetween('usage_date', [
                        $cycle['period_start']->toDateString(),
                        $cycle['period_end']->toDateString(),
                    ])
                    ->sum('bytes_sent');

                $usage = TenantHostingUsage::query()->lockForUpdate()->find($tenantId);
                if ($usage === null) {
                    TenantHostingUsage::query()->create([
                        'tenant_id' => $tenantId,
                        'disk_used_bytes' => 0,
                        'disk_releases_bytes' => 0,
                        'disk_media_bytes' => 0,
                        'bandwidth_used_bytes' => $sumBytes,
                        'bandwidth_period_start' => $cycle['period_start']->toDateString(),
                        'bandwidth_period_end' => $cycle['period_end']->toDateString(),
                        'bandwidth_reset_at' => $cycle['reset_at']->utc(),
                    ]);
                } else {
                    $usage->forceFill([
                        'bandwidth_used_bytes' => $sumBytes,
                        'bandwidth_period_start' => $cycle['period_start']->toDateString(),
                        'bandwidth_period_end' => $cycle['period_end']->toDateString(),
                        'bandwidth_reset_at' => $cycle['reset_at']->utc(),
                    ])->save();
                }
            }
        });

        $finalStatus = ($skipped > 0 && $inserted === 0 && $updated === 0)
            ? 'SKIPPED'
            : 'SUCCESS';

        $run->forceFill([
            'status' => $finalStatus,
            'hostname_count' => count($byHost),
            'tenant_count' => count($affectedTenantIds),
            'records_inserted' => $inserted,
            'records_updated' => $updated,
            'records_skipped' => $skipped,
            'unmapped_records' => $unmapped,
            'unknown_cache_statuses' => $unknownStatuses !== [] ? $unknownStatuses : null,
            'finished_at' => CarbonImmutable::now('UTC'),
        ])->save();

        Log::info('hosting_bandwidth.sync_complete', [
            'usage_date' => $usageDate,
            'status' => $finalStatus,
            'hostnames' => count($byHost),
            'tenants' => count($affectedTenantIds),
            'inserted' => $inserted,
            'updated' => $updated,
            'skipped' => $skipped,
            'unmapped' => $unmapped,
        ]);

        return $run;
    }

    /**
     * OD-02-04 month-end sequence (intended for 1st of month at 00:15 MYT).
     * Period boundary strictly remains 00:00 MYT.
     * Aborts before rollover if final sync does NOT succeed.
     *
     * @return array{status: string, sync_run_id: string, rollover: array{processed: int, skipped: int}|null}
     */
    public function runMonthEndFinalSyncAndRollover(?CarbonImmutable $nowMyt = null): array
    {
        $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');
        $ref = ($nowMyt ?? CarbonImmutable::now($tz))->setTimezone($tz);
        $cycle = $this->quotaResolver->currentCycle($ref);
        $lastDayOfClosingMonth = $cycle['period_start']->subDay();
        $closingStart = $lastDayOfClosingMonth->startOfMonth();
        $closingEnd = $lastDayOfClosingMonth->endOfMonth();

        $syncRun = $this->syncDate($lastDayOfClosingMonth, true, 'final_month_end');

        if (! in_array($syncRun->status, ['SUCCESS', 'SKIPPED'], true)) {
            Log::warning('hosting_bandwidth.rollover_aborted_sync_incomplete', [
                'sync_run_id' => $syncRun->id,
                'sync_status' => $syncRun->status,
                'closing_date' => $lastDayOfClosingMonth->toDateString(),
            ]);

            return [
                'status' => $syncRun->status,
                'sync_run_id' => $syncRun->id,
                'rollover' => null,
            ];
        }

        // Compute authoritative closing-month totals & new-month already-accrued totals from daily buckets
        $closingTotals = TenantBandwidthDaily::query()
            ->selectRaw('tenant_id, SUM(bytes_sent) as total_bytes')
            ->where('source', self::SOURCE)
            ->whereBetween('usage_date', [$closingStart->toDateString(), $closingEnd->toDateString()])
            ->groupBy('tenant_id')
            ->pluck('total_bytes', 'tenant_id')
            ->map(static fn ($v): int => (int) $v)
            ->all();

        $newPeriodTotals = TenantBandwidthDaily::query()
            ->selectRaw('tenant_id, SUM(bytes_sent) as total_bytes')
            ->where('source', self::SOURCE)
            ->whereBetween('usage_date', [$cycle['period_start']->toDateString(), $cycle['period_end']->toDateString()])
            ->groupBy('tenant_id')
            ->pluck('total_bytes', 'tenant_id')
            ->map(static fn ($v): int => (int) $v)
            ->all();

        $rollover = $this->rolloverService->rolloverAll($ref, $closingTotals, $newPeriodTotals);

        return [
            'status' => 'SUCCESS',
            'sync_run_id' => $syncRun->id,
            'rollover' => $rollover,
        ];
    }

    /**
     * @param  array{bytes_sent: int, request_count: int}  $metrics
     */
    private function upsertUnmapped(
        string $usageDate,
        string $hostname,
        array $metrics,
        string $reason,
        CarbonImmutable $windowStart,
        CarbonImmutable $windowEnd,
        CarbonImmutable $syncedAt,
    ): void {
        $existing = HostingBandwidthUnmappedDaily::query()
            ->where('usage_date', $usageDate)
            ->where('hostname', $hostname)
            ->where('source', self::SOURCE)
            ->first();

        $attrs = [
            'bytes_sent' => $metrics['bytes_sent'],
            'request_count' => $metrics['request_count'],
            'reason' => $reason,
            'window_start' => $windowStart->utc(),
            'window_end' => $windowEnd->utc(),
            'synced_at' => $syncedAt,
        ];

        if ($existing === null) {
            HostingBandwidthUnmappedDaily::query()->create(array_merge([
                'id' => (string) Str::uuid(),
                'usage_date' => $usageDate,
                'hostname' => $hostname,
                'source' => self::SOURCE,
            ], $attrs));
        } else {
            $existing->forceFill($attrs)->save();
        }
    }
}
