<?php

namespace Tests\Concerns;

use Illuminate\Support\Facades\Http;

trait InteractsWithW1SyncAgent
{
    protected function configureDesignAgentForwarding(?int $timeoutSeconds = 120): void
    {
        config([
            'services.vividai.design_agent_url' => 'https://n8n.test/webhook/vividai/design-agent',
            'services.vividai.design_agent_header' => 'X-VividAI-Key',
            'services.vividai.design_agent_token' => 'test-forwarding-token',
            'services.vividai.design_agent_timeout' => $timeoutSeconds,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    protected function w1SuccessBody(string $projectId, string $requestId, array $overrides = []): array
    {
        return array_merge([
            'schema_version' => '1.1',
            'status' => 'ok',
            'project_id' => $projectId,
            'request_id' => $requestId,
            'package' => 'free',
            'sitespec' => $this->syntheticSiteSpec(),
            'media_allowlist' => [],
            'revision_metadata' => [
                'prompt_version' => 'v1.1.0',
                'usage' => ['tokens' => 12],
            ],
        ], $overrides);
    }

    /**
     * @return array<string, mixed>
     */
    protected function syntheticSiteSpec(): array
    {
        return [
            'schema_version' => '1.1',
            'site' => [
                'name' => 'Kedai Contoh',
                'language' => 'ms',
                'category' => 'retail',
            ],
            'design' => [
                'recommended_template_id' => 'minimal-clean',
                'selected_template_id' => 'minimal-clean',
                'selection_source' => 'ai',
                'theme_source' => 'ai',
                'theme' => [
                    'primary_color' => '#112233',
                    'font_token' => 'sans-modern',
                ],
            ],
            'pages' => [
                [
                    'title' => 'Utama',
                    'slug' => 'home',
                    'sections' => [
                        [
                            'id' => 'hero-1',
                            'type' => 'hero',
                            'heading' => 'Selamat datang',
                        ],
                    ],
                ],
            ],
        ];
    }

    /**
     * @param  array<int, mixed>  $responses
     */
    protected function fakeDesignAgent(array $responses): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::sequence($responses),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function generationRequest(string $projectId, string $requestId, array $overrides = []): array
    {
        return array_merge([
            'project_id' => $projectId,
            'request_id' => $requestId,
            'page_count' => 1,
            'package' => 'free',
            'design_mode' => 'from_scratch',
            'language' => 'ms',
            'business' => [
                'name' => 'Kedai Contoh',
                'category' => 'retail',
                'description' => 'Kedai contoh untuk ujian generation.',
            ],
        ], $overrides);
    }
}