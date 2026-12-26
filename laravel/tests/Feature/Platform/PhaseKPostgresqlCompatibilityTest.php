<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PhaseKPostgresqlCompatibilityTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('PostgreSQL-specific compatibility tests require pgsql driver.');
        }

        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        config([
            'platform.enforce_rate_limits_in_testing' => false,
            'platform.token_ttl_minutes' => 720,
        ]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_d1_platform_audit_event_timestamp_tz_microsecond_roundtrip(): void
    {
        $this->assertSame('pgsql', DB::getDriverName());

        [$user] = $this->createPlatformStaffUser('ADMIN');
        $staff = $user->platformStaff()->firstOrFail();

        $fixed = Carbon::create(2026, 12, 26, 6, 30, 15, 'UTC')->microsecond(123456);
        Carbon::setTestNow($fixed);

        $event = app(PlatformAuditRecorder::class)->recordStaffLoginSucceeded(
            $user,
            $staff,
            'pg-d1-device',
            $fixed->copy()->addMinutes(720)->toIso8601String(),
        );

        $precisionRow = DB::selectOne(
            "SELECT datetime_precision FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'platform_audit_events' AND column_name = 'created_at'",
        );
        $this->assertNotNull($precisionRow);
        $this->assertSame(6, (int) $precisionRow->datetime_precision);

        $row = DB::selectOne(
            'SELECT pg_typeof(created_at)::text AS col_type, created_at::text AS raw_ts FROM platform_audit_events WHERE id = ?',
            [$event->id],
        );
        $this->assertNotNull($row);
        $this->assertSame('timestamp with time zone', $row->col_type);
        $this->assertStringContainsString('123456', (string) $row->raw_ts);

        $fresh = PlatformAuditEvent::query()->findOrFail($event->id);
        $this->assertInstanceOf(Carbon::class, $fresh->created_at);
        $this->assertSame(0, $fresh->created_at->utcOffset());
        $this->assertSame($fixed->toIso8601String(), $fresh->created_at->utc()->toIso8601String());
        $this->assertSame(123456, $fresh->created_at->microsecond);
    }

    public function test_d2_platform_audit_event_native_uuid_target_id_and_invalid_uuid_rejection(): void
    {
        $this->assertSame('pgsql', DB::getDriverName());

        [$user] = $this->createPlatformStaffUser('SUPPORT');
        $staff = $user->platformStaff()->firstOrFail();
        $recorder = app(PlatformAuditRecorder::class);

        // Valid native UUID binding & retrieval.
        $validEvent = $recorder->recordStaffLoginSucceeded($user, $staff, 'pg-d2-device');
        $typeRow = DB::selectOne(
            'SELECT pg_typeof(target_id)::text AS col_type FROM platform_audit_events WHERE id = ?',
            [$validEvent->id],
        );
        $this->assertNotNull($typeRow);
        $this->assertSame('uuid', $typeRow->col_type);

        $queried = PlatformAuditEvent::query()
            ->where('target_id', $staff->id)
            ->whereKey($validEvent->id)
            ->firstOrFail();
        $this->assertSame((string) $staff->id, (string) $queried->target_id);
        $this->assertTrue(Str::isUuid((string) $queried->target_id));

        // Null target_id handling.
        $nullEvent = $recorder->recordStaffLogout($user, null, 'pg-d2-null-device');
        $freshNull = PlatformAuditEvent::query()->findOrFail($nullEvent->id);
        $this->assertNull($freshNull->target_id);

        // Invalid UUID must fail with PostgreSQL SQLSTATE 22P02 inside a savepoint.
        $caughtCode = null;
        try {
            DB::transaction(static function () use ($user): void {
                PlatformAuditEvent::query()->create([
                    'actor_user_id' => $user->id,
                    'action' => 'platform_auth.login_succeeded',
                    'target_type' => 'platform_staff',
                    'target_id' => 'not-a-valid-uuid',
                    'metadata' => [],
                ]);
            });
        } catch (QueryException $e) {
            $caughtCode = (string) $e->getCode();
        }
        $this->assertSame('22P02', $caughtCode);
    }

    public function test_d3_sanctum_token_expires_at_utc_roundtrip_and_legacy_null_token(): void
    {
        $this->assertSame('pgsql', DB::getDriverName());

        $baseNow = Carbon::create(2026, 12, 26, 7, 0, 0, 'UTC');
        Carbon::setTestNow($baseNow);

        [$user, $legacyNullToken] = $this->createPlatformStaffUser('ADMIN', [
            'password' => Hash::make('pg-d3-password'),
        ]);
        $legacyModel = PersonalAccessToken::findToken($legacyNullToken);
        $this->assertNotNull($legacyModel);
        $this->assertNull($legacyModel->expires_at);

        $login = $this->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'pg-d3-password',
            'device_name' => 'pg-d3-console',
        ])->assertOk();

        $freshToken = (string) $login->json('token');
        $tokenModel = PersonalAccessToken::findToken($freshToken);
        $this->assertNotNull($tokenModel);

        $row = DB::selectOne(
            'SELECT pg_typeof(expires_at)::text AS col_type, extract(epoch from expires_at)::bigint AS epoch_sec FROM personal_access_tokens WHERE id = ?',
            [$tokenModel->id],
        );
        $this->assertNotNull($row);
        $this->assertSame('timestamp with time zone', $row->col_type);
        $expectedEpoch = $baseNow->copy()->addMinutes(720)->getTimestamp();
        $this->assertLessThanOrEqual(5, abs((int) $row->epoch_sec - $expectedEpoch));

        // Valid before expiry.
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($freshToken))
            ->assertOk();

        // Expired after 721 minutes; legacy null-expiry token remains valid.
        Carbon::setTestNow($baseNow->copy()->addMinutes(721));
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($freshToken))
            ->assertUnauthorized();
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($legacyNullToken))
            ->assertOk();
    }

    public function test_audit_recorder_never_sends_non_uuid_to_target_id_and_project_mutations_use_uuid_pk(): void
    {
        $this->assertSame('pgsql', DB::getDriverName());

        [$user] = $this->createPlatformStaffUser('ADMIN');
        $recorder = app(PlatformAuditRecorder::class);

        $tenant = Tenant::create([
            'slug' => 'pg-audit-'.Str::lower(Str::random(6)),
            'name' => 'PG Audit Tenant',
            'status' => 'active',
        ]);
        $project = Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_pg_regression',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'PG Regression Site',
        ]);

        $created = $recorder->recordProjectCreated($user, $project);
        $updated = $recorder->recordProjectUpdated($user, $project, ['display_name' => 'Renamed']);
        $deleted = $recorder->recordProjectDeleted($user, $project);
        $viewed = $recorder->recordSupportProjectViewed($user, (string) $project->getKey(), $project->project_id, $project->tenant_id);

        foreach ([$created, $updated, $deleted, $viewed] as $event) {
            $fresh = PlatformAuditEvent::query()->findOrFail($event->id);
            $this->assertSame((string) $project->getKey(), (string) $fresh->target_id);
            $this->assertTrue(Str::isUuid((string) $fresh->target_id));
            $this->assertSame('site_pg_regression', $fresh->metadata['project_id'] ?? null);
            $this->assertSame((string) $tenant->id, $fresh->metadata['tenant_id'] ?? null);
        }

        // Direct non-UUID string IDs must not trigger PostgreSQL SQLSTATE 22P02.
        $inquiryEvent = $recorder->recordInquiryViewed($user, 'inq-non-uuid', 'free');
        $freshInquiry = PlatformAuditEvent::query()->findOrFail($inquiryEvent->id);
        $this->assertNull($freshInquiry->target_id);
        $this->assertSame('inq-non-uuid', $freshInquiry->metadata['inquiry_id'] ?? null);
        $this->assertSame('free', $freshInquiry->metadata['plan'] ?? null);

        $slugEvent = $recorder->recordSupportProjectViewed($user, 'non-uuid-project-slug');
        $freshSlug = PlatformAuditEvent::query()->findOrFail($slugEvent->id);
        $this->assertNull($freshSlug->target_id);
        $this->assertSame('non-uuid-project-slug', $freshSlug->metadata['project_id'] ?? null);
    }
}
