<?php

namespace App\Models\DatabaseHosting;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DatabaseServer extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'database_servers';

    /** @var list<string> */
    protected $hidden = [
        'provisioner_password_encrypted',
    ];

    /** @var list<string> */
    protected $fillable = [
        'code',
        'name',
        'region',
        'engine',
        'engine_version',
        'private_host',
        'public_host',
        'pg_port',
        'pgbouncer_tx_port',
        'pgbouncer_session_port',
        'provisioner_user',
        'provisioner_password_encrypted',
        'max_databases',
        'max_storage_bytes',
        'status',
        'health_checked_at',
        'last_health_error',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'pg_port' => 'integer',
            'pgbouncer_tx_port' => 'integer',
            'pgbouncer_session_port' => 'integer',
            'max_databases' => 'integer',
            'max_storage_bytes' => 'integer',
            'provisioner_password_encrypted' => 'encrypted',
            'health_checked_at' => 'immutable_datetime',
        ];
    }

    /** @return HasMany<DatabaseInstance, $this> */
    public function instances(): HasMany
    {
        return $this->hasMany(DatabaseInstance::class, 'server_id');
    }

    /** @return HasMany<DatabaseBackup, $this> */
    public function backups(): HasMany
    {
        return $this->hasMany(DatabaseBackup::class, 'server_id');
    }
}
