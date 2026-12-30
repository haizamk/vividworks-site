<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProServicePackage extends Model
{
    use HasUuids;

    protected $table = 'autopro_service_packages';

    protected $fillable = [
        'workshop_id',
        'category_id',
        'name',
        'slug',
        'description',
        'image_url',
        'price_type',
        'base_price_sen',
        'estimated_minutes',
        'confirmation_mode',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'base_price_sen' => 'integer',
            'estimated_minutes' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(AutoProServiceCategory::class, 'category_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'package_id');
    }
}
