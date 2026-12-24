<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantHostingUsage extends Model
{
    public $incrementing = false;

    protected $primaryKey = 'tenant_id';

    protected $keyType = 'string';

    protected $table = 'tenant_hosting_usage';

    /** @var list<string> */
    protected $fillable = [
        'tenant_id',
        'disk_used_bytes',
        'disk_releases_bytes',
        'disk_media_bytes',
        'disk_reconciled_at',
        'bandwidth_used_bytes',
        'bandwidth_period_start',
        'bandwidth_period_end',
        'bandwidth_reset_at',
        'last_bandwidth_rollover_period',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'disk_used_bytes' => 'integer',
            'disk_releases_bytes' => 'integer',
            'disk_media_bytes' => 'integer',
            'disk_reconciled_at' => 'datetime',
            'bandwidth_used_bytes' => 'integer',
            'bandwidth_period_start' => 'date',
            'bandwidth_period_end' => 'date',
            'bandwidth_reset_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
