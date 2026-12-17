<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformStaff;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Support\Str;
use App\Services\Platform\PlatformAuthorizer;
use App\Support\Platform\PlatformPermission;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlatformAuthorizerTest extends TestCase
{
    use RefreshDatabase;

    private PlatformAuthorizer $authorizer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->authorizer = app(PlatformAuthorizer::class);
    }

    public function test_active_staff_with_allowed_permission_succeeds(): void
    {
        $user = $this->userWithStaff('ADMIN'); // pragma: allowlist secret
        $this->assertTrue($this->authorizer->hasPermission($user, PlatformPermission::UsersView));
    }

    public function test_missing_staff_record_is_denied(): void
    {
        $user = User::factory()->create();
        $this->assertFalse($this->authorizer->hasPermission($user, PlatformPermission::UsersView));
    }

    public function test_inactive_staff_is_denied(): void
    {
        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);

        $this->assertFalse($this->authorizer->hasPermission($user, PlatformPermission::UsersView));
    }

    public function test_suspended_account_is_denied(): void
    {
        $user = User::factory()->create(['account_status' => 'suspended']);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->assertFalse($this->authorizer->hasPermission($user, PlatformPermission::StaffManage));
    }

    public function test_role_change_in_database_is_reflected_without_token_abilities(): void
    {
        $user = $this->userWithStaff('SUPPORT');
        Sanctum::actingAs($user);

        $this->assertTrue($this->authorizer->hasPermission($user, PlatformPermission::InquiriesView));

        PlatformStaff::query()->where('user_id', $user->id)->update(['platform_role' => 'BILLING_ADMIN']); // pragma: allowlist secret

        $this->assertFalse($this->authorizer->hasPermission($user, PlatformPermission::InquiriesView));
        $this->assertTrue($this->authorizer->hasPermission($user, PlatformPermission::SubscriptionsManage));
    }

    public function test_tenant_owner_membership_does_not_grant_platform_permissions(): void
    {
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => 'Owner tenant',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $this->assertFalse($this->authorizer->hasPermission($user, PlatformPermission::TenantsManage));
    }

    private function userWithStaff(string $role): User
    {
        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => $role,
            'status' => 'active',
        ]);

        return $user;
    }
}