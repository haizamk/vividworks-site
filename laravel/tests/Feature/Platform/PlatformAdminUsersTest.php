<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminUsersTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_all_staff_roles_can_list_and_view_users(): void
    {
        $target = User::factory()->create();
        [, $super] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $admin] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $billing] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $support] = $this->createPlatformStaffUser('SUPPORT');

        foreach ([$super, $admin, $billing, $support] as $token) { // pragma: allowlist secret
            $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/users') // pragma: allowlist secret
                ->assertOk();
            $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/users/'.$target->id) // pragma: allowlist secret
                ->assertOk()
                ->assertJsonMissing(['password']);
        }
    }

    public function test_only_admin_roles_can_update_user_name(): void // pragma: allowlist secret
    {
        $target = User::factory()->create(['name' => 'Before']);
        [, $saToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$supportUser, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        $this->withHeaders($this->platformAdminHeadersForRequest($saToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/users/'.$target->id, ['name' => 'After']) // pragma: allowlist secret
            ->assertOk();

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/users/'.$target->id, ['name' => 'Nope']) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('SUPPORT', $supportUser->fresh()->platformStaff->platform_role);
    }
}