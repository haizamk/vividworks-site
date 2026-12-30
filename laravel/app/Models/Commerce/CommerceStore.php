<?php

namespace App\Models\Commerce;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommerceStore extends Model
{
    use HasUuids;

    protected $table = 'commerce_stores';

    protected $fillable = [
        'tenant_id',
        'project_id',
        'store_name',
        'store_logo_url',
        'primary_color',
        'hero_title',
        'hero_subtitle',
        'hero_image_url',
        'operating_hours',
        'currency',
        'whatsapp_number',
        'whatsapp_order_enabled',
        'online_payment_enabled',
        'payment_provider',
        'payment_sandbox',
        'payment_credentials_encrypted',
        'shipping_west_my_sen',
        'shipping_east_my_sen',
        'free_shipping_min_sen',
        'cod_enabled',
        'cod_fee_sen',
        'pickup_enabled',
        'pickup_address',
        'meta_pixel_id',
        'tiktok_pixel_id',
        'ga4_measurement_id',
        'status',
    ];

    protected $hidden = [
        'payment_credentials_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'whatsapp_order_enabled' => 'boolean',
            'online_payment_enabled' => 'boolean',
            'payment_sandbox' => 'boolean',
            'payment_credentials_encrypted' => 'encrypted:array',
            'shipping_west_my_sen' => 'integer',
            'shipping_east_my_sen' => 'integer',
            'free_shipping_min_sen' => 'integer',
            'cod_enabled' => 'boolean',
            'cod_fee_sen' => 'integer',
            'pickup_enabled' => 'boolean',
        ];
    }

    public function hasPaymentCredentials(): bool
    {
        $creds = $this->payment_credentials_encrypted;
        if (! is_array($creds) || $creds === []) {
            return false;
        }

        if ($this->payment_provider === 'toyyibpay') {
            return filled($creds['user_secret_key'] ?? null) && filled($creds['category_code'] ?? null);
        }

        if ($this->payment_provider === 'billplz') {
            return filled($creds['api_key'] ?? null) && filled($creds['collection_id'] ?? null);
        }

        return false;
    }

    /**
     * @return HasMany<CommerceCategory, $this>
     */
    public function categories(): HasMany
    {
        return $this->hasMany(CommerceCategory::class, 'store_id');
    }

    /**
     * @return HasMany<CommerceProduct, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(CommerceProduct::class, 'store_id');
    }

    /**
     * @return HasMany<CommerceCoupon, $this>
     */
    public function coupons(): HasMany
    {
        return $this->hasMany(CommerceCoupon::class, 'store_id');
    }

    /**
     * @return HasMany<CommerceCustomer, $this>
     */
    public function customers(): HasMany
    {
        return $this->hasMany(CommerceCustomer::class, 'store_id');
    }

    /**
     * @return HasMany<CommerceOrder, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(CommerceOrder::class, 'store_id');
    }
}
