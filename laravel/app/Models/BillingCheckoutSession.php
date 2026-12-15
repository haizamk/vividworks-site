<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BillingCheckoutSession extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'tenant_id',
        'user_id',
        'billing_price_snapshot_id',
        'billing_recurring_consent_id',
        'plan_code',
        'payment_provider',
        'status',
        'provider_subscription_id',
        'approve_url',
        'expires_at',
        'completed_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<BillingPriceSnapshot, $this> */
    public function priceSnapshot(): BelongsTo
    {
        return $this->belongsTo(BillingPriceSnapshot::class, 'billing_price_snapshot_id');
    }
}