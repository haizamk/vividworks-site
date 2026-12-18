<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Marketing\MarketingPricingCatalogService;
use Illuminate\Http\JsonResponse;

class PublicMarketingPricingController extends Controller
{
    public function __invoke(MarketingPricingCatalogService $catalog): JsonResponse
    {
        return response()->json([
            'data' => $catalog->publicLiveCatalog(),
        ])->header('Cache-Control', 'public, max-age=60');
    }
}