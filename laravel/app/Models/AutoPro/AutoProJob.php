<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProJob extends Model
{
    use HasUuids;

    protected $table = 'autopro_jobs';

    protected $fillable = [
        'workshop_id',
        'customer_id',
        'vehicle_id',
        'package_id',
        'time_slot_id',
        'mechanic_id',
        'bay_id',
        'job_number',
        'tracking_token',
        'preferred_date',
        'slot_label',
        'confirmation_mode',
        'slot_locked',
        'status',
        'mileage_at_service',
        'problem_description',
        'diagnosis_notes',
        'damage_photo_urls',
        'estimated_total_sen',
        'approved_total_sen',
        'payment_status',
        'paid_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'date:Y-m-d',
            'slot_locked' => 'boolean',
            'mileage_at_service' => 'integer',
            'damage_photo_urls' => 'array',
            'estimated_total_sen' => 'integer',
            'approved_total_sen' => 'integer',
            'paid_at' => 'datetime',
            'completed_at' => 'datetime',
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

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(AutoProVehicle::class, 'vehicle_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(AutoProServicePackage::class, 'package_id');
    }

    public function timeSlot(): BelongsTo
    {
        return $this->belongsTo(AutoProTimeSlot::class, 'time_slot_id');
    }

    public function mechanic(): BelongsTo
    {
        return $this->belongsTo(AutoProMechanic::class, 'mechanic_id');
    }

    public function bay(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkBay::class, 'bay_id');
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(AutoProQuotation::class, 'job_id')->orderByDesc('version_no');
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(AutoProJobStatusLog::class, 'job_id')->orderBy('created_at');
    }

    public function notificationLogs(): HasMany
    {
        return $this->hasMany(AutoProNotificationLog::class, 'job_id')->orderByDesc('created_at');
    }
}
