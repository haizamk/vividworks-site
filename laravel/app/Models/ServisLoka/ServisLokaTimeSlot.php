<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServisLokaTimeSlot extends Model
{
    use HasUuids;

    protected $table = 'servisloka_time_slots';

    protected $fillable = [
        'business_id',
        'label',
        'start_time',
        'end_time',
        'capacity',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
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
        return $this->hasMany(ServisLokaBooking::class, 'time_slot_id');
    }
}
