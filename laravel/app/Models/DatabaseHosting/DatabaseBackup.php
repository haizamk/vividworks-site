<?php

namespace App\Models\DatabaseHosting;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DatabaseBackup extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'database_backups';

    /** @var list<string> */
    protected $fillable = [
        'server_id',
        'database_instance_id',
        'backup_type',
        'storage_ref',
        'size_bytes',
        'status',
        'verified_at',
        'expires_at',
        'error_summary',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'verified_at' => 'immutable_datetime',
            'expires_at' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<DatabaseServer, $this> */
    public function server(): BelongsTo
    {
        return $this->belongsTo(DatabaseServer::class, 'server_id');
    }

    /** @return BelongsTo<DatabaseInstance, $this> */
    public function instance(): BelongsTo
    {
        return $this->belongsTo(DatabaseInstance::class, 'database_instance_id');
    }
}
