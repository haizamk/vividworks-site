<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommerceProduct extends Model
{
    use HasUuids;

    protected $table = 'commerce_products';

    protected $fillable = [
        'store_id',
        'category_id',
        'name',
        'slug',
        'sku',
        'description',
        'price_sen',
        'compare_at_price_sen',
        'stock_qty',
        'track_stock',
        'image_url',
        'gallery_urls',
        'variants',
        'is_featured',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price_sen' => 'integer',
            'compare_at_price_sen' => 'integer',
            'stock_qty' => 'integer',
            'track_stock' => 'boolean',
            'gallery_urls' => 'array',
            'variants' => 'array',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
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
     * @return BelongsTo<CommerceCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(CommerceCategory::class, 'category_id');
    }
}
