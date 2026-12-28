<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;

class UserQuotaLedger extends Model
{
    protected $table = 'user_quota_ledgers';

    protected $fillable = [
        'user_id',
        'bucket',
        'period_key',
        'quota_limit',
        'used_count',
        'reserved_count',
        'resets_at',
    ];

    protected function casts(): array
    {
        return [
            'quota_limit' => 'integer',
            'used_count' => 'integer',
            'reserved_count' => 'integer',
            'resets_at' => 'immutable_datetime',
        ];
    }
}
