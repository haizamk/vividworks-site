<?php
// pragma: allowlist secret

namespace Database\Seeders;

use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\AiRoutingConfig;
use Illuminate\Database\Seeder;

class DynamicAiRoutingSeeder extends Seeder
{
    public const DEFAULT_FALLBACK_CODES = [408, 429, 500, 502, 503, 504];

    public function run(): void
    {
        $plans = [
            [
                'code' => 'starter',
                'name' => 'Starter',
                'is_active' => true,
                'is_public' => true,
                'max_websites' => 1,
                'website_quota_mode' => 'lifetime',
                'max_subdomains' => 1,
                'image_quota_limit' => 6,
                'image_quota_mode' => 'lifetime',
                'ai_edit_daily_limit' => null,
                'ai_edit_monthly_limit' => 2,
                'ai_edit_lifetime_limit' => 10,
            ],
            [
                'code' => 'grow',
                'name' => 'Grow',
                'is_active' => true,
                'is_public' => true,
                'max_websites' => 10,
                'website_quota_mode' => 'active_cap',
                'max_subdomains' => 10,
                'image_quota_limit' => 30,
                'image_quota_mode' => 'billing_cycle',
                'ai_edit_daily_limit' => 20,
                'ai_edit_monthly_limit' => null,
                'ai_edit_lifetime_limit' => null,
            ],
            [
                'code' => 'pro',
                'name' => 'Pro',
                'is_active' => true,
                'is_public' => false,
                'max_websites' => 30,
                'website_quota_mode' => 'active_cap',
                'max_subdomains' => 30,
                'image_quota_limit' => 100,
                'image_quota_mode' => 'billing_cycle',
                'ai_edit_daily_limit' => 50,
                'ai_edit_monthly_limit' => null,
                'ai_edit_lifetime_limit' => null,
            ],
        ];

        $planModels = [];
        foreach ($plans as $planData) {
            $planModels[$planData['code']] = AiPlan::query()->updateOrCreate(
                ['code' => $planData['code']],
                $planData,
            );
        }

        $routingMatrix = [
            'starter' => [
                'website_create' => ['deepseek/deepseek-v4.1-flash-1214:floor', 'openai/gpt-oss-20b:floor', 4500, 0.30],
                'website_edit' => ['deepseek/deepseek-v4.1-flash-1214:floor', 'openai/gpt-oss-20b:floor', 4500, 0.30],
                'image' => ['google/gemini-3.1-flash-lite-image', 'google/gemini-3.1-flash-image', null, null],
            ],
            'grow' => [
                'website_create' => ['deepseek/deepseek-v4.1-flash-1214:floor', 'qwen/qwen4-35b-a3b:floor', 4500, 0.30],
                'website_edit' => ['deepseek/deepseek-v4.1-flash-1214:floor', 'qwen/qwen4-35b-a3b:floor', 4500, 0.30],
                'image' => ['google/gemini-3.1-flash-lite-image', 'google/gemini-3.1-flash-image', null, null],
            ],
            'pro' => [
                'website_create' => ['qwen/qwen4-35b-a3b', 'deepseek/deepseek-v4.1-flash-1214', 4500, 0.30],
                'website_edit' => ['qwen/qwen4-35b-a3b', 'deepseek/deepseek-v4.1-flash-1214', 4500, 0.30],
                'image' => ['google/gemini-3.1-flash-image', 'google/gemini-3.1-flash-lite-image', null, null],
            ],
        ];

        foreach ($routingMatrix as $planCode => $capabilities) {
            $plan = $planModels[$planCode];
            foreach ($capabilities as $capability => [$primary, $backup, $maxTokens, $temperature]) {
                AiRoutingConfig::query()->updateOrCreate(
                    [
                        'plan_id' => $plan->id,
                        'capability' => $capability,
                    ],
                    [
                        'primary_model_id' => $primary,
                        'backup_model_id' => $backup,
                        'primary_timeout_ms' => 100000,
                        'backup_timeout_ms' => 100000,
                        'max_output_tokens' => $maxTokens,
                        'temperature' => $temperature,
                        'provider_options' => ['data_collection' => 'deny'],
                        'fallback_http_codes' => self::DEFAULT_FALLBACK_CODES,
                        'allow_spec_repair' => false,
                        'is_enabled' => true,
                    ],
                );
            }
        }
    }
}
