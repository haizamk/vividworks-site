<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServisLokaWhatsAppLog extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'servisloka_whatsapp_logs';

    protected $fillable = [
        'business_id',
        'booking_id',
        'channel',
        'event_type',
        'recipient_phone',
        'status',
        'message_preview',
        'provider_message_id',
        'error_message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBusiness::class, 'business_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBooking::class, 'booking_id');
    }
}
