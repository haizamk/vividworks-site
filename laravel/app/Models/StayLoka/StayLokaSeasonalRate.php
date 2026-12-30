<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StayLokaSeasonalRate extends Model
{
    use HasUuids;

    protected $table = 'stayloka_seasonal_rates';

    protected $fillable = [
        'unit_id',
        'label',
        'start_date',
        'end_date',
        'nightly_rate_sen',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'nightly_rate_sen' => 'integer',
        ];
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(StayLokaUnit::class, 'unit_id');
    }
}
