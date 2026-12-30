<?php

namespace App\Models\StayLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StayLokaProperty extends Model
{
    use HasUuids;

    protected $table = 'stayloka_properties';

    protected $fillable = [
        'tenant_id',
        'project_id',
        'property_name',
        'logo_url',
        'primary_color',
        'hero_title',
        'hero_subtitle',
        'hero_image_url',
        'address',
        'google_maps_url',
        'operating_hours',
        'currency',
        'whatsapp_number',
        'whatsapp_booking_enabled',
        'whatsapp_webhook_url',
        'whatsapp_webhook_secret_encrypted',
        'online_payment_enabled',
        'payment_provider',
        'payment_sandbox',
        'payment_credentials_encrypted',
        'deposit_percent',
        'weekend_days_json',
        'check_in_time',
        'check_out_time',
        'cancellation_policy',
        'hold_minutes',
        'min_lead_days',
        'max_advance_days',
        'template_version',
        'status',
    ];

    protected $hidden = [
        'payment_credentials_encrypted',
        'whatsapp_webhook_secret_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'whatsapp_booking_enabled' => 'boolean',
            'whatsapp_webhook_secret_encrypted' => 'encrypted',
            'online_payment_enabled' => 'boolean',
            'payment_sandbox' => 'boolean',
            'payment_credentials_encrypted' => 'encrypted:array',
            'deposit_percent' => 'integer',
            'weekend_days_json' => 'array',
            'hold_minutes' => 'integer',
            'min_lead_days' => 'integer',
            'max_advance_days' => 'integer',
        ];
    }

    public function units(): HasMany
    {
        return $this->hasMany(StayLokaUnit::class, 'property_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(StayLokaBooking::class, 'property_id');
    }

    public function unitNights(): HasMany
    {
        return $this->hasMany(StayLokaUnitNight::class, 'property_id');
    }

    /**
     * @return list<int>
     */
    public function weekendDays(): array
    {
        $raw = $this->weekend_days_json;
        if (! is_array($raw) || count($raw) === 0) {
            return [5, 6]; // Malaysian Jumaat & Sabtu default
        }

        return array_values(array_unique(array_filter(
            array_map(static fn ($d): int => (int) $d, $raw),
            static fn (int $d): bool => $d >= 0 && $d <= 6,
        )));
    }

    public function hasPaymentCredentials(): bool
    {
        $creds = is_array($this->payment_credentials_encrypted) ? $this->payment_credentials_encrypted : [];
        if ($this->payment_provider === 'toyyibpay') {
            return filled($creds['user_secret_key'] ?? null) && filled($creds['category_code'] ?? null);
        }
        if ($this->payment_provider === 'billplz') {
            return filled($creds['api_key'] ?? null)
                && filled($creds['collection_id'] ?? null)
                && filled($creds['x_signature_key'] ?? null);
        }

        return false;
    }

    /**
     * @return array<string, bool>
     */
    public function maskedCredentialsStatus(): array
    {
        $creds = is_array($this->payment_credentials_encrypted) ? $this->payment_credentials_encrypted : [];

        return [
            'has_user_secret_key' => filled($creds['user_secret_key'] ?? null),
            'has_category_code' => filled($creds['category_code'] ?? null),
            'has_api_key' => filled($creds['api_key'] ?? null),
            'has_collection_id' => filled($creds['collection_id'] ?? null),
            'has_x_signature_key' => filled($creds['x_signature_key'] ?? null),
            'has_whatsapp_webhook_secret' => filled($this->whatsapp_webhook_secret_encrypted),
        ];
    }
}
