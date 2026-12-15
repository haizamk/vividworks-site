<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class BillingCatalogPrice extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'plan_code',
        'interval_unit',
        'interval_count',
        'amount',
        'currency',
        'sandbox_test_only',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'interval_count' => 'integer',
            'amount' => 'decimal:2',
            'sandbox_test_only' => 'boolean',
        ];
    }
}