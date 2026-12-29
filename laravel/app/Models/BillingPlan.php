<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BillingPlan extends Model
{
    public $incrementing = false;

    protected $primaryKey = 'plan_code';

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'plan_code',
        'display_name',
        'sort_order',
        'disk_quota_bytes',
        'bandwidth_quota_bytes',
        'usage_reset_day',
        'max_databases',
        'database_storage_quota_bytes',
        'database_max_connections',
        'database_external_access',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'disk_quota_bytes' => 'integer',
            'bandwidth_quota_bytes' => 'integer',
            'usage_reset_day' => 'integer',
            'max_databases' => 'integer',
            'database_storage_quota_bytes' => 'integer',
            'database_max_connections' => 'integer',
            'database_external_access' => 'boolean',
        ];
    }
}