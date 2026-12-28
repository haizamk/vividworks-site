<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiPlan extends Model
{
    protected $table = 'plans';

    protected $fillable = [
        'code',
        'name',
        'is_active',
        'is_public',
        'max_websites',
        'website_quota_mode',
        'max_subdomains',
        'image_quota_limit',
        'image_quota_mode',
        'ai_edit_daily_limit',
        'ai_edit_monthly_limit',
        'ai_edit_lifetime_limit',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_public' => 'boolean',
            'max_websites' => 'integer',
            'max_subdomains' => 'integer',
            'image_quota_limit' => 'integer',
            'ai_edit_daily_limit' => 'integer',
            'ai_edit_monthly_limit' => 'integer',
            'ai_edit_lifetime_limit' => 'integer',
        ];
    }

    /**
     * @return HasMany<AiRoutingConfig, $this>
     */
    public function routingConfigs(): HasMany
    {
        return $this->hasMany(AiRoutingConfig::class, 'plan_id');
    }
}
