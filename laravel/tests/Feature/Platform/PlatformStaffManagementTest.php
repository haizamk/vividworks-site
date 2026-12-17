<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;
use RuntimeException;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformStaffManagementTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_super_admin_can_manage_staff_lifecycle(): void // pragma: allowlist secret
    {
        [$superAdmin, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => $target->email,
                'platform_role' => 'SUPPORT',
            ])
            ->assertCreated()
            ->assertJsonPath('data.platform_role', 'SUPPORT');

        $staff = PlatformStaff::query()->where('user_id', $target->id)->first();
        $this->assertNotNull($staff);

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$staff->id, [ // pragma: allowlist secret
                'platform_role' => 'BILLING_ADMIN', // pragma: allowlist secret
            ])
            ->assertOk()
            ->assertJsonPath('data.platform_role', 'BILLING_ADMIN'); // pragma: allowlist secret

        $target->createToken(app(PlatformStaffTokenService::class)->tokenName('to-revoke'));

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$staff->id.'/deactivate') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.status', 'inactive');

        $this->assertSame(0, PersonalAccessToken::query()->where('tokenable_id', $target->id)->count());
        $this->assertGreaterThan(0, PersonalAccessToken::query()->where('tokenable_id', $superAdmin->id)->count()); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$staff->id.'/reactivate') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.status', 'active');
    }

    public function test_admin_can_list_but_not_mutate_staff(): void // pragma: allowlist secret
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();

        $this->withHeaders($this->platformAdminHeaders($adminToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonStructure(['data', 'meta']);

        $this->withHeaders($this->platformAdminHeaders($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => $target->email,
                'platform_role' => 'SUPPORT',
            ])
            ->assertForbidden();
    }

    public function test_billing_admin_and_support_denied_staff_routes(): void // pragma: allowlist secret
    {
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        $this->withHeaders($this->platformAdminHeaders($billingToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff') // pragma: allowlist secret
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeaders($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_cannot_link_nonexistent_user(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => 'ghost@example.com',
                'platform_role' => 'SUPPORT',
            ])
            ->assertUnprocessable();
    }

    public function test_cannot_link_unverified_or_suspended_user(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $unverified = User::factory()->unverified()->create();
        $suspended = User::factory()->create(['account_status' => 'suspended']);

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', ['email' => $unverified->email, 'platform_role' => 'SUPPORT']) // pragma: allowlist secret
            ->assertUnprocessable();

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', ['email' => $suspended->email, 'platform_role' => 'SUPPORT']) // pragma: allowlist secret
            ->assertUnprocessable();
    }

    public function test_cannot_create_duplicate_staff(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $target->id,
            'platform_role' => 'SUPPORT',
            'status' => 'inactive',
        ]);

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => $target->email,
                'platform_role' => 'ADMIN', // pragma: allowlist secret
            ])
            ->assertUnprocessable();
    }

    public function test_cannot_self_promote_role(): void
    {
        [$user, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $staff = PlatformStaff::query()->where('user_id', $user->id)->first();

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$staff->id, [ // pragma: allowlist secret
                'platform_role' => 'ADMIN', // pragma: allowlist secret
            ])
            ->assertUnprocessable();
    }


    public function test_deactivate_staff_revokes_non_platform_sanctum_tokens(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();
        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => $target->email,
                'platform_role' => 'SUPPORT',
            ])
            ->assertCreated();

        $staff = PlatformStaff::query()->where('user_id', $target->id)->firstOrFail();
        $target->createToken('customer-mobile-session');
        $target->createToken(app(PlatformStaffTokenService::class)->tokenName('second-device'));

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$staff->id.'/deactivate') // pragma: allowlist secret
            ->assertOk();

        $this->assertSame(0, PersonalAccessToken::query()->where('tokenable_id', $target->id)->count());
    }

    public function test_cannot_deactivate_last_active_super_admin(): void // pragma: allowlist secret
    {
        [$user, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $staff = PlatformStaff::query()->where('user_id', $user->id)->first();

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$staff->id.'/deactivate') // pragma: allowlist secret
            ->assertUnprocessable();
    }

    public function test_staff_create_and_audit_are_atomic_when_audit_fails(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create();

        $this->mock(PlatformAuditRecorder::class, function ($mock): void {
            $mock->shouldReceive('recordStaffCreated')->andThrow(new RuntimeException('audit down'));
        });

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'email' => $target->email,
                'platform_role' => 'SUPPORT',
            ])
            ->assertStatus(500);

        $this->assertFalse(PlatformStaff::query()->where('user_id', $target->id)->exists());
    }

    public function test_staff_create_preserves_user_password_hash(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $target = User::factory()->create([
            'password' => Hash::make('keep-me'),
        ]);
        $hash = $target->password;

        $this->withHeaders($this->platformAdminHeaders($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'user_id' => $target->id,
                'platform_role' => 'SUPPORT',
            ])
            ->assertCreated();

        $this->assertSame($hash, $target->fresh()->password);
        $this->assertSame(1, PlatformAuditEvent::query()->where('action', 'platform_staff.created')->count());
    }
}
