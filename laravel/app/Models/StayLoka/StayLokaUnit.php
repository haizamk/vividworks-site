<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StayLokaUnit extends Model
{
    use HasUuids;

    protected $table = 'stayloka_units';

    protected $fillable = [
        'property_id',
        'name',
        'slug',
        'unit_type',
        'description',
        'bedrooms',
        'max_guests',
        'amenities_json',
        'address',
        'google_maps_url',
        'image_url',
        'gallery_urls',
        'weekday_rate_sen',
        'weekend_rate_sen',
        'cleaning_fee_sen',
        'min_nights',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'bedrooms' => 'integer',
            'max_guests' => 'integer',
            'amenities_json' => 'array',
            'gallery_urls' => 'array',
            'weekday_rate_sen' => 'integer',
            'weekend_rate_sen' => 'integer',
            'cleaning_fee_sen' => 'integer',
            'min_nights' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(StayLokaProperty::class, 'property_id');
    }

    public function seasonalRates(): HasMany
    {
        return $this->hasMany(StayLokaSeasonalRate::class, 'unit_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(StayLokaBooking::class, 'unit_id');
    }

    public function unitNights(): HasMany
    {
        return $this->hasMany(StayLokaUnitNight::class, 'unit_id');
    }
}
