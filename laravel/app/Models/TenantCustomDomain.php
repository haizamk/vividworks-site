<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantCustomDomain extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'tenant_custom_domains';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'tenant_id',
        'project_id',
        'domain',
        'dns_provider',
        'verification_token',
        'status',
        'ssl_status',
        'last_dns_check_json',
        'last_checked_at',
        'verified_at',
        'created_by_user_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'last_dns_check_json' => 'array',
            'last_checked_at' => 'datetime',
            'verified_at' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
