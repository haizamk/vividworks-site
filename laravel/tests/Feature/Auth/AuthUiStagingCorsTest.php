<?php

namespace Tests\Feature\Auth;

use Illuminate\Support\Facades\Config;
use Tests\TestCase;

class AuthUiStagingCorsTest extends TestCase
{
    /**
     * @return array<string, mixed>
     */
    private function corsConfigWithAppEnv(string $appEnv, ?string $frontendUrl = 'https://vividworks.my'): array
    {
        $previousEnv = getenv('APP_ENV') ?: 'testing';
        $previousFrontend = getenv('FRONTEND_URL') ?: '';

        putenv('APP_ENV='.$appEnv);
        $_ENV['APP_ENV'] = $appEnv;
        $_SERVER['APP_ENV'] = $appEnv;

        if ($frontendUrl !== null) {
            putenv('FRONTEND_URL='.$frontendUrl);
            $_ENV['FRONTEND_URL'] = $frontendUrl;
            $_SERVER['FRONTEND_URL'] = $frontendUrl;
        } else {
            putenv('FRONTEND_URL');
            unset($_ENV['FRONTEND_URL'], $_SERVER['FRONTEND_URL']);
        }

        try {
            return require base_path('config/cors.php');
        } finally {
            putenv('APP_ENV='.$previousEnv);
            $_ENV['APP_ENV'] = $previousEnv;
            $_SERVER['APP_ENV'] = $previousEnv;

            if ($previousFrontend !== '') {
                putenv('FRONTEND_URL='.$previousFrontend);
                $_ENV['FRONTEND_URL'] = $previousFrontend;
                $_SERVER['FRONTEND_URL'] = $previousFrontend;
            } else {
                putenv('FRONTEND_URL');
                unset($_ENV['FRONTEND_URL'], $_SERVER['FRONTEND_URL']);
            }
        }
    }

    private function applyCorsConfig(array $cors): void
    {
        Config::set('cors', $cors);
    }

    /**
     * @param list<string> $requestHeaders
     */
    private function preflight(string $path, string $origin, string $method = 'POST', array $requestHeaders = ['content-type', 'accept']): \Illuminate\Testing\TestResponse
    {
        $server = [
            'HTTP_ORIGIN' => $origin,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => $method,
        ];

        if ($requestHeaders !== []) {
            $server['HTTP_ACCESS_CONTROL_REQUEST_HEADERS'] = implode(', ', $requestHeaders);
        }

        return $this->call('OPTIONS', $path, [], [], [], $server);
    }

    public function test_staging_config_includes_app_staging_and_preview_origins(): void
    {
        $cors = $this->corsConfigWithAppEnv('staging', 'https://vividworks.my');

        $this->assertContains('https://app-staging.vividworks.my', $cors['allowed_origins']);
        $this->assertContains('https://preview.vividworks.my', $cors['allowed_origins']);
        $this->assertContains('https://vividworks.my', $cors['allowed_origins']);
    }

    public function test_non_staging_config_does_not_include_fixed_staging_spa_hosts(): void
    {
        $cors = $this->corsConfigWithAppEnv('production', 'https://vividworks.my');

        $this->assertNotContains('https://app-staging.vividworks.my', $cors['allowed_origins']);
        $this->assertNotContains('https://preview.vividworks.my', $cors['allowed_origins']);
    }

    public function test_production_config_includes_gosme_saas_origin(): void
    {
        $cors = $this->corsConfigWithAppEnv('production', 'https://app.gosme.my');

        $this->assertContains('https://app.gosme.my', $cors['allowed_origins']);
        $this->assertContains('https://gosme.my', $cors['allowed_origins']);
        $this->assertContains('https://vividworks.my', $cors['allowed_origins']);
    }

    public function test_production_preflight_from_app_staging_does_not_echo_app_staging_origin(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('production', 'https://vividworks.my'));

        $response = $this->preflight(
            '/api/login',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $this->assertNotSame(
            'https://app-staging.vividworks.my',
            $response->headers->get('Access-Control-Allow-Origin'),
        );
    }

    public function test_cors_config_allows_required_headers_and_disables_credentials(): void
    {
        $cors = $this->corsConfigWithAppEnv('staging');

        $this->assertSame(['Content-Type', 'Accept', 'Authorization'], $cors['allowed_headers']);
        $this->assertFalse($cors['supports_credentials']);
        $this->assertContains('GET', $cors['allowed_methods']);
        $this->assertContains('POST', $cors['allowed_methods']);
        $this->assertContains('PUT', $cors['allowed_methods']);
        $this->assertContains('OPTIONS', $cors['allowed_methods']);
    }

    public function test_cors_config_covers_phase_a_api_paths(): void
    {
        $cors = $this->corsConfigWithAppEnv('staging');

        $paths = $cors['paths'];
        foreach (
            [
                'api/public/marketing-pricing',
                'api/register',
                'api/login',
                'api/logout',
                'api/email/verification-notification',
                'api/onboarding',
                'api/email/verify/*',
                'api/forgot-password',
                'api/reset-password',
                'api/projects',
                'api/projects/*',
                'api/generations/*',
                'api/ai/design-generations',
                'api/tenant',
                'api/billing/grow-monthly/consent',
                'api/billing/grow-monthly/checkout',
            ] as $expected
        ) {
            $this->assertContains($expected, $paths, "Missing CORS path: {$expected}");
        }
    }

    public function test_options_preflight_on_tenant_allows_app_staging_get(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/tenant',
            'https://app-staging.vividworks.my',
            'GET',
            ['authorization', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_production_preflight_on_tenant_does_not_echo_app_staging_origin(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('production', 'https://vividworks.my'));

        $response = $this->preflight(
            '/api/tenant',
            'https://app-staging.vividworks.my',
            'GET',
            ['authorization', 'accept'],
        );

        $this->assertNotSame(
            'https://app-staging.vividworks.my',
            $response->headers->get('Access-Control-Allow-Origin'),
        );
    }

    public function test_options_preflight_on_billing_consent_allows_app_staging_get(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/billing/grow-monthly/consent',
            'https://app-staging.vividworks.my',
            'GET',
            ['authorization', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_options_preflight_on_billing_checkout_allows_app_staging_post(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/billing/grow-monthly/checkout',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_options_preflight_on_billing_checkout_rejects_unapproved_origin(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/billing/grow-monthly/checkout',
            'https://unapproved.example',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $this->assertNotSame(
            'https://unapproved.example',
            $response->headers->get('Access-Control-Allow-Origin'),
        );
    }

    public function test_options_preflight_on_projects_allows_app_staging_with_authorization(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/projects',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_options_preflight_on_design_generations_allows_app_staging(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/ai/design-generations',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_options_preflight_on_login_allows_app_staging_with_authorization(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/login',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
        $this->assertStringContainsString(
            'authorization',
            strtolower((string) $response->headers->get('Access-Control-Allow-Headers')),
        );
        $this->assertStringContainsString(
            'content-type',
            strtolower((string) $response->headers->get('Access-Control-Allow-Headers')),
        );
        $this->assertStringNotContainsString('true', (string) $response->headers->get('Access-Control-Allow-Credentials', ''));
    }

    public function test_options_preflight_on_forgot_password_preserves_preview_origin(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/forgot-password',
            'https://preview.vividworks.my',
            'POST',
            ['content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://preview.vividworks.my');
    }

    public function test_options_preflight_on_onboarding_allows_authorization_header(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/onboarding',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_options_preflight_on_register_allows_content_type_and_accept(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/register',
            'https://app-staging.vividworks.my',
            'POST',
            ['content-type', 'accept'],
        );

        $response->assertNoContent();
        $header = strtolower((string) $response->headers->get('Access-Control-Allow-Headers'));
        $this->assertStringContainsString('content-type', $header);
        $this->assertStringContainsString('accept', $header);
    }

    public function test_options_preflight_on_email_verify_route_allows_get_method(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/email/verify/00000000-0000-0000-0000-000000000001/abc',
            'https://app-staging.vividworks.my',
            'GET',
            ['accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
        $methods = (string) $response->headers->get('Access-Control-Allow-Methods');
        $this->assertStringContainsString('GET', $methods);
    }

    public function test_options_preflight_on_verification_notification_path_is_covered(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('staging'));

        $response = $this->preflight(
            '/api/email/verification-notification',
            'https://app-staging.vividworks.my',
            'POST',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app-staging.vividworks.my');
    }

    public function test_production_preflight_on_grapes_draft_allows_put_from_app_gosme(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('production', 'https://app.gosme.my'));

        $response = $this->preflight(
            '/api/generations/00000000-0000-0000-0000-000000000001/grapes-draft',
            'https://app.gosme.my',
            'PUT',
            ['authorization', 'content-type', 'accept'],
        );

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'https://app.gosme.my');
        $this->assertStringContainsString(
            'PUT',
            strtoupper((string) $response->headers->get('Access-Control-Allow-Methods')),
        );
    }

    public function test_production_preflight_on_ai_routing_media_upload_and_hosting_usage_allows_app_gosme(): void
    {
        $this->applyCorsConfig($this->corsConfigWithAppEnv('production', 'https://app.gosme.my'));

        $cases = [
            ['/api/ai-routing/quota', 'GET', ['authorization', 'accept']],
            ['/api/ai-routing/images', 'POST', ['authorization', 'content-type', 'accept']],
            ['/api/media/uploads', 'GET', ['authorization', 'accept']],
            ['/api/media/upload', 'POST', ['authorization', 'accept']],
            ['/api/tenant/hosting-usage', 'GET', ['authorization', 'accept']],
        ];

        foreach ($cases as [$path, $method, $headers]) {
            $response = $this->preflight($path, 'https://app.gosme.my', $method, $headers);
            $response->assertNoContent();
            $response->assertHeader('Access-Control-Allow-Origin', 'https://app.gosme.my');
            $this->assertStringContainsString(
                $method,
                strtoupper((string) $response->headers->get('Access-Control-Allow-Methods')),
            );
        }
    }
}