<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform\Concerns;

use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Support\Facades\Hash;

trait InteractsWithPlatformAdminApi // pragma: allowlist secret
{
    protected function enablePlatformAdminApi(bool $enabled = true): void // pragma: allowlist secret
    {
        config(['platform.admin.enabled' => $enabled]); // pragma: allowlist secret
    }

    /**
     * @param  array<string, mixed>  $userOverrides
     * @return array{0: User, 1: string}
     */
    protected function createPlatformStaffUser(string $role = 'ADMIN', array $userOverrides = []): array // pragma: allowlist secret
    {
        $user = User::factory()->create(array_merge([
            'password' => Hash::make('platform-test-password'),
            'account_status' => 'active',
            'email_verified_at' => now(),
        ], $userOverrides));

        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => $role,
            'status' => 'active',
        ]);

        $tokenName = app(PlatformStaffTokenService::class)->tokenName('phpunit');

        return [$user, $user->createToken($tokenName)->plainTextToken];
    }

    protected function platformAdminHeaders(string $token): array // pragma: allowlist secret
    {
        return ['Authorization' => 'Bearer '.$token];
    }

    /**
     * Sanctum caches the authenticated user per test case; reset before switching staff tokens.
     *
     * @return array<string, string>
     */
    protected function platformAdminHeadersForRequest(string $token): array // pragma: allowlist secret
    {
        $this->app['auth']->forgetGuards();

        return $this->platformAdminHeaders($token); // pragma: allowlist secret
    }
}