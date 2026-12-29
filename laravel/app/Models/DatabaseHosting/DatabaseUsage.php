<?php

namespace App\Models\DatabaseHosting;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DatabaseUsage extends Model
{
    public $timestamps = false;

    protected $table = 'database_usage';

    /** @var list<string> */
    protected $fillable = [
        'tenant_id',
        'database_instance_id',
        'size_bytes',
        'active_connections',
        'measured_at',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'active_connections' => 'integer',
            'measured_at' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /** @return BelongsTo<DatabaseInstance, $this> */
    public function instance(): BelongsTo
    {
        return $this->belongsTo(DatabaseInstance::class, 'database_instance_id');
    }
}
