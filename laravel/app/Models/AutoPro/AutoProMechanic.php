<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProMechanic extends Model
{
    use HasUuids;

    protected $table = 'autopro_mechanics';

    protected $fillable = [
        'workshop_id',
        'name',
        'specialty',
        'phone',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'mechanic_id');
    }
}
