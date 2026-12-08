<?php

namespace Tests\Feature;

use App\Support\DesignAgent\DesignAgentSyncPayloadHasher;
use App\Support\DesignAgent\HttpDesignAgentClient;
use App\Support\DesignAgent\HttpDesignInvokeStub;
use App\Support\DesignAgent\InvokeClassification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use stdClass;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\InteractsWithW1SyncAgent;
use Tests\TestCase;

class DesignAgentHttpResponseDecodingTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use InteractsWithW1SyncAgent;
    use RefreshDatabase;

    public function test_http_client_preserves_nested_json_objects_and_arrays(): void
    {
        $this->configureDesignAgentForwarding();
        $raw = $this->w1SuccessRawJson(
            'project-decode',
            'request-decode',
            '{"prompt_version":"v1.1.0","labels":{"0":"alpha","1":"beta"},"tags":["x","y"]}',
        );
        Http::fake([
            'https://n8n.test/*' => Http::response($raw, 200, ['Content-Type' => 'application/json']),
        ]);

        $response = $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'project-decode',
            'request_id' => 'request-decode',
        ]);

        $this->assertInstanceOf(stdClass::class, $response->body);
        $metadata = $response->body->revision_metadata;
        $this->assertInstanceOf(stdClass::class, $metadata);
        $this->assertInstanceOf(stdClass::class, $metadata->labels);
        $this->assertSame('alpha', $metadata->labels->{'0'});
        $this->assertSame('beta', $metadata->labels->{'1'});
        $this->assertIsArray($metadata->tags);
        $this->assertSame(['x', 'y'], $metadata->tags);
        $labelsJson = json_encode($metadata->labels, JSON_THROW_ON_ERROR);
        $this->assertStringStartsWith('{', $labelsJson);
        $this->assertStringContainsString('"0":"alpha"', $labelsJson);
        $this->assertStringContainsString('"1":"beta"', $labelsJson);
    }

    public function test_w1_response_path_preserves_nested_types_and_stable_hash(): void
    {
        $this->configureDesignAgentForwarding();
        $payload = [
            'project_id' => 'project-decode',
            'request_id' => 'request-hash',
            'page_count' => 1,
            'package' => 'free',
            'design_mode' => 'from_scratch',
            'language' => 'ms',
            'business' => [
                'name' => 'Kedai Contoh',
                'category' => 'retail',
                'description' => 'Kedai contoh untuk ujian generation.',
            ],
        ];

        $sitespecJson = json_encode($this->syntheticSiteSpec(), JSON_THROW_ON_ERROR);
        $metadataA = '{"prompt_version":"v1.1.0","labels":{"0":"alpha","1":"beta"},"tags":["x","y"]}';
        $metadataB = '{"prompt_version":"v1.1.0","tags":["x","y"],"labels":{"1":"beta","0":"alpha"}}';

        Http::fake([
            'https://n8n.test/*' => Http::sequence([
                Http::response(
                    $this->w1SuccessRawJson('project-decode', 'request-hash', $metadataA, $sitespecJson),
                    200,
                    ['Content-Type' => 'application/json'],
                ),
                Http::response(
                    $this->w1SuccessRawJson('project-decode', 'request-hash', $metadataB, $sitespecJson),
                    200,
                    ['Content-Type' => 'application/json'],
                ),
            ]),
        ]);

        $stub = $this->app->make(HttpDesignInvokeStub::class);
        $invokePayload = array_merge($payload, ['request_id' => 'request-hash']);

        $first = $stub->classify($invokePayload);
        $second = $stub->classify($invokePayload);

        $this->assertSame(InvokeClassification::SYNC_COMPLETED, $first->name);
        $this->assertSame(InvokeClassification::SYNC_COMPLETED, $second->name);
        $this->assertNotNull($first->syncSuccess);
        $this->assertNotNull($second->syncSuccess);
        $this->assertInstanceOf(stdClass::class, $first->syncSuccess->revisionMetadata);
        $this->assertInstanceOf(stdClass::class, $first->syncSuccess->revisionMetadata->labels);
        $this->assertIsArray($first->syncSuccess->revisionMetadata->tags);
        $this->assertSame($first->syncPayloadHash, $second->syncPayloadHash);
        $this->assertSame(
            $first->syncPayloadHash,
            DesignAgentSyncPayloadHasher::hash($first->syncSuccess),
        );
    }

    public function test_http_400_invalid_input_still_classifies_after_object_mode_decode(): void
    {
        $this->configureDesignAgentForwarding();
        Http::fake([
            'https://n8n.test/*' => Http::response(
                '{"schema_version":"1.1","status":"error","error_code":"invalid_input","message":"bad","details":{"0":"x","1":"y"}}',
                400,
                ['Content-Type' => 'application/json'],
            ),
        ]);

        $response = $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertInstanceOf(stdClass::class, $response->body);
        $this->assertInstanceOf(stdClass::class, $response->body->details);

        $classification = $this->app->make(HttpDesignInvokeStub::class)->classify([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertSame(InvokeClassification::REJECTED_400, $classification->name);
        $this->assertSame('invalid_input', $classification->errorCode);
    }

    private function w1SuccessRawJson(
        string $projectId,
        string $requestId,
        string $revisionMetadataJson,
        ?string $sitespecJson = null,
    ): string {
        $sitespecJson ??= json_encode($this->syntheticSiteSpec(), JSON_THROW_ON_ERROR);

        return <<<JSON
{"schema_version":"1.1","status":"ok","project_id":"{$projectId}","request_id":"{$requestId}","package":"free","sitespec":{$sitespecJson},"media_allowlist":[],"revision_metadata":{$revisionMetadataJson}}
JSON;
    }
}
