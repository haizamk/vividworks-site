<?php

namespace Tests\Unit;

use App\Support\DesignAgent\DesignAgentHttpLimits;
use App\Support\DesignAgent\DesignAgentResponseTooLargeException;
use App\Support\DesignAgent\HttpDesignAgentClient;
use Illuminate\Support\Facades\Http;
use stdClass;
use Tests\Concerns\CapturesHttpTransportTimeout;
use Tests\TestCase;

class HttpDesignAgentClientTest extends TestCase
{
    use CapturesHttpTransportTimeout;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.vividai.design_agent_url' => 'https://n8n.test/webhook/vividai/design-agent',
            'services.vividai.design_agent_header' => 'X-VividAI-Key',
            'services.vividai.design_agent_token' => 'token',
        ]);
    }

    public function test_default_timeout_is_passed_to_the_http_transport(): void
    {
        $this->fakeHttpCapturingTransportTimeout(Http::response(['status' => 'ok'], 200));

        $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertSame(120, DesignAgentHttpLimits::timeoutSeconds());
        $this->assertSame(DesignAgentHttpLimits::timeoutSeconds(), $this->capturedHttpTransportTimeout);
    }

    public function test_configured_timeout_is_passed_to_the_http_transport(): void
    {
        config(['services.vividai.design_agent_timeout' => 47]);
        $this->fakeHttpCapturingTransportTimeout(Http::response(['status' => 'ok'], 200));

        $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertSame(47, DesignAgentHttpLimits::timeoutSeconds());
        $this->assertSame(DesignAgentHttpLimits::timeoutSeconds(), $this->capturedHttpTransportTimeout);
    }

    public function test_malformed_json_returns_null_body_without_using_associative_decode(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response('not-json', 200),
        ]);

        $response = $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertSame(200, $response->httpStatus);
        $this->assertNull($response->body);
    }

    public function test_decode_preserves_numeric_object_property_names_in_nested_values(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(
                '{"outer":{"0":"alpha","1":"beta"},"list":["a","b"]}',
                200,
                ['Content-Type' => 'application/json'],
            ),
        ]);

        $response = $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $this->assertInstanceOf(stdClass::class, $response->body);
        $this->assertInstanceOf(stdClass::class, $response->body->outer);
        $this->assertIsArray($response->body->list);
        $this->assertSame('{"0":"alpha","1":"beta"}', json_encode($response->body->outer, JSON_THROW_ON_ERROR));
    }

    public function test_oversized_raw_body_throws_before_json_decode(): void
    {
        config(['services.vividai.design_agent_max_response_bytes' => 128]);
        Http::fake([
            'https://n8n.test/*' => Http::response(str_repeat('x', 200), 200),
        ]);

        $this->expectException(DesignAgentResponseTooLargeException::class);
        $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);
    }
}
