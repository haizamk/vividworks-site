<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformAuditRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

class PlatformAuditRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private PlatformAuditRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = app(PlatformAuditRepository::class);
    }

    public function test_support_sees_only_allowlisted_audit_events(): void
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $this->seedEvent($user, 'inquiry.viewed', now()->subSeconds(3));
        $this->seedEvent($user, 'staff.deactivated', now()->subSeconds(2));
        $this->seedEvent($user, 'support.tenant.viewed', now()->subSecond());

        $actions = $this->repository->listForStaff($staff)->pluck('action')->all();

        $this->assertSame(['support.tenant.viewed', 'inquiry.viewed'], $actions);
    }

    public function test_arbitrary_request_filters_cannot_bypass_support_allowlist(): void
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);

        $this->seedEvent($user, 'inquiry.viewed');
        $this->seedEvent($user, 'billing.webhook.replayed');

        $results = $this->repository->listForStaff($staff, ['staff.deactivated', 'billing.webhook.replayed', 'inquiry.viewed']);

        $this->assertCount(1, $results);
        $this->assertSame('inquiry.viewed', $results->first()->action);
    }

    public function test_admin_receives_full_audit_query(): void // pragma: allowlist secret
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->seedEvent($user, 'inquiry.viewed');
        $this->seedEvent($user, 'staff.deactivated');

        $actions = $this->repository->listForStaff($staff)->pluck('action')->sort()->values()->all();
        $this->assertSame(['inquiry.viewed', 'staff.deactivated'], $actions);
    }

    public function test_super_admin_receives_full_audit_query(): void // pragma: allowlist secret
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->seedEvent($user, 'payment_transactions.refunded');

        $this->assertCount(1, $this->repository->listForStaff($staff));
        $this->assertSame(
            'payment_transactions.refunded',
            $this->repository->listForStaff($staff)->first()->action,
        );
    }

    public function test_billing_admin_cannot_access_audit_list(): void // pragma: allowlist secret
    {
        $user = User::factory()->create();
        $staff = PlatformStaff::query()->create([
            'user_id' => $user->id,
            'platform_role' => 'BILLING_ADMIN', // pragma: allowlist secret
            'status' => 'active',
        ]);

        $this->seedEvent($user, 'inquiry.viewed');

        $this->assertCount(0, $this->repository->listForStaff($staff));
    }

    private function seedEvent(User $actor, string $action, ?Carbon $createdAt = null): void
    {
        $attributes = [
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actor->id,
            'action' => $action,
            'metadata' => [],
        ];
        if ($createdAt !== null) {
            $attributes['created_at'] = $createdAt;
        }

        PlatformAuditEvent::query()->create($attributes);
    }
}