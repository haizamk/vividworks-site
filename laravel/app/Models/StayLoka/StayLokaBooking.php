<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StayLokaBooking extends Model
{
    use HasUuids;

    protected $table = 'stayloka_bookings';

    protected $fillable = [
        'property_id',
        'unit_id',
        'booking_number',
        'tracking_token',
        'guest_name',
        'guest_phone',
        'guest_email',
        'adults_count',
        'children_count',
        'guests_count',
        'check_in_date',
        'check_out_date',
        'nights_count',
        'accommodation_sen',
        'cleaning_fee_sen',
        'total_sen',
        'deposit_percent',
        'deposit_sen',
        'balance_sen',
        'balance_paid_at',
        'price_breakdown_json',
        'policy_accepted_at',
        'status',
        'payment_method',
        'payment_status',
        'payment_reference',
        'paid_at',
        'hold_expires_at',
        'whatsapp_sent_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'adults_count' => 'integer',
            'children_count' => 'integer',
            'guests_count' => 'integer',
            'check_in_date' => 'date:Y-m-d',
            'check_out_date' => 'date:Y-m-d',
            'nights_count' => 'integer',
            'accommodation_sen' => 'integer',
            'cleaning_fee_sen' => 'integer',
            'total_sen' => 'integer',
            'deposit_percent' => 'integer',
            'deposit_sen' => 'integer',
            'balance_sen' => 'integer',
            'balance_paid_at' => 'datetime',
            'price_breakdown_json' => 'array',
            'policy_accepted_at' => 'datetime',
            'paid_at' => 'datetime',
            'hold_expires_at' => 'datetime',
            'whatsapp_sent_at' => 'datetime',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(StayLokaProperty::class, 'property_id');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(StayLokaUnit::class, 'unit_id');
    }

    public function nights(): HasMany
    {
        return $this->hasMany(StayLokaUnitNight::class, 'booking_id');
    }

    public function paymentLogs(): HasMany
    {
        return $this->hasMany(StayLokaPaymentLog::class, 'booking_id');
    }
}
