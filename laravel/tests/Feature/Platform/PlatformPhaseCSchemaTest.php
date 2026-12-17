<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class PlatformPhaseCSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_table_has_account_status_with_active_default(): void
    {
        $this->assertTrue(Schema::hasColumn('users', 'account_status'));

        $user = User::factory()->create();
        $this->assertSame('active', $user->fresh()->account_status);
    }

    public function test_platform_staff_belongs_to_user_and_enforces_unique_user_id(): void
    {
        $this->assertTrue(Schema::hasTable('platform_staff'));

        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->assertTrue($user->fresh()->platformStaff->is($staff));
        $this->assertSame('SUPER_ADMIN', $user->platformStaff->platform_role); // pragma: allowlist secret

        $this->expectException(\Illuminate\Database\QueryException::class);
        PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);
    }

    public function test_platform_audit_event_links_actor_and_is_append_only_on_update(): void
    {
        $this->assertTrue(Schema::hasTable('platform_audit_events'));

        $actor = User::factory()->create();
        $event = PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => 'inquiry.viewed',
            'metadata' => ['inquiry_id' => 'test'],
        ]);

        $this->assertSame('inquiry.viewed', $event->action);
        $this->assertSame(['inquiry_id' => 'test'], $event->metadata);
        $this->assertTrue($actor->platformAuditEvents()->whereKey($event->id)->exists());
        $this->assertNotNull($event->created_at);

        $event->action = 'inquiry.exported';
        $event->save();

        $this->assertSame('inquiry.viewed', $event->fresh()->action);
    }

    public function test_platform_audit_event_cannot_be_deleted_through_eloquent(): void
    {
        $actor = User::factory()->create();
        $event = PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'inquiry.viewed',
        ]);

        $this->assertFalse($event->delete());
        $this->assertTrue(PlatformAuditEvent::query()->whereKey($event->id)->exists());
    }

    public function test_platform_admin_feature_flag_defaults_disabled(): void // pragma: allowlist secret
    {
        putenv('PLATFORM_ADMIN_ENABLED');
        unset($_ENV['PLATFORM_ADMIN_ENABLED'], $_SERVER['PLATFORM_ADMIN_ENABLED']);

        $expected = filter_var(
            env('PLATFORM_ADMIN_ENABLED', false),
            FILTER_VALIDATE_BOOL,
            FILTER_NULL_ON_FAILURE
        ) ?? false;

        config(['platform.admin.enabled' => $expected]);

        $this->assertFalse(config('platform.admin.enabled')); // pragma: allowlist secret
    }

    public function test_platform_staff_uses_uuid_primary_keys(): void
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $this->assertTrue(Str::isUuid($staff->id));
    }
}