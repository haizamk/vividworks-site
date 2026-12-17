<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminTenantsTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_all_roles_can_view_tenants_and_memberships(): void
    {
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'Acme', 'status' => 'active']);
        $user = User::factory()->create();
        TenantMembership::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'role' => 'owner', 'joined_at' => now()]);

        [, $t1] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $t2] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $t3] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $t4] = $this->createPlatformStaffUser('SUPPORT');
        foreach ([$t1, $t2, $t3, $t4] as $token) {
            $this->withHeaders($this->platformAdminHeaders($token))->getJson('/api/platform/admin/tenants')->assertOk(); // pragma: allowlist secret
            $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/tenants/'.$tenant->id.'/memberships') // pragma: allowlist secret
                ->assertOk();
        }
    }

    public function test_admin_roles_can_update_tenant_status_without_changing_user_account(): void // pragma: allowlist secret
    {
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'Acme', 'status' => 'active']);
        $owner = User::factory()->create();
        TenantMembership::create(['tenant_id' => $tenant->id, 'user_id' => $owner->id, 'role' => 'owner', 'joined_at' => now()]);
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/tenants/'.$tenant->id, ['status' => 'suspended']) // pragma: allowlist secret
            ->assertOk();

        $this->assertSame('suspended', $tenant->fresh()->status);
        $this->assertSame('active', $owner->fresh()->account_status ?? 'active');
    }

    public function test_support_cannot_update_tenant_status(): void
    {
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'Acme', 'status' => 'active']);
        [, $token] = $this->createPlatformStaffUser('SUPPORT');

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/tenants/'.$tenant->id, ['status' => 'closed']) // pragma: allowlist secret
            ->assertForbidden();
    }
}
