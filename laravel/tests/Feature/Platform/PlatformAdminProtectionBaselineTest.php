<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Promotion;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformStaffService;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\PersonalAccessToken;
use RuntimeException;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminProtectionBaselineTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_ordinary_admin_cannot_suspend_active_super_admin_and_audit_is_recorded(): void
    {
        [$superAdmin] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->assertGreaterThan(0, PersonalAccessToken::query()->where('tokenable_id', $superAdmin->id)->count());

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$superAdmin->id.'/suspend', ['reason' => 'attempt']) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('active', $superAdmin->fresh()->account_status);
        $this->assertGreaterThan(0, PersonalAccessToken::query()->where('tokenable_id', $superAdmin->id)->count());

        $event = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.protected_super_admin_blocked')
            ->first();
        $this->assertNotNull($event);
        $this->assertSame($adminUser->id, $event->actor_user_id);
        $this->assertSame('user', $event->target_type);
        $this->assertSame($superAdmin->id, $event->target_id);
        $this->assertSame('customer.user.suspend', $event->metadata['operation'] ?? null);
        $this->assertArrayNotHasKey('password', $event->metadata ?? []);
        $this->assertArrayNotHasKey('token', $event->metadata ?? []);
        $this->assertArrayNotHasKey('secret', $event->metadata ?? []);
        $this->assertArrayNotHasKey('authorization', $event->metadata ?? []);
    }

    public function test_ordinary_admin_cannot_suspend_or_edit_inactive_super_admin(): void
    {
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $inactiveSuper = User::factory()->create([
            'name' => 'Original Inactive SA',
            'account_status' => 'active',
            'email_verified_at' => now(),
        ]);
        PlatformStaff::query()->create([
            'user_id' => $inactiveSuper->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);
        $inactiveSuper->createToken(app(PlatformStaffTokenService::class)->tokenName('sa-inactive'));

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$inactiveSuper->id.'/suspend') // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('active', $inactiveSuper->fresh()->account_status);
        $this->assertGreaterThan(0, PersonalAccessToken::query()->where('tokenable_id', $inactiveSuper->id)->count());

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/users/'.$inactiveSuper->id, ['name' => 'Tampered Name']) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('Original Inactive SA', $inactiveSuper->fresh()->name);

        $events = PlatformAuditEvent::query()
            ->where('action', 'platform_staff.protected_super_admin_blocked')
            ->where('actor_user_id', $adminUser->id)
            ->where('target_id', $inactiveSuper->id)
            ->pluck('metadata')
            ->all();
        $operations = array_map(static fn ($m) => $m['operation'] ?? null, $events);
        $this->assertContains('customer.user.suspend', $operations);
        $this->assertContains('customer.user.update', $operations);
    }

    public function test_designated_bootstrap_super_admin_is_protected_regardless_of_staff_role_or_status(): void
    {
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $designated = User::factory()->create([
            'email' => PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL,
            'name' => 'Designated Owner',
            'account_status' => 'active',
            'email_verified_at' => now(),
            'password' => Hash::make('owner-test-password'),
        ]);

        // Case 1: no platform_staff record yet
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$designated->id.'/suspend') // pragma: allowlist secret
            ->assertForbidden();
        $this->assertSame('active', $designated->fresh()->account_status);

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/users/'.$designated->id, ['name' => 'Hacked']) // pragma: allowlist secret
            ->assertForbidden();
        $this->assertSame('Designated Owner', $designated->fresh()->name);

        // Case 2: non-SUPER_ADMIN inactive staff record
        $designatedStaff = PlatformStaff::query()->create([
            'user_id' => $designated->id,
            'platform_role' => 'SUPPORT',
            'status' => 'inactive',
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$designated->id.'/suspend') // pragma: allowlist secret
            ->assertForbidden();
        $this->assertSame('active', $designated->fresh()->account_status);

        // Case 3: designated user is active SUPER_ADMIN + second active SUPER_ADMIN exists
        $designatedStaff->update(['platform_role' => 'SUPER_ADMIN', 'status' => 'active']); // pragma: allowlist secret
        [$secondSuper, $secondSuperToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($secondSuperToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/staff/'.$designatedStaff->id, [ // pragma: allowlist secret
                'platform_role' => 'ADMIN', // pragma: allowlist secret
            ])
            ->assertForbidden();

        $this->assertSame('SUPER_ADMIN', $designatedStaff->fresh()->platform_role); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($secondSuperToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/staff/'.$designatedStaff->id.'/deactivate') // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('active', $designatedStaff->fresh()->status);

        $this->assertGreaterThanOrEqual(
            2,
            PlatformAuditEvent::query()
                ->where('action', 'platform_staff.protected_super_admin_blocked')
                ->where('actor_user_id', $secondSuper->id)
                ->count(),
        );
        $this->assertGreaterThanOrEqual(
            3,
            PlatformAuditEvent::query()
                ->where('action', 'platform_staff.protected_super_admin_blocked')
                ->where('actor_user_id', $adminUser->id)
                ->count(),
        );
    }

    public function test_ordinary_admin_cannot_mutate_or_promote_super_admin_via_staff_service(): void
    {
        $service = app(PlatformStaffService::class);
        [$adminUser] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $candidate = User::factory()->create(['email_verified_at' => now(), 'account_status' => 'active']);

        [$activeSuperUser] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $activeSuperStaff = PlatformStaff::query()->where('user_id', $activeSuperUser->id)->firstOrFail();

        $inactiveSuperUser = User::factory()->create(['email_verified_at' => now(), 'account_status' => 'active']);
        $inactiveSuperStaff = PlatformStaff::query()->create([
            'user_id' => $inactiveSuperUser->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);

        // 1. createStaff as SUPER_ADMIN
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $candidate): void {
            $service->createStaff($adminUser, [
                'user_id' => $candidate->id,
                'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            ]);
        });
        $this->assertFalse(PlatformStaff::query()->where('user_id', $candidate->id)->exists());

        // 2. updateStaff on active SUPER_ADMIN
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $activeSuperStaff): void {
            $service->updateStaff($adminUser, $activeSuperStaff, ['platform_role' => 'ADMIN']); // pragma: allowlist secret
        });
        $this->assertSame('SUPER_ADMIN', $activeSuperStaff->fresh()->platform_role); // pragma: allowlist secret

        // 3. updateStaff on inactive SUPER_ADMIN
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $inactiveSuperStaff): void {
            $service->updateStaff($adminUser, $inactiveSuperStaff, ['platform_role' => 'SUPPORT']);
        });
        $this->assertSame('SUPER_ADMIN', $inactiveSuperStaff->fresh()->platform_role); // pragma: allowlist secret

        // 4. deactivateStaff on active SUPER_ADMIN
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $activeSuperStaff): void {
            $service->deactivateStaff($adminUser, $activeSuperStaff);
        });
        $this->assertSame('active', $activeSuperStaff->fresh()->status);

        // 5. deactivateStaff on inactive SUPER_ADMIN
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $inactiveSuperStaff): void {
            $service->deactivateStaff($adminUser, $inactiveSuperStaff);
        });
        $this->assertSame('inactive', $inactiveSuperStaff->fresh()->status);

        // 6. promote ordinary staff to SUPER_ADMIN
        [$supportUser] = $this->createPlatformStaffUser('SUPPORT');
        $supportStaff = PlatformStaff::query()->where('user_id', $supportUser->id)->firstOrFail();
        $this->assertForbiddenHttpException(function () use ($service, $adminUser, $supportStaff): void {
            $service->updateStaff($adminUser, $supportStaff, ['platform_role' => 'SUPER_ADMIN']); // pragma: allowlist secret
        });
        $this->assertSame('SUPPORT', $supportStaff->fresh()->platform_role);

        $this->assertSame(
            6,
            PlatformAuditEvent::query()
                ->where('action', 'platform_staff.protected_super_admin_blocked')
                ->where('actor_user_id', $adminUser->id)
                ->count(),
        );
    }

    public function test_audit_recorder_failure_never_allows_protected_super_admin_suspension(): void
    {
        [$superAdmin] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $this->partialMock(PlatformAuditRecorder::class, function ($mock): void {
            $mock->shouldReceive('recordProtectedSuperAdminAttempt')
                ->once()
                ->andThrow(new RuntimeException('audit down'));
        });

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/users/'.$superAdmin->id.'/suspend') // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('active', $superAdmin->fresh()->account_status);
        $this->assertGreaterThan(0, PersonalAccessToken::query()->where('tokenable_id', $superAdmin->id)->count());
    }

    public function test_promotions_routes_enforce_permissions_across_all_methods_and_roles(): void
    {
        $promo = Promotion::query()->create([
            'code' => 'A1BASE',
            'label' => 'Baseline Promo',
            'discount_type' => 'percent',
            'discount_value' => 10,
            'currency' => 'MYR',
            'is_active' => true,
            'show_on_frontpage' => false,
        ]);

        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/promotions') // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/promotions', [ // pragma: allowlist secret
                'code' => 'NOPE1',
                'label' => 'Nope',
                'discount_type' => 'percent',
                'discount_value' => 15,
            ])
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/promotions/'.$promo->id, ['label' => 'Denied']) // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/promotions/'.$promo->id) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertDatabaseHas('promotions', ['id' => $promo->id, 'label' => 'Baseline Promo']);

        foreach (['SUPER_ADMIN', 'ADMIN', 'BILLING_ADMIN'] as $idx => $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/promotions') // pragma: allowlist secret
                ->assertOk();

            $created = $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->postJson('/api/platform/admin/promotions', [ // pragma: allowlist secret
                    'code' => 'OKROLE'.$idx,
                    'label' => 'Role '.$role,
                    'discount_type' => 'percent',
                    'discount_value' => 10,
                ])
                ->assertCreated()
                ->json('data.id');

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->patchJson('/api/platform/admin/promotions/'.$created, ['is_active' => false]) // pragma: allowlist secret
                ->assertOk();

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->deleteJson('/api/platform/admin/promotions/'.$created) // pragma: allowlist secret
                ->assertOk();
        }
    }

    public function test_accounting_summary_route_enforces_permission_across_roles(): void
    {
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/accounting/summary') // pragma: allowlist secret
            ->assertForbidden();

        foreach (['SUPER_ADMIN', 'ADMIN', 'BILLING_ADMIN'] as $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);
            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/accounting/summary') // pragma: allowlist secret
                ->assertOk();
        }
    }

    public function test_support_tickets_routes_enforce_permissions_across_all_methods_and_roles(): void
    {
        Mail::fake();

        $customer = User::factory()->create(['email_verified_at' => now()]);
        $ticket = SupportTicket::query()->create([
            'ticket_code' => 'GSM-A101',
            'user_id' => $customer->id,
            'customer_email' => $customer->email,
            'subject' => 'Ujian RBAC Tiket',
            'status' => 'open',
            'priority' => 'normal',
        ]);

        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/tickets') // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/tickets/'.$ticket->id) // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/tickets/'.$ticket->id.'/reply', ['message' => 'Denied reply']) // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/tickets/'.$ticket->id.'/status', ['status' => 'closed']) // pragma: allowlist secret
            ->assertForbidden();

        $this->assertSame('open', $ticket->fresh()->status);

        foreach (['SUPER_ADMIN', 'ADMIN', 'SUPPORT'] as $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/tickets') // pragma: allowlist secret
                ->assertOk();

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/tickets/'.$ticket->id) // pragma: allowlist secret
                ->assertOk();

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->postJson('/api/platform/admin/tickets/'.$ticket->id.'/reply', ['message' => 'Reply by '.$role]) // pragma: allowlist secret
                ->assertCreated();

            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->patchJson('/api/platform/admin/tickets/'.$ticket->id.'/status', ['status' => 'pending']) // pragma: allowlist secret
                ->assertOk();
        }
    }

    private function assertForbiddenHttpException(callable $callback): void
    {
        try {
            $callback();
            $this->fail('Expected HttpResponseException with HTTP 403.');
        } catch (HttpResponseException $e) {
            $this->assertSame(403, $e->getResponse()->getStatusCode());
        }
    }
}
