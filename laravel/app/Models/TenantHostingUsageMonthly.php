<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantHostingUsageMonthly extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'tenant_hosting_usage_monthly';

    /** @var list<string> */
    protected $fillable = [
        'id',
        'tenant_id',
        'period_key',
        'disk_used_bytes',
        'bandwidth_used_bytes',
        'closed_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'disk_used_bytes' => 'integer',
            'bandwidth_used_bytes' => 'integer',
            'closed_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
