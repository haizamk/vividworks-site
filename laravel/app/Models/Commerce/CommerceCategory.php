<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommerceCategory extends Model
{
    use HasUuids;

    protected $table = 'commerce_categories';

    protected $fillable = [
        'store_id',
        'name',
        'slug',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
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

    /**
     * @return HasMany<CommerceProduct, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(CommerceProduct::class, 'category_id');
    }
}
