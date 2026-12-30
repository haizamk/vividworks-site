<?php

namespace Tests\Feature;

use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Commerce\SuiteSlotService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Str;
use Tests\TestCase;

class SuiteSlotQuotaTest extends TestCase
{
    use RefreshDatabase;

    private function createProTenant(): array
    {
        $user = User::factory()->create();
        $tenant = Tenant::query()->create([
            'id' => (string) Str::uuid(),
            'name' => 'Kedai Ujian',
            'slug' => 'kedai-ujian-'.Str::lower(Str::random(6)),
            'owner_user_id' => $user->id,
        ]);

        $sub = Subscription::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'plan_code' => 'pro',
            'status' => 'active',
            'starts_at' => now()->subDay(),
            'ends_at' => null,
            'payment_provider' => 'paypal_live',
        ]);

        return [$user, $tenant, $sub];
    }

    private function publishSuiteProject(User $user, Tenant $tenant, string $projectId, string $slug, string $template = 'kedai-moden-v1.0'): SitePublication
    {
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => hash('sha256', $projectId.$template),
            'manifest' => [
                'schema_version' => '1.0',
                'template' => $template,
                'files' => [],
            ],
            'storage_prefix' => 'releases/test-'.$projectId,
            'created_by_user_id' => $user->id,
        ]);

        return SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'slug' => $slug,
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $user->id,
        ]);
    }

    public function test_pro_tenant_gets_one_slot_and_second_project_is_blocked_until_released_or_addon_added(): void
    {
        [$user, $tenant, $sub] = $this->createProTenant();
        $service = app(SuiteSlotService::class);

        $initial = $service->summaryForTenant((string) $tenant->id);
        $this->assertSame(1, $initial['included_slots']);
        $this->assertSame(0, $initial['addon_slots']);
        $this->assertSame(1, $initial['total_slots']);
        $this->assertSame(0, $initial['used_slots']);

        // Project 1 allowed and published
        $service->assertCanActivateSuiteProject((string) $tenant->id, 'proj_1');
        $pub1 = $this->publishSuiteProject($user, $tenant, 'proj_1', 'kedaisatu');

        // Re-publishing Project 1 allowed even at 1/1
        $afterPub1 = $service->assertCanActivateSuiteProject((string) $tenant->id, 'proj_1');
        $this->assertSame(1, $afterPub1['used_slots']);
        $this->assertSame(0, $afterPub1['available_slots']);

        // Project 2 blocked with HTTP 409 suite_slot_limit_reached
        try {
            $service->assertCanActivateSuiteProject((string) $tenant->id, 'proj_2');
            $this->fail('Expected HttpResponseException 409 when Suite slots are full.');
        } catch (HttpResponseException $e) {
            $response = $e->getResponse();
            $this->assertSame(409, $response->getStatusCode());
            $data = json_decode($response->getContent(), true);
            $this->assertSame('suite_slot_limit_reached', $data['code']);
        }

        // Activating add-on is idempotent and does NOT touch main pro subscription
        $addonA = $service->activateAddon($tenant, 1, 'yearly', 240.00, 'paypal_live', 'ORD-SLOT-1', 12, (string) $user->id);
        $addonB = $service->activateAddon($tenant, 1, 'yearly', 240.00, 'paypal_live', 'ORD-SLOT-1', 12, (string) $user->id);
        $this->assertSame($addonA->id, $addonB->id);

        $subFresh = $sub->fresh();
        $this->assertSame('pro', $subFresh->plan_code);
        $this->assertSame('active', $subFresh->status);

        $afterAddon = $service->summaryForTenant((string) $tenant->id);
        $this->assertSame(1, $afterAddon['addon_slots']);
        $this->assertSame(2, $afterAddon['total_slots']);
        $this->assertSame(1, $afterAddon['available_slots']);

        // Project 2 now allowed simultaneously
        $service->assertCanActivateSuiteProject((string) $tenant->id, 'proj_2');
        $this->publishSuiteProject($user, $tenant, 'proj_2', 'sajiandua', 'sajian-moden-v1.0');

        $fullAgain = $service->summaryForTenant((string) $tenant->id);
        $this->assertSame(2, $fullAgain['used_slots']);
        $this->assertSame(0, $fullAgain['available_slots']);

        // Unpublishing Project 1 frees a slot
        $pub1->update(['active_release_id' => null]);
        $afterRelease = $service->summaryForTenant((string) $tenant->id);
        $this->assertSame(1, $afterRelease['used_slots']);
        $this->assertSame(1, $afterRelease['available_slots']);
    }
}
