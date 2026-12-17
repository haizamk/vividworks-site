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

class PlatformSuspendedUserMiddlewareTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_suspended_user_cannot_access_protected_customer_api_with_existing_token(): void
    {
        $user = User::factory()->create(['account_status' => 'suspended']);
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'T', 'status' => 'active']);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/api/tenant')->assertForbidden();
    }

    public function test_suspended_user_cannot_access_platform_admin_api(): void // pragma: allowlist secret
    {
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        $user = User::factory()->create(['account_status' => 'suspended']);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);
        $token = $user->createToken(app(PlatformStaffTokenService::class)->tokenName('x'))->plainTextToken;

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertForbidden();
    }
}
