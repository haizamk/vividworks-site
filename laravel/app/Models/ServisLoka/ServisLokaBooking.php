<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ServisLokaBooking extends Model
{
    use HasUuids;

    protected $table = 'servisloka_bookings';

    protected $fillable = [
        'business_id',
        'package_id',
        'time_slot_id',
        'booking_number',
        'tracking_token',
        'customer_name',
        'customer_phone',
        'customer_email',
        'service_address',
        'postcode',
        'area',
        'preferred_date',
        'slot_label',
        'confirmation_mode',
        'slot_locked',
        'status',
        'payment_mode',
        'payment_status',
        'payment_provider',
        'payment_reference',
        'paid_at',
        'unit_count',
        'ac_type',
        'ac_brand_model',
        'problem_description',
        'damage_photo_urls',
        'customer_notes',
        'assigned_technician',
        'estimated_total_sen',
        'travel_fee_sen',
        'final_total_sen',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'date:Y-m-d',
            'slot_locked' => 'boolean',
            'paid_at' => 'datetime',
            'unit_count' => 'integer',
            'damage_photo_urls' => 'array',
            'estimated_total_sen' => 'integer',
            'travel_fee_sen' => 'integer',
            'final_total_sen' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBusiness::class, 'business_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ServisLokaPackage::class, 'package_id');
    }

    public function timeSlot(): BelongsTo
    {
        return $this->belongsTo(ServisLokaTimeSlot::class, 'time_slot_id');
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(ServisLokaStatusLog::class, 'booking_id')->orderBy('created_at');
    }

    public function quote(): HasOne
    {
        return $this->hasOne(ServisLokaQuote::class, 'booking_id');
    }

    public function whatsappLogs(): HasMany
    {
        return $this->hasMany(ServisLokaWhatsAppLog::class, 'booking_id')->orderByDesc('created_at');
    }
}
