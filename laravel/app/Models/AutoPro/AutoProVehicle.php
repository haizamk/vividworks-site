<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProVehicle extends Model
{
    use HasUuids;

    protected $table = 'autopro_vehicles';

    protected $fillable = [
        'workshop_id',
        'customer_id',
        'plate_number',
        'plate_normalized',
        'vehicle_type',
        'brand',
        'model',
        'year',
        'engine_variant',
        'latest_mileage',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'latest_mileage' => 'integer',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(AutoProCustomer::class, 'customer_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'vehicle_id')->orderByDesc('created_at');
    }
}
