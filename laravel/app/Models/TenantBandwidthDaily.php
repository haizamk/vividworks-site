<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantBandwidthDaily extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'tenant_bandwidth_daily';

    /** @var list<string> */
    protected $fillable = [
        'id',
        'tenant_id',
        'usage_date',
        'hostname',
        'source',
        'bytes_sent',
        'cache_hit_bytes',
        'cache_miss_bytes',
        'unknown_cache_bytes',
        'request_count',
        'window_start',
        'window_end',
        'synced_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'usage_date' => 'date:Y-m-d',
            'bytes_sent' => 'integer',
            'cache_hit_bytes' => 'integer',
            'cache_miss_bytes' => 'integer',
            'unknown_cache_bytes' => 'integer',
            'request_count' => 'integer',
            'window_start' => 'datetime',
            'window_end' => 'datetime',
            'synced_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
