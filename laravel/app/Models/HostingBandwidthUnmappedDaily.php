<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class HostingBandwidthUnmappedDaily extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'hosting_bandwidth_unmapped_daily';

    /** @var list<string> */
    protected $fillable = [
        'id',
        'usage_date',
        'hostname',
        'source',
        'bytes_sent',
        'request_count',
        'reason',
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
            'request_count' => 'integer',
            'window_start' => 'datetime',
            'window_end' => 'datetime',
            'synced_at' => 'datetime',
        ];
    }
}
