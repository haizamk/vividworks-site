<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiRoutingConfig extends Model
{
    protected $table = 'ai_routing_configs';

    protected $fillable = [
        'plan_id',
        'capability',
        'primary_model_id',
        'backup_model_id',
        'primary_timeout_ms',
        'backup_timeout_ms',
        'max_output_tokens',
        'temperature',
        'provider_options',
        'fallback_http_codes',
        'allow_spec_repair',
        'is_enabled',
        'config_version',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'primary_timeout_ms' => 'integer',
            'backup_timeout_ms' => 'integer',
            'max_output_tokens' => 'integer',
            'temperature' => 'float',
            'provider_options' => 'array',
            'fallback_http_codes' => 'array',
            'allow_spec_repair' => 'boolean',
            'is_enabled' => 'boolean',
            'config_version' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<AiPlan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(AiPlan::class, 'plan_id');
    }

    /**
     * @return array<string, mixed>
     */
    public function toSnapshot(): array
    {
        return [
            'primary_model_id' => $this->primary_model_id,
            'backup_model_id' => $this->backup_model_id,
            'primary_timeout_ms' => $this->primary_timeout_ms,
            'backup_timeout_ms' => $this->backup_timeout_ms,
            'max_output_tokens' => $this->max_output_tokens,
            'temperature' => $this->temperature,
            'provider_options' => $this->provider_options ?? [],
            'fallback_http_codes' => $this->fallback_http_codes ?? [408, 429, 500, 502, 503, 504],
            'allow_spec_repair' => (bool) $this->allow_spec_repair,
            'config_version' => $this->config_version,
        ];
    }
}
