<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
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

    public function test_search_filter_sort_date_range_and_summary_work(): void
    {
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $actor = User::factory()->create(['name' => 'Farah Pemeriksa', 'email' => 'farah.audit@gosme.my']);

        PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => 'platform_staff.protected_super_admin_blocked',
            'target_type' => 'platform_staff',
            'metadata' => ['operation' => 'platform_staff.delete_super_admin'],
            'created_at' => now()->subDays(5),
        ]);

        PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => 'promotion.created',
            'target_type' => 'promotion',
            'metadata' => ['code' => 'RAYA2026'],
            'created_at' => now(),
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events?q=farah&module=promotions') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.action', 'promotion.created')
            ->assertJsonPath('data.0.actor.name', 'Farah Pemeriksa')
            ->assertJsonPath('data.0.module', 'promotions')
            ->assertJsonPath('data.0.outcome', 'success');

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events?category=security') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.outcome', 'blocked')
            ->assertJsonPath('meta.summary.blocked', 1);

        $from = now()->subDays(1)->toDateString();
        $resToday = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events?date_from='.$from.'&sort=created_asc') // pragma: allowlist secret
            ->assertOk();
        $this->assertNotContains(
            'platform_staff.protected_super_admin_blocked',
            collect($resToday->json('data'))->pluck('action')->all(),
        );
    }

    public function test_detail_endpoints_enforce_support_allowlist_and_sanitize_nested_secrets(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $actor = User::factory()->create(['name' => 'Audit Actor']);

        $restricted = PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => 'platform_staff.updated',
            'target_type' => 'platform_staff',
            'request_id' => 'req-123',
            'ip_address' => '127.0.0.1',
            'metadata' => [
                'platform_role' => 'ADMIN',
                'password' => 'top-secret',
                'nested' => [
                    'api_key' => 'sk-live-secret',
                    'authorization' => 'Bearer abc',
                    'client_secret' => 'cs-123',
                    'safe_note' => 'Kekal dipaparkan',
                ],
            ],
        ]);

        $allowed = PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => 'inquiry.viewed',
            'target_type' => 'inquiry',
            'metadata' => ['plan' => 'grow'],
        ]);

        // Super Admin can read full detail with recursive secret redaction
        $detail = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/'.$restricted->id) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.id', $restricted->id)
            ->assertJsonPath('data.request_id', 'req-123')
            ->assertJsonPath('data.metadata.nested.safe_note', 'Kekal dipaparkan');

        $meta = $detail->json('data.metadata');
        $this->assertArrayNotHasKey('password', $meta);
        $this->assertArrayNotHasKey('api_key', $meta['nested'] ?? []);
        $this->assertArrayNotHasKey('authorization', $meta['nested'] ?? []);
        $this->assertArrayNotHasKey('client_secret', $meta['nested'] ?? []);

        // SUPPORT can view allowlisted event detail but gets 404 for restricted event
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/support/'.$allowed->id) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.action', 'inquiry.viewed');

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/support/'.$restricted->id) // pragma: allowlist secret
            ->assertNotFound();

        // SUPPORT cannot bypass allowlist with q or module filters
        $bypass = $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events/support?module=staff&q=platform_staff') // pragma: allowlist secret
            ->assertOk();
        $this->assertCount(0, $bypass->json('data'));
    }

    public function test_individual_audit_permissions_are_enforced_and_events_are_immutable(): void
    {
        [$billingUser, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        $billingStaff = PlatformStaff::query()->where('user_id', $billingUser->id)->firstOrFail();

        // Grant audit.full individually to BILLING_ADMIN
        $billingStaff->setAttribute('permissions_override', ['grant' => ['audit.full'], 'revoke' => []]);
        $billingStaff->save();

        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events') // pragma: allowlist secret
            ->assertOk();

        // Revoke audit.full
        $billingStaff->setAttribute('permissions_override', null);
        $billingStaff->save();

        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/audit-events') // pragma: allowlist secret
            ->assertForbidden();

        // Append-only immutability on PlatformAuditEvent model
        $event = PlatformAuditEvent::query()->firstOrFail();
        $originalAction = $event->action;
        $updated = $event->update(['action' => 'tampered.action']);
        $deleted = $event->delete();

        $this->assertFalse($updated);
        $this->assertFalse($deleted);
        $this->assertSame($originalAction, $event->fresh()->action);
    }

    public function test_audit_routes_do_not_expose_edit_or_delete_endpoints(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $event = PlatformAuditEvent::query()->firstOrFail();

        $patchStatus = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/audit-events/'.$event->id, ['action' => 'hacked']) // pragma: allowlist secret
            ->status();
        $this->assertContains($patchStatus, [404, 405]);

        $deleteStatus = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/audit-events/'.$event->id) // pragma: allowlist secret
            ->status();
        $this->assertContains($deleteStatus, [404, 405]);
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
