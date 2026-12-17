<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformDebugSupportTokenTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_support_token_authenticates_support_user(): void
    {
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        [, $saToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$supportUser, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        $saMe = $this->getJson('/api/platform/admin/me', $this->platformAdminHeaders($saToken)) // pragma: allowlist secret
            ->json('staff.platform_role');

        $this->app['auth']->forgetGuards();

        $supportMe = $this->getJson('/api/platform/admin/me', $this->platformAdminHeaders($supportToken)) // pragma: allowlist secret
            ->json();

        $this->assertSame('SUPER_ADMIN', $saMe); // pragma: allowlist secret
        $this->assertSame($supportUser->id, $supportMe['user']['id']);
        $this->assertSame('SUPPORT', $supportMe['staff']['platform_role']);
        $this->assertNotContains('users.manage', $supportMe['permissions']);
    }
}
