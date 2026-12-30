<?php

namespace App\Models\Commerce;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantSuiteSlotAddon extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'tenant_suite_slot_addons';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'tenant_id',
        'quantity',
        'billing_cycle',
        'amount_myr',
        'currency',
        'status',
        'payment_provider',
        'provider_ref',
        'starts_at',
        'expires_at',
        'notes',
        'created_by_user_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'amount_myr' => 'float',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
