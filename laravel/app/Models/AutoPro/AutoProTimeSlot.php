<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProTimeSlot extends Model
{
    use HasUuids;

    protected $table = 'autopro_time_slots';

    protected $fillable = [
        'workshop_id',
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

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'time_slot_id');
    }
}
