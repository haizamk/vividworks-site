<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminMeTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_me_returns_safe_identity_and_permissions(): void
    {
        [$user, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $response = $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me'); // pragma: allowlist secret

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('staff.platform_role', 'ADMIN') // pragma: allowlist secret
            ->assertJsonMissing(['password'])
            ->assertJsonMissingPath('token');

        $permissions = $response->json('permissions');
        $this->assertIsArray($permissions);
        $this->assertContains('staff.view', $permissions);
        $this->assertNotContains('staff.manage', $permissions);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/platform/admin/me')->assertUnauthorized(); // pragma: allowlist secret
    }

    public function test_me_denies_inactive_staff(): void
    {
        [$user, $token] = $this->createPlatformStaffUser();
        PlatformStaff::query()->where('user_id', $user->id)->update(['status' => 'inactive']);

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_me_denies_suspended_user(): void
    {
        [$user, $token] = $this->createPlatformStaffUser('ADMIN', ['account_status' => 'suspended']); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_me_blocked_when_feature_disabled(): void
    {
        [$user, $token] = $this->createPlatformStaffUser();
        $this->enablePlatformAdminApi(false); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertStatus(503);
    }
}
