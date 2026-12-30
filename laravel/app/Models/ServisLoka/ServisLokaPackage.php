<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServisLokaPackage extends Model
{
    use HasUuids;

    protected $table = 'servisloka_packages';

    protected $fillable = [
        'business_id',
        'category',
        'name',
        'slug',
        'description',
        'image_url',
        'price_type',
        'base_price_sen',
        'price_unit_label',
        'duration_minutes',
        'supported_ac_types_json',
        'included_items_json',
        'confirmation_mode',
        'payment_mode',
        'is_popular',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'base_price_sen' => 'integer',
            'duration_minutes' => 'integer',
            'supported_ac_types_json' => 'array',
            'included_items_json' => 'array',
            'is_popular' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBusiness::class, 'business_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(ServisLokaBooking::class, 'package_id');
    }
}
