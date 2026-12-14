<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\SitePublish\SitePublishHost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantProfileController extends Controller
{
    public function __invoke(Request $request, PersonalTenantResolver $resolver): JsonResponse
    {
        $tenant = $resolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json([
                'onboarded' => false,
                'message' => 'Onboarding diperlukan. Panggil POST /api/onboarding.',
            ], 404);
        }

        $planCode = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $parentHost = SitePublishHost::parentHost();

        return response()->json([
            'onboarded' => true,
            'tenant_id' => $tenant->id,
            'slug' => $tenant->slug,
            'plan_code' => $planCode,
            'publish_parent_host' => $parentHost,
            'default_site_url' => SitePublishHost::publicSiteUrl($tenant->slug).'/',
        ]);
    }
}