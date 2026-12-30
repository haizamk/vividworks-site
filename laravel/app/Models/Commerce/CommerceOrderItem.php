<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommerceOrderItem extends Model
{
    use HasUuids;

    protected $table = 'commerce_order_items';

    protected $fillable = [
        'order_id',
        'product_id',
        'product_name',
        'variant_label',
        'sku',
        'image_url',
        'unit_price_sen',
        'quantity',
        'line_total_sen',
    ];

    protected function casts(): array
    {
        return [
            'unit_price_sen' => 'integer',
            'quantity' => 'integer',
            'line_total_sen' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<CommerceOrder, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(CommerceOrder::class, 'order_id');
    }
}
