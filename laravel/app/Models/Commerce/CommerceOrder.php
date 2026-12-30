<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommerceOrder extends Model
{
    use HasUuids;

    protected $table = 'commerce_orders';

    protected $fillable = [
        'store_id',
        'customer_id',
        'order_number',
        'tracking_token',
        'status',
        'payment_method',
        'payment_status',
        'payment_reference',
        'payment_url',
        'shipping_method',
        'shipping_courier',
        'shipping_tracking_number',
        'customer_name',
        'customer_phone',
        'customer_email',
        'shipping_address',
        'notes',
        'coupon_code',
        'subtotal_sen',
        'discount_sen',
        'shipping_sen',
        'total_sen',
        'paid_at',
        'shipped_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'subtotal_sen' => 'integer',
            'discount_sen' => 'integer',
            'shipping_sen' => 'integer',
            'total_sen' => 'integer',
            'paid_at' => 'datetime',
            'shipped_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<CommerceStore, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(CommerceStore::class, 'store_id');
    }

    /**
     * @return BelongsTo<CommerceCustomer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(CommerceCustomer::class, 'customer_id');
    }

    /**
     * @return HasMany<CommerceOrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(CommerceOrderItem::class, 'order_id');
    }
}
