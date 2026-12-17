<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin; // pragma: allowlist secret
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

class PlatformBootstrapSuperAdminCommandTest extends TestCase // pragma: allowlist secret
{
    use RefreshDatabase;

    private const DESIGNATED_EMAIL = PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL; // pragma: allowlist secret

    public function test_dry_run_succeeds_without_writes(): void
    {
        $user = $this->createDesignatedUser();
        $passwordHash = $user->password;
        $tenant = Tenant::create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => 'Bootstrap tenant',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertSame(0, $exit);
        $output = Artisan::output();
        $this->assertStringContainsString('Dry-run: no database records were changed.', $output);
        $this->assertStringContainsString('would_create_audit_action=platform_staff.created', $output);
        $this->assertSame(0, PlatformStaff::query()->count());
        $this->assertSame(0, PlatformAuditEvent::query()->count());
        $this->assertTrue($user->fresh()->platformStaff()->doesntExist());
        $this->assertSame($passwordHash, $user->fresh()->password);
        $this->assertSame(1, TenantMembership::query()->where('user_id', $user->id)->count());
    }

    public function test_fails_when_designated_user_missing(): void
    {
        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('Designated user does not exist.', Artisan::output());
    }

    public function test_fails_for_wrong_email(): void
    {
        User::factory()->create(['email' => 'other@example.com']);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => 'other@example.com',
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('not the designated bootstrap identity', Artisan::output());
        $this->assertSame(0, PlatformStaff::query()->count());
    }

    public function test_fails_for_unverified_email(): void
    {
        $this->createDesignatedUser(['email_verified_at' => null]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('email is not verified', Artisan::output());
    }

    public function test_fails_for_suspended_user(): void
    {
        $this->createDesignatedUser(['account_status' => 'suspended']);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('account_status is not active', Artisan::output());
    }

    public function test_fails_when_user_already_has_active_staff(): void
    {
        $user = $this->createDesignatedUser();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('already has a platform_staff', Artisan::output());
    }

    public function test_fails_when_user_already_has_inactive_staff(): void
    {
        $user = $this->createDesignatedUser();
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'inactive',
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('already has a platform_staff', Artisan::output());
    }

    public function test_fails_when_another_active_super_admin_exists(): void // pragma: allowlist secret
    {
        $this->createDesignatedUser();
        $other = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $other->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('active SUPER_ADMIN', Artisan::output()); // pragma: allowlist secret
    }

    public function test_fails_when_platform_staff_table_missing(): void
    {
        $this->createDesignatedUser();
        Schema::drop('platform_staff');

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
            '--dry-run' => true,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertStringContainsString('platform_staff', Artisan::output());
    }

    public function test_execution_creates_staff_and_audit_atomically(): void
    {
        $user = $this->createDesignatedUser();
        $passwordHash = $user->password;
        $verifiedAt = $user->email_verified_at?->toIso8601String();
        $tenant = Tenant::create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => 'Owner',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
        ]);

        $this->assertSame(0, $exit);
        $this->assertSame(1, PlatformStaff::query()->count());
        $staff = PlatformStaff::query()->where('user_id', $user->id)->first();
        $this->assertNotNull($staff);
        $this->assertSame('SUPER_ADMIN', $staff->platform_role); // pragma: allowlist secret
        $this->assertSame('active', $staff->status);
        $this->assertNull($staff->created_by_user_id);

        $this->assertSame(1, PlatformAuditEvent::query()->count());
        $audit = PlatformAuditEvent::query()->first();
        $this->assertSame('platform_staff.created', $audit->action);
        $this->assertSame('platform_staff', $audit->target_type);
        $this->assertSame($staff->id, $audit->target_id);
        $this->assertSame($user->id, $audit->actor_user_id);
        $this->assertTrue($audit->metadata['bootstrap'] ?? false);

        $fresh = $user->fresh();
        $this->assertSame($passwordHash, $fresh->password);
        $this->assertSame($verifiedAt, $fresh->email_verified_at?->toIso8601String());
        $this->assertSame(1, TenantMembership::query()->where('user_id', $user->id)->count());
    }

    public function test_audit_failure_rolls_back_staff_insert(): void
    {
        $this->createDesignatedUser();

        $this->mock(PlatformAuditRecorder::class, function ($mock): void {
            $mock->shouldReceive('recordBootstrapStaffCreated')
                ->once()
                ->andThrow(new RuntimeException('audit write failed'));
        });

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertSame(0, PlatformStaff::query()->count());
        $this->assertSame(0, PlatformAuditEvent::query()->count());
    }

    public function test_repeated_execution_does_not_create_duplicates(): void
    {
        $this->createDesignatedUser();

        $this->assertSame(0, Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
        ]));
        $this->assertSame(1, PlatformStaff::query()->count());

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertSame(1, PlatformStaff::query()->count());
        $this->assertSame(1, PlatformAuditEvent::query()->count());
    }

    public function test_rechecks_preconditions_inside_transaction_after_lock(): void
    {
        $user = $this->createDesignatedUser();
        $other = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $other->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $exit = Artisan::call('gosme:platform-bootstrap-super-admin', [ // pragma: allowlist secret
            '--email' => self::DESIGNATED_EMAIL,
        ]);

        $this->assertNotSame(0, $exit);
        $this->assertFalse($user->fresh()->platformStaff()->exists());
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function createDesignatedUser(array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'email' => self::DESIGNATED_EMAIL,
            'email_verified_at' => now(),
            'account_status' => 'active',
            'password' => Hash::make('bootstrap-test-password'),
        ], $overrides));
    }
}
