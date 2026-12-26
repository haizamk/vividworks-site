<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformPermission;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformStaffGranularPermissionsTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_super_admin_can_list_search_filter_sort_and_view_detail(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $ahmad = User::factory()->create(['name' => 'Ahmad Razif', 'email' => 'ahmad.razif@gosme.my']);
        $ahmadStaff = PlatformStaff::query()->create([
            'user_id' => $ahmad->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $zara = User::factory()->create(['name' => 'Zara Iman', 'email' => 'zara.iman@gosme.my']);
        PlatformStaff::query()->create([
            'user_id' => $zara->id,
            'platform_role' => 'BILLING_ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff?q=ahmad') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Ahmad Razif')
            ->assertJsonPath('meta.summary.total', 3)
            ->assertJsonPath('meta.summary.active', 2)
            ->assertJsonPath('meta.summary.inactive', 1)
            ->assertJsonPath('meta.summary.super_admins', 1);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff?status=inactive&role=BILLING_ADMIN') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'zara.iman@gosme.my');

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff?sort=name_asc') // pragma: allowlist secret
            ->assertOk();

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff/'.$ahmadStaff->id) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.id', $ahmadStaff->id)
            ->assertJsonPath('data.name', 'Ahmad Razif')
            ->assertJsonStructure([
                'data' => [
                    'effective_permissions',
                    'role_default_permissions',
                    'recent_activity',
                ],
            ]);
    }

    public function test_super_admin_can_create_and_update_admin_profile_and_audit_it(): void
    {
        [$superUser, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $createdId = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff', [ // pragma: allowlist secret
                'name' => 'Farah Nadiah',
                'email' => 'farah.nadiah@gosme.my',
                'password' => 'StrongPass123!',
                'platform_role' => 'SUPPORT',
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Farah Nadiah')
            ->assertJsonPath('data.platform_role', 'SUPPORT')
            ->json('data.id');

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$createdId, [ // pragma: allowlist secret
                'name' => 'Farah Nadiah Binti Ali',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Farah Nadiah Binti Ali');

        $event = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.updated')
            ->where('target_id', $createdId)
            ->first();
        $this->assertNotNull($event);
        $this->assertSame($superUser->id, $event->actor_user_id);
        $this->assertArrayNotHasKey('password', $event->metadata ?? []);
        $this->assertArrayNotHasKey('token', $event->metadata ?? []);
    }

    public function test_super_admin_can_grant_and_revoke_individual_permissions_and_api_enforces_immediately(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$supportUser, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $supportStaff = PlatformStaff::query()->where('user_id', $supportUser->id)->firstOrFail();

        // Initially SUPPORT cannot view promotions
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/promotions') // pragma: allowlist secret
            ->assertForbidden();

        $unauthorizedEvent = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.unauthorized_attempt')
            ->where('actor_user_id', $supportUser->id)
            ->where('metadata->permission', 'promotions.view')
            ->first();
        $this->assertNotNull($unauthorizedEvent);

        // Grant promotions.view individually to SUPPORT
        $grantedSet = array_values(array_unique(array_merge(
            array_map(static fn (PlatformPermission $p): string => $p->value, \App\Support\Platform\PlatformRole::Support->permissions()),
            ['promotions.view'],
        )));

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$supportStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => $grantedSet,
            ])
            ->assertOk()
            ->assertJsonPath('data.has_custom_permissions', true);

        // Immediate enforcement on next API request
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/promotions') // pragma: allowlist secret
            ->assertOk();

        // Audit record exists with granted list and zero sensitive keys
        $grantAudit = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.permissions_updated')
            ->where('target_id', $supportStaff->id)
            ->latest('created_at')
            ->first();
        $this->assertNotNull($grantAudit);
        $this->assertContains('promotions.view', $grantAudit->metadata['granted'] ?? []);
        $this->assertArrayNotHasKey('password', $grantAudit->metadata ?? []);
        $this->assertArrayNotHasKey('token', $grantAudit->metadata ?? []);

        // Revoke both promotions.view and inquiries.view
        $revokedSet = array_values(array_diff($grantedSet, ['promotions.view', 'inquiries.view']));
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$supportStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => $revokedSet,
            ])
            ->assertOk();

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/promotions') // pragma: allowlist secret
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/inquiries') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_individual_permissions_persist_across_fresh_login_session(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $supportUser = User::factory()->create([
            'name' => 'Login Persist Admin',
            'email' => 'persist.admin@gosme.my',
            'password' => Hash::make('PersistPass123!'),
            'email_verified_at' => now(),
            'account_status' => 'active',
        ]);
        $supportStaff = PlatformStaff::query()->create([
            'user_id' => $supportUser->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$supportStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => ['tickets.view', 'accounting.view'],
            ])
            ->assertOk();

        $loginToken = $this->postJson('/api/platform/admin/login', [ // pragma: allowlist secret
            'email' => 'persist.admin@gosme.my',
            'password' => 'PersistPass123!',
            'device_name' => 'test-device',
        ])->assertOk()->json('token');

        $mePerms = $this->withHeaders($this->platformAdminHeadersForRequest($loginToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/me') // pragma: allowlist secret
            ->assertOk()
            ->json('permissions');

        sort($mePerms);
        $this->assertSame(['accounting.view', 'tickets.view'], $mePerms);

        $this->withHeaders($this->platformAdminHeadersForRequest($loginToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/accounting/summary') // pragma: allowlist secret
            ->assertOk();

        $this->withHeaders($this->platformAdminHeadersForRequest($loginToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/users') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_super_admin_cannot_be_deleted_deactivated_demoted_or_have_permissions_removed(): void
    {
        [$firstSuper, $firstSuperToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $firstSuperStaff = PlatformStaff::query()->where('user_id', $firstSuper->id)->firstOrFail();

        [$secondSuper, $secondSuperToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $secondSuperStaff = PlatformStaff::query()->where('user_id', $secondSuper->id)->firstOrFail();

        // Last active super admin check via unit-isolated single SA: create designated check on second
        // Delete protected Super Admin -> 403 + audit
        $this->withHeaders($this->platformAdminHeadersForRequest($firstSuperToken)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/staff/'.$secondSuperStaff->id) // pragma: allowlist secret
            ->assertForbidden();

        // Deactivate another Super Admin -> 403 + audit (even when two exist)
        $this->withHeaders($this->platformAdminHeadersForRequest($firstSuperToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$secondSuperStaff->id.'/deactivate') // pragma: allowlist secret
            ->assertForbidden();

        // Demote another Super Admin -> 403 + audit
        $this->withHeaders($this->platformAdminHeadersForRequest($firstSuperToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$secondSuperStaff->id, [ // pragma: allowlist secret
                'platform_role' => 'ADMIN', // pragma: allowlist secret
            ])
            ->assertForbidden();

        // Modify Super Admin permissions -> 403 + audit
        $this->withHeaders($this->platformAdminHeadersForRequest($firstSuperToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$secondSuperStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => ['users.view'],
            ])
            ->assertForbidden();

        $this->assertSame('active', $secondSuperStaff->fresh()->status);
        $this->assertSame('SUPER_ADMIN', $secondSuperStaff->fresh()->platform_role); // pragma: allowlist secret
        $this->assertNull($secondSuperStaff->fresh()->permissions_override);

        // Self-demote still blocked (422)
        $this->withHeaders($this->platformAdminHeadersForRequest($firstSuperToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$firstSuperStaff->id, [ // pragma: allowlist secret
                'platform_role' => 'ADMIN', // pragma: allowlist secret
            ])
            ->assertUnprocessable();

        $blockedCount = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.protected_super_admin_blocked')
            ->where('actor_user_id', $firstSuper->id)
            ->count();
        $this->assertSame(4, $blockedCount);
    }

    public function test_ordinary_admin_cannot_promote_self_or_modify_super_admin_permissions(): void
    {
        [$superUser] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $superStaff = PlatformStaff::query()->where('user_id', $superUser->id)->firstOrFail();

        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $adminStaff = PlatformStaff::query()->where('user_id', $adminUser->id)->firstOrFail();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$adminStaff->id, [ // pragma: allowlist secret
                'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            ])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$superStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => ['users.view'],
            ])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/staff/'.$superStaff->id) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('ADMIN', $adminStaff->fresh()->platform_role); // pragma: allowlist secret
        $this->assertSame('SUPER_ADMIN', $superStaff->fresh()->platform_role); // pragma: allowlist secret
    }

    public function test_designated_bootstrap_super_admin_permissions_cannot_be_modified(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $designated = User::factory()->create([
            'email' => PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL,
            'email_verified_at' => now(),
            'account_status' => 'active',
        ]);
        $designatedStaff = PlatformStaff::query()->create([
            'user_id' => $designated->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$designatedStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => ['tickets.view'],
            ])
            ->assertForbidden();

        // Effective permissions still return all permissions for designated bootstrap SA
        $mePerms = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/staff/'.$designatedStaff->id) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.is_protected_super_admin', true)
            ->json('data.effective_permissions');

        $this->assertCount(count(PlatformPermission::cases()), $mePerms);
    }

    public function test_reset_to_role_defaults_clears_custom_permissions_override(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$billingUser] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        $billingStaff = PlatformStaff::query()->where('user_id', $billingUser->id)->firstOrFail();

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$billingStaff->id.'/permissions', [ // pragma: allowlist secret
                'permissions' => ['accounting.view'],
            ])
            ->assertOk()
            ->assertJsonPath('data.has_custom_permissions', true);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/staff/'.$billingStaff->id.'/permissions', [ // pragma: allowlist secret
                'reset_to_role_defaults' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.has_custom_permissions', false)
            ->assertJsonPath('data.permissions_override', null);
    }
}
