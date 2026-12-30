<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommerceCustomer extends Model
{
    use HasUuids;

    protected $table = 'commerce_customers';

    protected $fillable = [
        'store_id',
        'name',
        'phone',
        'email',
        'default_address',
        'region',
        'orders_count',
        'total_spent_sen',
        'tags',
        'notes',
        'last_order_at',
    ];

    protected function casts(): array
    {
        return [
            'orders_count' => 'integer',
            'total_spent_sen' => 'integer',
            'tags' => 'array',
            'last_order_at' => 'datetime',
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
     * @return HasMany<CommerceOrder, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(CommerceOrder::class, 'customer_id');
    }
}
