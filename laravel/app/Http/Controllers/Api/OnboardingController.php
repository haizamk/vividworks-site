<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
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
        if ($existing !== null) {
            return response()->json([
                'message' => 'Onboarding sudah lengkap.',
                'tenant_id' => $existing->id,
                'slug' => $existing->slug,
            ]);
        }

        /** @var array{tenant: Tenant, created: bool} $result */
        $result = DB::transaction(function () use ($user, $resolver): array {
            $again = $resolver->forUser($user);
            if ($again !== null) {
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

            Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_code' => 'free',
                'status' => 'active',
                'starts_at' => now(),
            ]);

            return ['tenant' => $tenant, 'created' => true];
        });

        $tenant = $result['tenant'];

        if ($result['created'] === false) {
            return response()->json([
                'message' => 'Onboarding sudah lengkap.',
                'tenant_id' => $tenant->id,
                'slug' => $tenant->slug,
            ]);
        }

        return response()->json([
            'message' => 'Onboarding berjaya.',
            'tenant_id' => $tenant->id,
            'slug' => $tenant->slug,
            'plan_code' => 'free',
        ], 201);
    }
}