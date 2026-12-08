<?php

namespace Tests\Unit;

use App\Support\DesignAgent\DesignAgentResponseTooLargeException;
use App\Support\DesignAgent\HttpDesignAgentClient;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class HttpDesignAgentClientTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.vividai.design_agent_url' => 'https://n8n.test/webhook/vividai/design-agent',
            'services.vividai.design_agent_header' => 'X-VividAI-Key',
            'services.vividai.design_agent_token' => 'token',
        ]);
    }

    public function test_post_uses_configured_timeout_on_the_http_client(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['status' => 'ok'], 200),
        ]);
        config(['services.vividai.design_agent_timeout' => 47]);

        $this->app->make(HttpDesignAgentClient::class)->send([
            'project_id' => 'p',
            'request_id' => 'r',
        ]);

        $recorded = Http::recorded();
        $this->assertCount(1, $recorded);
        /** @var \Illuminate\Http\Client\Request $httpRequest */
        $httpRequest = $recorded->first()[0];
        $this->assertSame(47, $httpRequest->attributes()['vividai_design_agent_timeout_seconds']);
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