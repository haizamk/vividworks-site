<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OnboardingController extends Controller
{
    public function __invoke(Request $request, PersonalTenantResolver $resolver): JsonResponse
    {
        $user = $request->user();

        $existing = $resolver->forUser($user);
        if ($existing !== null && $this->hasAnyActiveSubscription($existing)) {
            return response()->json([
                'message' => 'Onboarding sudah lengkap.',
                'tenant_id' => $existing->id,
                'slug' => $existing->slug,
                'plan_code' => $this->activePlanCode($existing),
            ]);
        }

        /** @var array{tenant: Tenant, created: bool} $result */
        $result = DB::transaction(function () use ($user, $resolver): array {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();

            $again = $resolver->forUser($user);
            if ($again !== null) {
                $this->ensureFreeActiveSubscription($again);

                return ['tenant' => $again, 'created' => false];
            }

            $baseSlug = Str::slug(Str::limit($user->name, 40, ''));
            if ($baseSlug === '') {
                $baseSlug = 'personal';
            }
            $slug = $baseSlug;
            $suffix = 0;
            while (Tenant::query()->where('slug', $slug)->exists()) {
                $suffix++;
                $slug = $baseSlug.'-'.$suffix;
            }

            $tenant = Tenant::create([
                'slug' => $slug,
                'name' => $user->name,
                'status' => 'active',
            ]);

            TenantMembership::create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'role' => 'owner',
                'joined_at' => now(),
            ]);

            $this->ensureFreeActiveSubscription($tenant);

            return ['tenant' => $tenant, 'created' => true];
        });

        $tenant = $result['tenant'];

        if ($result['created'] === false) {
            return response()->json([
                'message' => 'Onboarding sudah lengkap.',
                'tenant_id' => $tenant->id,
                'slug' => $tenant->slug,
                'plan_code' => $this->activePlanCode($tenant),
            ]);
        }

        return response()->json([
            'message' => 'Onboarding berjaya.',
            'tenant_id' => $tenant->id,
            'slug' => $tenant->slug,
            'plan_code' => 'free',
        ], 201);
    }

    /**
     * Serialize subscription creation per tenant and avoid duplicate active free rows
     * when onboarding is retried or races are serialized via the user row lock.
     */
    private function activePlanCode(Tenant $tenant): string
    {
        $code = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        return is_string($code) && trim($code) !== '' ? strtolower(trim($code)) : 'free';
    }

    private function hasAnyActiveSubscription(Tenant $tenant): bool
    {
        return Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->exists();
    }

    private function ensureFreeActiveSubscription(Tenant $tenant): void
    {
        Tenant::query()->whereKey($tenant->id)->lockForUpdate()->first();

        if ($this->hasAnyActiveSubscription($tenant)) {
            return;
        }

        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);
    }
}