<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiGenerationAttempt extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'ai_generation_attempts';

    protected $fillable = [
        'job_id',
        'attempt_no',
        'is_fallback',
        'fallback_reason',
        'model_requested',
        'model_served',
        'provider_name',
        'openrouter_gen_id',
        'http_status',
        'tokens_in',
        'tokens_out',
        'cost_usd',
        'latency_ms',
        'error_code',
        'error_detail',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'attempt_no' => 'integer',
            'is_fallback' => 'boolean',
            'http_status' => 'integer',
            'tokens_in' => 'integer',
            'tokens_out' => 'integer',
            'cost_usd' => 'float',
            'latency_ms' => 'integer',
            'created_at' => 'immutable_datetime',
        ];
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(AiJob::class, 'job_id');
    }
}
