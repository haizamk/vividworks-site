<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminAuthTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_login_succeeds_for_active_verified_platform_staff(): void
    {
        [$user] = $this->createPlatformStaffUser('SUPPORT');

        $response = $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'handset',
        ]);

        $response->assertOk()
            ->assertJsonPath('platform_role', 'SUPPORT')
            ->assertJsonPath('staff.user_id', $user->id);

        $token = PersonalAccessToken::query()->where('tokenable_id', $user->id)->latest()->first();
        $this->assertNotNull($token);
        $this->assertStringStartsWith(PlatformStaffTokenService::TOKEN_PREFIX, $token->name);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        [$user] = $this->createPlatformStaffUser();

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable();
    }

    public function test_login_fails_for_unknown_user(): void
    {
        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => 'missing@example.com',
            'password' => 'platform-test-password',
        ])->assertUnprocessable();
    }

    public function test_login_fails_for_unverified_user(): void
    {
        $user = User::factory()->create([
            'email_verified_at' => null,
            'password' => Hash::make('platform-test-password'),
        ]);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
        ])->assertUnprocessable();
    }

    public function test_login_fails_for_suspended_user(): void
    {
        [$user] = $this->createPlatformStaffUser('ADMIN', ['account_status' => 'suspended']); // pragma: allowlist secret

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
        ])->assertUnprocessable();
    }

    public function test_login_fails_without_platform_staff(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('platform-test-password'),
        ]);

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
        ])->assertUnprocessable();
    }

    public function test_login_fails_for_inactive_staff(): void
    {
        $user = User::factory()->create(['password' => Hash::make('platform-test-password')]);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
        ])->assertUnprocessable();
    }

    public function test_login_blocked_when_feature_flag_disabled(): void
    {
        $this->enablePlatformAdminApi(false); // pragma: allowlist secret
        [$user] = $this->createPlatformStaffUser();

        $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => $user->email,
            'password' => 'platform-test-password',
        ])->assertStatus(503);
    }

    public function test_logout_revokes_current_platform_token_only(): void
    {
        [$user, $platformToken] = $this->createPlatformStaffUser();
        $customerToken = $user->createToken('api')->plainTextToken;

        $this->withHeaders($this->platformAdminHeaders($platformToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/logout') // pragma: allowlist secret
            ->assertOk();

        $this->assertSame(0, PersonalAccessToken::query()->where('name', 'like', PlatformStaffTokenService::TOKEN_PREFIX.'%')->count());
        $this->assertSame(1, PersonalAccessToken::query()->where('name', 'api')->count());

        $this->withHeaders(['Authorization' => 'Bearer '.$customerToken])
            ->postJson('/api/logout')
            ->assertOk();
    }

    public function test_logout_does_not_revoke_other_platform_tokens(): void
    {
        [$user, $tokenA] = $this->createPlatformStaffUser();
        $tokenB = $user->createToken(app(PlatformStaffTokenService::class)->tokenName('other'))->plainTextToken;

        $this->withHeaders($this->platformAdminHeaders($tokenA)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/logout') // pragma: allowlist secret
            ->assertOk();

        $this->assertSame(1, PersonalAccessToken::query()->where('name', 'like', PlatformStaffTokenService::TOKEN_PREFIX.'%')->count());
    }

    public function test_customer_login_unchanged(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('customer-password'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'customer-password',
        ])->assertOk()->assertJsonStructure(['token', 'email_verified']);
    }
}
