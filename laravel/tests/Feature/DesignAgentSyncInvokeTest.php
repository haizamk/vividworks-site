<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationOutbox;
use App\Support\DesignAgent\DesignAgentHttpLimits;
use App\Support\DesignAgent\DesignAgentInvokeConfiguration;
use App\Support\DesignAgent\DesignInvokeStub;
use App\Support\DesignAgent\HttpDesignInvokeStub;
use App\Support\DesignAgent\InvokeClassification;
use App\Support\DesignAgent\UnknownDesignInvokeStub;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\CapturesHttpTransportTimeout;
use Tests\Concerns\InteractsWithW1SyncAgent;
use Tests\TestCase;

class DesignAgentSyncInvokeTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use CapturesHttpTransportTimeout;
    use InteractsWithW1SyncAgent;
    use RefreshDatabase;

    public function test_missing_configuration_keeps_unknown_design_invoke_stub(): void
    {
        config([
            'services.vividai.design_agent_url' => '',
            'services.vividai.design_agent_header' => '',
            'services.vividai.design_agent_token' => '',
        ]);

        $this->assertFalse(DesignAgentInvokeConfiguration::isForwardingEnabled());
        $this->assertInstanceOf(UnknownDesignInvokeStub::class, $this->app->make(DesignInvokeStub::class));
    }

    public function test_partial_configuration_does_not_enable_forwarding(): void
    {
        config([
            'services.vividai.design_agent_url' => 'https://n8n.test/webhook/vividai/design-agent',
            'services.vividai.design_agent_header' => 'X-VividAI-Key',
            'services.vividai.design_agent_token' => '',
        ]);

        $this->assertFalse(DesignAgentInvokeConfiguration::isForwardingEnabled());
        $this->assertInstanceOf(UnknownDesignInvokeStub::class, $this->app->make(DesignInvokeStub::class));
    }

    public function test_complete_configuration_selects_http_design_invoke_stub(): void
    {
        $this->configureDesignAgentForwarding();
        $this->assertTrue(DesignAgentInvokeConfiguration::isForwardingEnabled());
        $this->assertInstanceOf(HttpDesignInvokeStub::class, $this->app->make(DesignInvokeStub::class));
    }

    public function test_w1_template_from_surface2_catalogue_completes_when_context_is_surface3_subset(): void
    {
        $this->configureDesignAgentForwarding();
        $body = $this->w1SuccessBody('project-sync', 'request-surface2-catalogue');
        $body['sitespec']['design']['recommended_template_id'] = 'food-restaurant';
        $body['sitespec']['design']['selected_template_id'] = 'food-restaurant';
        $this->fakeDesignAgent([
            Http::response($body, 200),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-surface2-catalogue'))
            ->assertOk()
            ->assertJsonPath('applied', true)
            ->assertJsonPath('delivery_classification', InvokeClassification::SYNC_COMPLETED)
            ->assertJsonPath('status', 'completed');

        $generation = Generation::query()->where('request_id', 'request-surface2-catalogue')->firstOrFail();
        $this->assertNotNull($generation->sitespec);
        $context = \App\Models\GenerationContext::query()->where('generation_id', $generation->id)->firstOrFail();
        $this->assertSame(['minimal-clean'], $context->active_templates);
    }

    public function test_valid_w1_success_persists_sitespec_and_completes_generation(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([
            Http::response($this->w1SuccessBody('project-sync', 'request-sync-ok'), 200),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-sync-ok'))
            ->assertOk()
            ->assertJsonPath('applied', true)
            ->assertJsonPath('delivery_classification', InvokeClassification::SYNC_COMPLETED)
            ->assertJsonPath('status', 'completed');

        $generation = Generation::query()->where('request_id', 'request-sync-ok')->firstOrFail();
        $attempt = $generation->attempts()->firstOrFail();
        $outbox = GenerationOutbox::query()->where('attempt_id', $attempt->id)->firstOrFail();

        $this->assertSame('completed', $generation->status);
        $this->assertNotNull($generation->sitespec);
        $this->assertNull($attempt->job_id);
        $this->assertSame('completed', $attempt->status);
        $this->assertSame(InvokeClassification::SYNC_COMPLETED, $outbox->delivery_classification);
        $this->assertSame('dead', $outbox->state);

        Http::assertSent(function ($request) {
            return $request->hasHeader('X-VividAI-Key', 'test-forwarding-token')
                && $request->url() === 'https://n8n.test/webhook/vividai/design-agent';
        });
    }

    public function test_response_identity_mismatch_is_ambiguous_without_sitespec(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([
            Http::response($this->w1SuccessBody('other-project', 'request-sync-ok'), 200),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-sync-ok'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN)
            ->assertJsonPath('applied', false);

        $generation = Generation::query()->where('request_id', 'request-sync-ok')->firstOrFail();
        $this->assertNull($generation->sitespec);
        $this->assertSame('invoking', $generation->status);
        $this->assertSame('ambiguous', $generation->attempts()->firstOrFail()->status);
    }

    public function test_invalid_schema_version_never_marks_generation_successful(): void
    {
        $this->configureDesignAgentForwarding();
        $body = $this->w1SuccessBody('project-sync', 'request-bad-schema');
        $body['schema_version'] = '1.2';
        $this->fakeDesignAgent([Http::response($body, 200)]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-bad-schema'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);

        $this->assertNull(Generation::query()->where('request_id', 'request-bad-schema')->firstOrFail()->sitespec);
    }

    public function test_missing_sitespec_never_marks_generation_successful(): void
    {
        $this->configureDesignAgentForwarding();
        $body = $this->w1SuccessBody('project-sync', 'request-no-spec');
        unset($body['sitespec']);
        $this->fakeDesignAgent([Http::response($body, 200)]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-no-spec'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);

        $this->assertNull(Generation::query()->where('request_id', 'request-no-spec')->firstOrFail()->sitespec);
    }

    public function test_semantically_invalid_sitespec_is_ambiguous(): void
    {
        $this->configureDesignAgentForwarding();
        $sitespec = $this->syntheticSiteSpec();
        $sitespec['pages'][0]['slug'] = 'utama';
        $this->fakeDesignAgent([
            Http::response($this->w1SuccessBody('project-sync', 'request-bad-spec', ['sitespec' => $sitespec]), 200),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-bad-spec'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);

        $this->assertNull(Generation::query()->where('request_id', 'request-bad-spec')->firstOrFail()->sitespec);
    }

    public function test_http_400_invalid_input_fails_generation(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([
            Http::response([
                'schema_version' => '1.1',
                'status' => 'error',
                'error_code' => 'invalid_input',
                'message' => 'page_count is not accepted',
                'details' => ['page_count' => 'invalid'],
            ], 400),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-400'))
            ->assertStatus(400)
            ->assertJsonPath('error_code', 'invalid_input');

        $generation = Generation::query()->where('request_id', 'request-400')->firstOrFail();
        $this->assertSame('failed', $generation->status);
        $this->assertNull($generation->sitespec);
    }

    public function test_http_401_never_completes_generation(): void
    {
        $this->configureDesignAgentForwarding();
        Http::fake([
            'https://n8n.test/*' => Http::response(['status' => 'error'], 401),
        ]);
        $this->assertInstanceOf(HttpDesignInvokeStub::class, $this->app->make(DesignInvokeStub::class));

        $this->authenticateForProject('project-auth-401');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-auth-401', 'request-auth-401'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::REJECTED_OTHER)
            ->assertJsonPath('http_status', 401);

        $generation = Generation::query()->where('request_id', 'request-auth-401')->firstOrFail();
        $this->assertNull($generation->sitespec);
        $this->assertSame('invoking', $generation->status);
    }

    public function test_http_403_never_completes_generation(): void
    {
        $this->configureDesignAgentForwarding();
        Http::fake([
            'https://n8n.test/*' => Http::response(['status' => 'error'], 403),
        ]);

        $this->authenticateForProject('project-auth-403');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-auth-403', 'request-auth-403'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::REJECTED_OTHER)
            ->assertJsonPath('http_status', 403);

        $generation = Generation::query()->where('request_id', 'request-auth-403')->firstOrFail();
        $this->assertNull($generation->sitespec);
        $this->assertSame('invoking', $generation->status);
    }

    public function test_http_5xx_is_rejected_other_without_success(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([Http::response(['status' => 'error'], 503)]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-503'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', 'rejected_other')
            ->assertJsonPath('http_status', 503);

        $this->assertNull(Generation::query()->where('request_id', 'request-503')->firstOrFail()->sitespec);
    }

    public function test_connection_failure_marks_delivery_unknown(): void
    {
        $this->configureDesignAgentForwarding();
        Http::fake(function () {
            throw new ConnectionException('Connection refused');
        });

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-conn'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);

        $this->assertNull(Generation::query()->where('request_id', 'request-conn')->firstOrFail()->sitespec);
    }

    public function test_timeout_marks_delivery_unknown(): void
    {
        $this->configureDesignAgentForwarding();
        Http::fake(function () {
            throw new ConnectionException('cURL error 28: Operation timed out');
        });

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-timeout'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);
    }

    public function test_invalid_json_response_is_ambiguous(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([
            Http::response('not-json', 200, ['Content-Type' => 'application/json']),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-json'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN);

        $this->assertNull(Generation::query()->where('request_id', 'request-json')->firstOrFail()->sitespec);
    }

    public function test_duplicate_request_id_returns_conflict_without_second_generation(): void
    {
        $this->configureDesignAgentForwarding();
        $this->fakeDesignAgent([
            Http::response($this->w1SuccessBody('project-sync', 'request-dup'), 200),
            Http::response($this->w1SuccessBody('project-sync', 'request-dup'), 200),
        ]);

        $this->authenticateForProject('project-sync');
        $payload = $this->generationRequest('project-sync', 'request-dup');
        $this->postJson('/api/ai/design-generations', $payload)->assertOk();
        $this->postJson('/api/ai/design-generations', $payload)
            ->assertStatus(409)
            ->assertJsonPath('error_code', 'identity_conflict');

        $this->assertSame(1, Generation::query()->where('project_id', 'project-sync')->count());
    }

    public function test_forwarding_applies_configured_timeout_to_http_client(): void
    {
        $this->configureDesignAgentForwarding(45);
        $this->fakeHttpCapturingTransportTimeout(
            Http::response($this->w1SuccessBody('project-sync', 'request-timeout-config'), 200),
        );

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-timeout-config'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::SYNC_COMPLETED);

        $this->assertSame(45, DesignAgentHttpLimits::timeoutSeconds());
        $this->assertSame(DesignAgentHttpLimits::timeoutSeconds(), $this->capturedHttpTransportTimeout);
    }

    public function test_oversized_w1_response_is_ambiguous_and_never_sync_completed(): void
    {
        $this->configureDesignAgentForwarding();
        config(['services.vividai.design_agent_max_response_bytes' => 256]);
        Http::fake([
            'https://n8n.test/*' => Http::response(str_repeat('x', 400), 200),
        ]);

        $this->authenticateForProject('project-sync');
        $this->postJson('/api/ai/design-generations', $this->generationRequest('project-sync', 'request-oversize'))
            ->assertOk()
            ->assertJsonPath('delivery_classification', InvokeClassification::UNKNOWN)
            ->assertJsonPath('applied', false);

        $generation = Generation::query()->where('request_id', 'request-oversize')->firstOrFail();
        $this->assertNull($generation->sitespec);
        $this->assertSame('ambiguous', $generation->attempts()->firstOrFail()->status);
    }
}
