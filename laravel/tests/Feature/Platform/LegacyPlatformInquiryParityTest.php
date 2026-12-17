<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Inquiry;
use App\Services\Inquiry\InquiryAdminService; // pragma: allowlist secret
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

/**
 * K3 local parity: legacy list payload ids match platform paginated list (same service).
 */
class LegacyPlatformInquiryParityTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_legacy_and_platform_inquiry_lists_share_same_ids(): void
    {
        Inquiry::query()->create([
            'id' => 'inq-a',
            'name' => 'A',
            'email' => 'a@example.com',
            'business' => 'B',
            'plan' => 'free',
            'message' => 'Msg A with enough length.',
            'created_at' => now()->subMinute(),
        ]);
        Inquiry::query()->create([
            'id' => 'inq-b',
            'name' => 'B',
            'email' => 'b@example.com',
            'business' => 'C',
            'plan' => 'grow',
            'message' => 'Msg B with enough length.',
            'created_at' => now(),
        ]);

        /** @var InquiryAdminService $service */ // pragma: allowlist secret
        $service = app(InquiryAdminService::class); // pragma: allowlist secret
        $legacyIds = array_column($service->listForLegacyToken(), 'id');
        sort($legacyIds);

        $platformIds = $service
            ->paginateForPlatform(Request::create('/', 'GET', ['per_page' => 100]))
            ->getCollection()
            ->pluck('id')
            ->sort()
            ->values()
            ->all();

        $this->assertSame(['inq-a', 'inq-b'], $legacyIds);
        $this->assertSame($legacyIds, $platformIds);
    }
}