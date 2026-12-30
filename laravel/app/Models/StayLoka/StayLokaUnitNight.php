<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StayLokaUnitNight extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'stayloka_unit_nights';

    protected $fillable = [
        'property_id',
        'unit_id',
        'night_date',
        'booking_id',
        'night_type',
        'rate_sen',
        'block_reason',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'night_date' => 'date:Y-m-d',
            'rate_sen' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(StayLokaProperty::class, 'property_id');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(StayLokaUnit::class, 'unit_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(StayLokaBooking::class, 'booking_id');
    }
}
