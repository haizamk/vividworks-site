<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProServiceCategory extends Model
{
    use HasUuids;

    protected $table = 'autopro_service_categories';

    protected $fillable = [
        'workshop_id',
        'name',
        'slug',
        'description',
        'image_url',
        'icon_key',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function packages(): HasMany
    {
        return $this->hasMany(AutoProServicePackage::class, 'category_id');
    }
}
