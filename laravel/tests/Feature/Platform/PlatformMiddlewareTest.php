<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlatformMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'platform.staff'])
            ->get('/_test/platform/staff-only', fn () => response()->json(['ok' => true]));

        Route::middleware(['api', 'auth:sanctum', 'platform.staff', 'platform.permission:users.view'])
            ->get('/_test/platform/users-view', fn () => response()->json(['ok' => true]));
    }

    public function test_unauthenticated_request_is_not_treated_as_platform_staff(): void
    {
        $response = $this->getJson('/_test/platform/staff-only');

        $response->assertUnauthorized();
    }

    public function test_authenticated_customer_without_platform_staff_is_denied(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/_test/platform/staff-only')->assertForbidden();
    }

    public function test_inactive_staff_is_denied(): void
    {
        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/_test/platform/staff-only')->assertForbidden();
    }

    public function test_suspended_account_is_denied(): void
    {
        $user = User::factory()->create(['account_status' => 'suspended']);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/_test/platform/staff-only')->assertForbidden();
    }

    public function test_allowed_permission_proceeds_for_staff_with_users_view(): void
    {
        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/_test/platform/users-view')->assertOk();
    }

    public function test_missing_permission_returns_forbidden(): void
    {
        Route::middleware(['api', 'auth:sanctum', 'platform.staff', 'platform.permission:staff.manage'])
            ->get('/_test/platform/staff-manage-deny', fn () => response()->json(['ok' => true]));

        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/_test/platform/staff-manage-deny')->assertForbidden();
    }

    public function test_support_cannot_access_staff_manage_permission_route(): void
    {
        Route::middleware(['api', 'auth:sanctum', 'platform.staff', 'platform.permission:staff.manage'])
            ->get('/_test/platform/staff-manage', fn () => response()->json(['ok' => true]));

        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/_test/platform/staff-manage')->assertForbidden();
    }

    public function test_super_admin_with_allowed_permission_proceeds(): void // pragma: allowlist secret
    {
        $user = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);
        Sanctum::actingAs($user);

        Route::middleware(['api', 'auth:sanctum', 'platform.staff', 'platform.permission:staff.manage'])
            ->get('/_test/platform/staff-manage-sa', fn () => response()->json(['ok' => true]));

        $this->getJson('/_test/platform/staff-manage-sa')->assertOk();
    }
}