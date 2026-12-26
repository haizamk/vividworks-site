<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Inquiry;
use App\Models\PlatformAuditEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminInquiriesTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        config(['services.admin.token' => 'test-[REDACTED]-token']);
    }

    protected function tearDown(): void
    {
        $this->enablePlatformAdminApi(false); // pragma: allowlist secret
        parent::tearDown();
    }

    private function seedInquiry(string $id = 'inq-1'): Inquiry
    {
        return Inquiry::query()->create([
            'id' => $id,
            'name' => 'Aina',
            'email' => 'aina@example.com',
            'business' => 'Kedai',
            'plan' => 'free',
            'message' => 'Hello from contact form message here.',
            'created_at' => now(),
        ]);
    }

    public function test_super_admin_can_list_and_view_inquiries(): void // pragma: allowlist secret
    {
        $inquiry = $this->seedInquiry();
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.0.id', $inquiry->id)
            ->assertJsonStructure(['data', 'meta' => ['current_page', 'last_page', 'per_page', 'total']]);

        $this->getJson('/api/platform/admin/inquiries/'.$inquiry->id, $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.email', 'aina@example.com');

        $event = PlatformAuditEvent::query()
            ->where('action', 'inquiry.viewed')
            ->where('target_type', 'inquiry')
            ->latest('created_at')
            ->firstOrFail();

        $this->assertNull($event->target_id);
        $this->assertSame($inquiry->id, $event->metadata['inquiry_id'] ?? null);
    }

    public function test_viewing_inquiry_with_uuid_id_populates_audit_target_id_and_metadata(): void
    {
        $uuid = (string) Str::uuid();
        $this->seedInquiry($uuid);
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries/'.$uuid, $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.id', $uuid);

        $event = PlatformAuditEvent::query()
            ->where('action', 'inquiry.viewed')
            ->where('target_type', 'inquiry')
            ->where('target_id', $uuid)
            ->firstOrFail();

        $this->assertSame($uuid, (string) $event->target_id);
        $this->assertSame($uuid, $event->metadata['inquiry_id'] ?? null);
    }

    public function test_viewing_inquiry_with_non_uuid_id_does_not_fail_and_records_metadata_only(): void
    {
        $this->seedInquiry('inq-non-uuid-regression');
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries/inq-non-uuid-regression', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.id', 'inq-non-uuid-regression');

        $event = PlatformAuditEvent::query()
            ->where('action', 'inquiry.viewed')
            ->where('target_type', 'inquiry')
            ->latest('created_at')
            ->firstOrFail();

        $this->assertNull($event->target_id);
        $this->assertSame('inq-non-uuid-regression', $event->metadata['inquiry_id'] ?? null);
    }

    public function test_admin_can_list_inquiries(): void // pragma: allowlist secret
    {
        $this->seedInquiry();
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk();
    }

    public function test_support_can_list_but_not_export(): void
    {
        $this->seedInquiry();
        [, $token] = $this->createPlatformStaffUser('SUPPORT');

        $this->getJson('/api/platform/admin/inquiries', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk();

        $this->getJson('/api/platform/admin/inquiries/export', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_billing_admin_receives_403_on_inquiries(): void // pragma: allowlist secret
    {
        $this->seedInquiry();
        [, $token] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_admin_export_returns_csv_content_type_audit_and_body(): void // pragma: allowlist secret
    {
        $this->seedInquiry('csv-row');
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $response = $this->get('/api/platform/admin/inquiries/export', $this->platformAdminHeadersForRequest($token)); // pragma: allowlist secret
        $response->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment', (string) $response->headers->get('Content-Disposition'));
        $this->assertStringContainsString('id,name,email', $response->streamedContent());
        $this->assertStringContainsString('csv-row', $response->streamedContent());

        $this->assertDatabaseHas('platform_audit_events', [
            'action' => 'inquiry.exported',
        ]);
    }

    public function test_export_path_is_not_captured_by_inquiry_detail_route(): void
    {
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->get('/api/platform/admin/inquiries/export', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertOk();

        $this->assertDatabaseMissing('platform_audit_events', [
            'action' => 'inquiry.viewed',
        ]);
    }

    public function test_legacy_admin_token_list_unchanged(): void // pragma: allowlist secret
    {
        $inquiry = $this->seedInquiry('legacy-row');

        $this->getJson('/api/inquiries', ['Authorization' => 'Bearer test-[REDACTED]-token'])
            ->assertOk()
            ->assertJsonPath('inquiries.0.id', 'legacy-row')
            ->assertJsonPath('inquiries.0.createdAt', fn ($v) => is_string($v));
    }

    public function test_legacy_invalid_token_rejected(): void
    {
        $this->getJson('/api/inquiries', ['Authorization' => 'Bearer wrong'])
            ->assertUnauthorized();
    }

    public function test_platform_and_legacy_share_same_inquiry_fields(): void
    {
        $inquiry = $this->seedInquiry('shared-1');
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $legacy = $this->getJson('/api/inquiries', ['Authorization' => 'Bearer test-[REDACTED]-token'])
            ->json('inquiries.0');

        $platform = $this->getJson('/api/platform/admin/inquiries/shared-1', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->json('data');

        $this->assertSame($legacy['id'], $platform['id']);
        $this->assertSame($legacy['email'], $platform['email']);
        $this->assertSame($legacy['plan'], $platform['plan']);
    }

    public function test_feature_flag_disabled_blocks_platform_inquiries(): void
    {
        $this->enablePlatformAdminApi(false); // pragma: allowlist secret
        [, $token] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->getJson('/api/platform/admin/inquiries', $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertStatus(503);
    }

    public function test_unauthenticated_platform_inquiry_request_is_rejected(): void
    {
        $this->getJson('/api/platform/admin/inquiries')->assertUnauthorized(); // pragma: allowlist secret
    }

    public function test_support_has_no_inquiry_mutation_routes(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPPORT');
        $this->patchJson('/api/platform/admin/inquiries/x', [], $this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->assertNotFound();
    }
}
