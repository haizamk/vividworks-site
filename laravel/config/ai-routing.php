<?php
// pragma: allowlist secret

return [
    /*
    |--------------------------------------------------------------------------
    | Dynamic AI Routing Feature Flags
    |--------------------------------------------------------------------------
    | Keep disabled by default until staging verification and cutover approval.
    */
    'enabled' => (bool) env('N8N_DYNAMIC_ROUTING_ENABLED', false),
    'sweeper_enabled' => (bool) env('AI_ROUTING_SWEEPER_ENABLED', false),

    /*
    |--------------------------------------------------------------------------
    | Shared HMAC-SHA256 Contract (Laravel <-> n8n)
    |--------------------------------------------------------------------------
    */
    'hmac_secret' => (string) env('VIVIDAI_HMAC_SECRET', ''),
    'hmac_max_skew_seconds' => (int) env('VIVIDAI_HMAC_MAX_SKEW_SECONDS', 300),

    /*
    |--------------------------------------------------------------------------
    | n8n Dynamic Routing Webhooks (Staging / Future Production)
    |--------------------------------------------------------------------------
    */
    'website_webhook_url' => (string) env('N8N_DYNAMIC_WEBSITE_WEBHOOK_URL', ''),
    'image_webhook_url' => (string) env('N8N_DYNAMIC_IMAGE_WEBHOOK_URL', ''),
    'webhook_timeout_seconds' => (int) env('N8N_DYNAMIC_WEBHOOK_TIMEOUT_SECONDS', 30),

    /*
    |--------------------------------------------------------------------------
    | OpenRouter Catalogue Validation
    |--------------------------------------------------------------------------
    */
    'openrouter_models_url' => (string) env('OPENROUTER_MODELS_URL', 'https://openrouter.ai/api/v1/models'),
    'openrouter_api_key' => (string) env('OPENROUTER_API_KEY', ''),
    'openrouter_cache_ttl_seconds' => (int) env('OPENROUTER_MODELS_CACHE_TTL', 300),

    /*
    |--------------------------------------------------------------------------
    | Cloudflare R2 Public Media Base URL
    |--------------------------------------------------------------------------
    */
    'r2_public_base_url' => (string) env('R2_PUBLIC_BASE_URL', 'https://assets.gosme.my'),

    /*
    |--------------------------------------------------------------------------
    | Job Expiration & Quota Timezone
    |--------------------------------------------------------------------------
    */
    'job_ttl_seconds' => (int) env('AI_ROUTING_JOB_TTL_SECONDS', 240),
    'timezone' => 'Asia/Kuala_Lumpur',
];
