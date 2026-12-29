<?php

namespace App\Models\DatabaseHosting;

use App\Models\Project;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DatabaseInstance extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'database_instances';

    /** @var list<string> */
    protected $fillable = [
        'tenant_id',
        'project_id',
        'server_id',
        'display_name',
        'db_name',
        'owner_role',
        'idempotency_key',
        'engine_version',
        'status',
        'enforcement_state',
        'last_size_bytes',
        'active_connections',
        'usage_measured_at',
        'grace_until',
        'suspended_at',
        'deleted_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'last_size_bytes' => 'integer',
            'active_connections' => 'integer',
            'usage_measured_at' => 'immutable_datetime',
            'grace_until' => 'immutable_datetime',
            'suspended_at' => 'immutable_datetime',
            'deleted_at' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /** @return BelongsTo<DatabaseServer, $this> */
    public function server(): BelongsTo
    {
        return $this->belongsTo(DatabaseServer::class, 'server_id');
    }

    /** @return HasMany<DatabaseCredential, $this> */
    public function credentials(): HasMany
    {
        return $this->hasMany(DatabaseCredential::class, 'database_instance_id');
    }

    /** @return HasOne<DatabaseCredential, $this> */
    public function activeOwnerCredential(): HasOne
    {
        return $this->hasOne(DatabaseCredential::class, 'database_instance_id')
            ->where('role_type', 'owner')
            ->whereNull('revoked_at')
            ->latestOfMany('created_at');
    }

    /** @return HasMany<DatabaseUsage, $this> */
    public function usageSnapshots(): HasMany
    {
        return $this->hasMany(DatabaseUsage::class, 'database_instance_id');
    }

    /** @return HasMany<DatabaseBackup, $this> */
    public function backups(): HasMany
    {
        return $this->hasMany(DatabaseBackup::class, 'database_instance_id');
    }

    /** @return HasMany<DatabaseOperation, $this> */
    public function operations(): HasMany
    {
        return $this->hasMany(DatabaseOperation::class, 'database_instance_id');
    }
}
