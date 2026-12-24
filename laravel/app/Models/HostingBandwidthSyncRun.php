<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class HostingBandwidthSyncRun extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'hosting_bandwidth_sync_runs';

    /** @var list<string> */
    protected $fillable = [
        'id',
        'mode',
        'source',
        'status',
        'usage_date',
        'period_key',
        'window_start',
        'window_end',
        'hostname_count',
        'tenant_count',
        'records_inserted',
        'records_updated',
        'records_skipped',
        'unmapped_records',
        'unknown_cache_statuses',
        'error_message',
        'started_at',
        'finished_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'usage_date' => 'date:Y-m-d',
            'window_start' => 'datetime',
            'window_end' => 'datetime',
            'hostname_count' => 'integer',
            'tenant_count' => 'integer',
            'records_inserted' => 'integer',
            'records_updated' => 'integer',
            'records_skipped' => 'integer',
            'unmapped_records' => 'integer',
            'unknown_cache_statuses' => 'array',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }
}
