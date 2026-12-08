<?php

namespace Tests\Unit;

use App\Support\DesignAgent\DesignAgentClient;
use App\Support\DesignAgent\DesignAgentResponse;
use App\Support\DesignAgent\DesignAgentResponseTooLargeException;
use App\Support\DesignAgent\HttpDesignInvokeStub;
use App\Support\DesignAgent\InvokeClassification;
use Tests\TestCase;

class HttpDesignInvokeStubTest extends TestCase
{
    public function test_http_401_is_classified_as_rejected_other(): void
    {
        $stub = new HttpDesignInvokeStub(new class implements DesignAgentClient
        {
            public function send(array $payload): DesignAgentResponse
            {
                return new DesignAgentResponse(401, ['status' => 'error']);
            }
        });

        $classification = $stub->classify(['project_id' => 'p', 'request_id' => 'r']);

        $this->assertSame(InvokeClassification::REJECTED_OTHER, $classification->name);
        $this->assertSame(401, $classification->httpStatus);
    }

    public function test_oversized_response_maps_to_unknown(): void
    {
        $stub = new HttpDesignInvokeStub(new class implements DesignAgentClient
        {
            public function send(array $payload): DesignAgentResponse
            {
                throw new DesignAgentResponseTooLargeException;
            }
        });

        $classification = $stub->classify(['project_id' => 'p', 'request_id' => 'r']);

        $this->assertSame(InvokeClassification::UNKNOWN, $classification->name);
        $this->assertSame(200, $classification->httpStatus);
    }
}