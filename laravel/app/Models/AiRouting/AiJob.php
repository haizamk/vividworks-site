<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiJob extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'ai_jobs';

    protected $fillable = [
        'id',
        'user_id',
        'website_id',
        'plan_code',
        'capability',
        'idempotency_key',
        'status',
        'quota_state',
        'reserved_ledgers',
        'routing_snapshot',
        'final_model_used',
        'used_fallback',
        'total_cost_usd',
        'error_code',
        'error_message',
        'expires_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'reserved_ledgers' => 'array',
            'routing_snapshot' => 'array',
            'used_fallback' => 'boolean',
            'total_cost_usd' => 'float',
            'expires_at' => 'immutable_datetime',
            'completed_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return HasMany<AiGenerationAttempt, $this>
     */
    public function attempts(): HasMany
    {
        return $this->hasMany(AiGenerationAttempt::class, 'job_id');
    }

    /**
     * @return HasMany<GeneratedImage, $this>
     */
    public function generatedImages(): HasMany
    {
        return $this->hasMany(GeneratedImage::class, 'job_id');
    }
}
