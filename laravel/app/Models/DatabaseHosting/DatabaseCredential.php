<?php

namespace App\Models\DatabaseHosting;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DatabaseCredential extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'database_credentials';

    /** @var list<string> */
    protected $hidden = [
        'password_encrypted',
    ];

    /** @var list<string> */
    protected $fillable = [
        'database_instance_id',
        'username',
        'password_encrypted',
        'role_type',
        'connection_limit',
        'rotated_at',
        'revoked_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'password_encrypted' => 'encrypted',
            'connection_limit' => 'integer',
            'rotated_at' => 'immutable_datetime',
            'revoked_at' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<DatabaseInstance, $this> */
    public function instance(): BelongsTo
    {
        return $this->belongsTo(DatabaseInstance::class, 'database_instance_id');
    }
}
