<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommerceCoupon extends Model
{
    use HasUuids;

    protected $table = 'commerce_coupons';

    protected $fillable = [
        'store_id',
        'code',
        'discount_type',
        'discount_value',
        'min_order_sen',
        'max_uses',
        'used_count',
        'starts_at',
        'expires_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'integer',
            'min_order_sen' => 'integer',
            'max_uses' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<CommerceStore, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(CommerceStore::class, 'store_id');
    }
}
