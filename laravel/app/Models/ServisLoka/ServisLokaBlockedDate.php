<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServisLokaBlockedDate extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'servisloka_blocked_dates';

    protected $fillable = [
        'business_id',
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

    public function business(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBusiness::class, 'business_id');
    }
}
