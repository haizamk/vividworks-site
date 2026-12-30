<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServisLokaStatusLog extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'servisloka_status_logs';

    protected $fillable = [
        'booking_id',
        'from_status',
        'to_status',
        'actor_type',
        'actor_name',
        'public_note',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBooking::class, 'booking_id');
    }
}
