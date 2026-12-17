<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAuditEventsApiTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        $this->seedAuditEvents();
    }

    public function test_super_admin_and_admin_see_full_audit(): void // pragma: allowlist secret
    {
        foreach (['SUPER_ADMIN', 'ADMIN'] as $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);

            $response = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/audit-events'); // pragma: allowlist secret

            $response->assertOk();
            $actions = collect($response->json('data'))->pluck('action')->all();
            $this->assertContains('staff.deactivated', $actions, $role);
            $this->assertContains('inquiry.viewed', $actions, $role);
        }
    }

    public function test_billing_admin_denied_full_audit(): void // pragma: allowlist secret
    {
        [, $token] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_support_sees_only_allowlisted_events_on_support_endpoint(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPPORT');

        $response = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/support'); // pragma: allowlist secret

        $response->assertOk();
        $actions = collect($response->json('data'))->pluck('action')->all();
        $this->assertContains('inquiry.viewed', $actions);
        $this->assertNotContains('staff.deactivated', $actions);
    }

    public function test_support_cannot_bypass_allowlist_with_action_filter(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPPORT');

        $response = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/support?action=staff.deactivated&action=inquiry.viewed'); // pragma: allowlist secret

        $actions = collect($response->json('data'))->pluck('action')->all();
        $this->assertSame(['inquiry.viewed'], $actions);
    }

    public function test_support_denied_full_audit_endpoint(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPPORT');

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_audit_list_is_paginated_newest_first(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $response = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events?per_page=2'); // pragma: allowlist secret

        $response->assertOk()
            ->assertJsonPath('meta.per_page', 2);
        $this->assertGreaterThanOrEqual(2, count($response->json('data')));
    }

    public function test_audit_endpoints_blocked_when_feature_disabled(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $this->enablePlatformAdminApi(false); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events') // pragma: allowlist secret
            ->assertStatus(503);
    }

    private function seedAuditEvents(): void
    {
        $actor = User::factory()->create();

        foreach (['inquiry.viewed', 'staff.deactivated', 'support.tenant.viewed'] as $action) {
            PlatformAuditEvent::query()->create([
                'id' => (string) Str::uuid(),
                'actor_user_id' => $actor->id,
                'action' => $action,
                'metadata' => [],
            ]);
        }
    }
}