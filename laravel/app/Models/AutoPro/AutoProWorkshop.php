<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProWorkshop extends Model
{
    use HasUuids;

    protected $table = 'autopro_workshops';

    protected $fillable = [
        'tenant_id',
        'project_id',
        'workshop_name',
        'tagline',
        'logo_url',
        'primary_color',
        'hero_title',
        'hero_subtitle',
        'hero_image_url',
        'phone',
        'email',
        'whatsapp_number',
        'whatsapp_enabled',
        'fonnte_token_encrypted',
        'notify_email',
        'wa_templates_json',
        'operating_days',
        'operating_hours',
        'service_areas',
        'address',
        'max_daily_vehicles',
        'currency',
        'template_version',
        'status',
    ];

    protected $hidden = ['fonnte_token_encrypted'];

    protected function casts(): array
    {
        return [
            'whatsapp_enabled' => 'boolean',
            'fonnte_token_encrypted' => 'encrypted',
            'wa_templates_json' => 'array',
            'max_daily_vehicles' => 'integer',
        ];
    }

    public function hasFonnteToken(): bool
    {
        return filled($this->fonnte_token_encrypted);
    }

    public function categories(): HasMany
    {
        return $this->hasMany(AutoProServiceCategory::class, 'workshop_id');
    }

    public function packages(): HasMany
    {
        return $this->hasMany(AutoProServicePackage::class, 'workshop_id');
    }

    public function customers(): HasMany
    {
        return $this->hasMany(AutoProCustomer::class, 'workshop_id');
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(AutoProVehicle::class, 'workshop_id');
    }

    public function mechanics(): HasMany
    {
        return $this->hasMany(AutoProMechanic::class, 'workshop_id');
    }

    public function workBays(): HasMany
    {
        return $this->hasMany(AutoProWorkBay::class, 'workshop_id');
    }

    public function timeSlots(): HasMany
    {
        return $this->hasMany(AutoProTimeSlot::class, 'workshop_id');
    }

    public function blockedDates(): HasMany
    {
        return $this->hasMany(AutoProBlockedDate::class, 'workshop_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'workshop_id');
    }

    public function notificationLogs(): HasMany
    {
        return $this->hasMany(AutoProNotificationLog::class, 'workshop_id');
    }
}
