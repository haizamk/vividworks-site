<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StayLokaPaymentLog extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'stayloka_payment_logs';

    protected $fillable = [
        'booking_id',
        'provider',
        'event_type',
        'reference',
        'amount_sen',
        'payload_json',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_sen' => 'integer',
            'payload_json' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(StayLokaBooking::class, 'booking_id');
    }
}
