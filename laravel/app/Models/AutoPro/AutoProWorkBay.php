<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProWorkBay extends Model
{
    use HasUuids;

    protected $table = 'autopro_work_bays';

    protected $fillable = [
        'workshop_id',
        'name',
        'bay_type',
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

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'bay_id');
    }
}
