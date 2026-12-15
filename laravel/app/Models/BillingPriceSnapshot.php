<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class BillingPriceSnapshot extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'plan_code',
        'interval_unit',
        'interval_count',
        'amount',
        'currency',
        'catalog_version',
        'sandbox_test_only',
        'created_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'interval_count' => 'integer',
            'amount' => 'decimal:2',
            'sandbox_test_only' => 'boolean',
            'created_at' => 'datetime',
        ];
    }
}