<?php

namespace App\Models\DatabaseHosting;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DatabaseQuota extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'database_quotas';

    /** @var list<string> */
    protected $fillable = [
        'tenant_id',
        'plan_code',
        'max_databases',
        'max_storage_bytes',
        'max_connections_per_db',
        'allow_external_access',
        'grace_until',
        'override_notes',
        'updated_by_user_id',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'max_databases' => 'integer',
            'max_storage_bytes' => 'integer',
            'max_connections_per_db' => 'integer',
            'allow_external_access' => 'boolean',
            'grace_until' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
