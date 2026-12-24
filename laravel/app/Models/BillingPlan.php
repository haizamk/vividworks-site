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
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'disk_quota_bytes' => 'integer',
            'bandwidth_quota_bytes' => 'integer',
            'usage_reset_day' => 'integer',
        ];
    }
}