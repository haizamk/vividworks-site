<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\UserSubscription;
use App\Models\PlatformAuditEvent;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformManualPlanChangeTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    /**
     * @return array{tenant: Tenant, owner: User}
     */
    private function seedTenantWithOwner(string $planCode = 'free'): array
    {
        $owner = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'plan-'.Str::lower(Str::random(6)),
            'name' => 'Kedai Ujian',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $owner->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => $planCode,
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        return ['tenant' => $tenant, 'owner' => $owner];
    }

    private function seedAiPlans(): void
    {
        foreach ([
            ['code' => 'starter', 'name' => 'Starter', 'max_websites' => 1, 'website_quota_mode' => 'lifetime', 'max_subdomains' => 1, 'image_quota_limit' => 6, 'image_quota_mode' => 'lifetime'],
            ['code' => 'grow', 'name' => 'Grow', 'max_websites' => 10, 'website_quota_mode' => 'active_cap', 'max_subdomains' => 10, 'image_quota_limit' => 30, 'image_quota_mode' => 'billing_cycle'],
            ['code' => 'pro', 'name' => 'Pro', 'max_websites' => 30, 'website_quota_mode' => 'active_cap', 'max_subdomains' => 30, 'image_quota_limit' => 100, 'image_quota_mode' => 'billing_cycle'],
        ] as $row) {
            AiPlan::query()->updateOrCreate(['code' => $row['code']], array_merge($row, [
                'is_active' => true,
                'is_public' => true,
            ]));
        }
    }

    public function test_super_admin_and_billing_admin_can_upgrade_and_downgrade_manually(): void
    {
        $this->seedAiPlans();
        ['tenant' => $tenant, 'owner' => $owner] = $this->seedTenantWithOwner('free');
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        $futureEnd = now()->addDays(30)->toIso8601String();

        // Upgrade free -> pro by SUPER_ADMIN with ends_at
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', [
                'operation' => 'change_plan',
                'plan_code' => 'pro',
                'ends_at' => $futureEnd,
                'reason' => 'Bayaran manual diterima melalui pindahan bank',
            ])
            ->assertOk()
            ->assertJsonPath('data.plan_code', 'pro')
            ->assertJsonPath('data.previous_plan_code', 'free')
            ->assertJsonPath('data.direction', 'upgrade')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.payment_provider', 'manual_admin');

        $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->count());
        $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'ended')->count());

        $aiSub = UserSubscription::query()->with('plan')->where('user_id', $owner->id)->where('status', 'active')->first();
        $this->assertNotNull($aiSub);
        $this->assertSame('pro', $aiSub->plan?->code);

        // Downgrade pro -> starter (normalized to free) by BILLING_ADMIN
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', [
                'operation' => 'change_plan',
                'plan_code' => 'starter',
                'reason' => 'Tempoh percubaan tamat, turun taraf ke Starter',
            ])
            ->assertOk()
            ->assertJsonPath('data.plan_code', 'free')
            ->assertJsonPath('data.previous_plan_code', 'pro')
            ->assertJsonPath('data.direction', 'downgrade')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.payment_provider', 'manual_admin');

        $aiSubAfter = UserSubscription::query()->with('plan')->where('user_id', $owner->id)->where('status', 'active')->first();
        $this->assertNotNull($aiSubAfter);
        $this->assertSame('starter', $aiSubAfter->plan?->code);

        $audit = PlatformAuditEvent::query()
            ->where('target_type', 'tenant')
            ->where('target_id', $tenant->id)
            ->where('action', 'billing.subscription_adjusted')
            ->latest('created_at')
            ->first();
        $this->assertNotNull($audit);
        $this->assertSame('downgrade', $audit->metadata['direction'] ?? null);
        $this->assertSame('pro', $audit->metadata['previous_plan_code'] ?? null);
        $this->assertSame('free', $audit->metadata['plan_code'] ?? null);
    }

    public function test_admin_and_support_cannot_change_plan(): void
    {
        ['tenant' => $tenant] = $this->seedTenantWithOwner('free');
        foreach (['ADMIN', 'SUPPORT'] as $role) {
            [, $token] = $this->createPlatformStaffUser($role);
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', [
                    'operation' => 'change_plan',
                    'plan_code' => 'grow',
                    'reason' => 'Cuba naik taraf tanpa kebenaran',
                ])
                ->assertForbidden();
        }
    }

    public function test_validation_rejects_short_reason_and_noop_plan_change(): void
    {
        ['tenant' => $tenant] = $this->seedTenantWithOwner('grow');
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', [
                'operation' => 'change_plan',
                'plan_code' => 'pro',
                'reason' => 'ok',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['reason']);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', [
                'operation' => 'change_plan',
                'plan_code' => 'grow',
                'reason' => 'Sama pelan tanpa perubahan tarikh tamat',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['plan_code']);
    }

    public function test_users_and_tenants_endpoints_expose_active_plan_summary(): void
    {
        ['tenant' => $tenant, 'owner' => $owner] = $this->seedTenantWithOwner('pro');
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/users/'.$owner->id)
            ->assertOk()
            ->assertJsonPath('data.tenant_memberships.0.active_plan_code', 'pro')
            ->assertJsonPath('data.permissions.can_manage_subscriptions', true);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/tenants/'.$tenant->id)
            ->assertOk()
            ->assertJsonPath('data.active_plan_code', 'pro')
            ->assertJsonPath('data.active_subscription.plan_code', 'pro')
            ->assertJsonPath('data.permissions.can_manage_subscriptions', true);
    }
}
