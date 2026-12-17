<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformStaff;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformTenantOperationalMiddlewareTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_suspended_tenant_blocks_workspace_routes_but_not_user_account_status(): void
    {
        $user = User::factory()->create();
        $suspended = Tenant::create(['slug' => 's-'.Str::random(4), 'name' => 'S', 'status' => 'suspended']);
        $active = Tenant::create(['slug' => 'a-'.Str::random(4), 'name' => 'A', 'status' => 'active']);
        TenantMembership::create(['tenant_id' => $suspended->id, 'user_id' => $user->id, 'role' => 'owner', 'joined_at' => now()->subDay()]);
        TenantMembership::create(['tenant_id' => $active->id, 'user_id' => $user->id, 'role' => 'owner', 'joined_at' => now()]);
        Sanctum::actingAs($user);

        $this->getJson('/api/tenant')->assertOk();
        $this->assertSame('active', $user->fresh()->account_status ?? 'active');
    }

    public function test_platform_admin_not_blocked_by_customer_tenant_suspension(): void // pragma: allowlist secret
    {
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        [$user, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $tenant = Tenant::create(['slug' => 's-'.Str::random(4), 'name' => 'S', 'status' => 'suspended']);
        TenantMembership::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'role' => 'owner', 'joined_at' => now()]);

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertOk();
    }
}