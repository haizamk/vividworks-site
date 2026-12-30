<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServisLokaBusiness extends Model
{
    use HasUuids;

    protected $table = 'servisloka_businesses';

    protected $fillable = [
        'tenant_id',
        'project_id',
        'business_name',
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
        'fonnte_device_label',
        'notify_email',
        'operating_days',
        'operating_hours',
        'service_areas',
        'address',
        'online_payment_enabled',
        'payment_provider',
        'payment_sandbox',
        'payment_credentials_encrypted',
        'currency',
        'default_travel_fee_sen',
        'template_version',
        'status',
    ];

    protected $hidden = [
        'fonnte_token_encrypted',
        'payment_credentials_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'whatsapp_enabled' => 'boolean',
            'fonnte_token_encrypted' => 'encrypted',
            'online_payment_enabled' => 'boolean',
            'payment_sandbox' => 'boolean',
            'payment_credentials_encrypted' => 'encrypted:array',
            'default_travel_fee_sen' => 'integer',
        ];
    }

    public function packages(): HasMany
    {
        return $this->hasMany(ServisLokaPackage::class, 'business_id');
    }

    public function timeSlots(): HasMany
    {
        return $this->hasMany(ServisLokaTimeSlot::class, 'business_id');
    }

    public function blockedDates(): HasMany
    {
        return $this->hasMany(ServisLokaBlockedDate::class, 'business_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(ServisLokaBooking::class, 'business_id');
    }

    public function whatsappLogs(): HasMany
    {
        return $this->hasMany(ServisLokaWhatsAppLog::class, 'business_id');
    }

    public function hasFonnteToken(): bool
    {
        return filled($this->fonnte_token_encrypted);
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
            'has_fonnte_token' => $this->hasFonnteToken(),
            'has_user_secret_key' => filled($creds['user_secret_key'] ?? null),
            'has_category_code' => filled($creds['category_code'] ?? null),
            'has_api_key' => filled($creds['api_key'] ?? null),
            'has_collection_id' => filled($creds['collection_id'] ?? null),
            'has_x_signature_key' => filled($creds['x_signature_key'] ?? null),
        ];
    }
}
