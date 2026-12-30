<?php

namespace App\Http\Controllers\Api\Commerce;

use App\Http\Controllers\Controller;
use App\Services\Commerce\SuiteSlotService;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SuiteSlotController extends Controller
{
    public function show(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        SuiteSlotService $suiteSlots,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());

        return response()->json($suiteSlots->summaryForTenant((string) $tenant->getKey()));
    }
}
