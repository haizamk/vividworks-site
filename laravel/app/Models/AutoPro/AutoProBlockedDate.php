<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutoProBlockedDate extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'autopro_blocked_dates';

    protected $fillable = [
        'workshop_id',
        'blocked_date',
        'reason',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'blocked_date' => 'date:Y-m-d',
            'created_at' => 'datetime',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }
}
