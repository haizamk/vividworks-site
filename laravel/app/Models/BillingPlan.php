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
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }
}