<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\User;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminUserSuspensionTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_suspend_revokes_all_tokens_and_blocks_api_access(): void
    {
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();
        $target->createToken('api');
        $target->createToken(app(PlatformStaffTokenService::class)->tokenName('p'));

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$target->id.'/suspend', ['reason' => 'policy']) // pragma: allowlist secret
            ->assertOk();

        $this->assertSame('suspended', $target->fresh()->account_status);
        $this->assertSame(0, PersonalAccessToken::query()->where('tokenable_id', $target->id)->count());

        Sanctum::actingAs($target->fresh());
        $this->getJson('/api/tenant')->assertForbidden();

        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'customer.user.suspended')->exists());
    }

    public function test_unsuspend_restores_active_without_new_tokens(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create(['account_status' => 'suspended']);

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$target->id.'/unsuspend') // pragma: allowlist secret
            ->assertOk();

        $this->assertSame('active', $target->fresh()->account_status);
        $this->assertSame(0, PersonalAccessToken::query()->where('tokenable_id', $target->id)->count());
    }
}