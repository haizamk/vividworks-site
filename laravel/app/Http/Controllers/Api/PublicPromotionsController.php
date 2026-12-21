<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Promotion;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class PublicPromotionsController extends Controller
{
    public function active(): JsonResponse
    {
        $now = Carbon::now();

        $promos = Promotion::query()
            ->where('is_active', true)
            ->where(function ($q) use ($now): void {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
            })
            ->where(function ($q) use ($now): void {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now);
            })
            ->where(function ($q): void {
                $q->whereNull('max_redemptions')
                    ->orWhereColumn('redemptions_count', '<', 'max_redemptions');
            })
            ->orderByDesc('show_on_frontpage')
            ->orderByDesc('created_at')
            ->get([
                'id',
                'code',
                'label',
                'description',
                'discount_type',
                'discount_value',
                'currency',
                'plan_code',
                'ends_at',
                'show_on_frontpage',
            ]);

        return response()->json([
            'data' => $promos,
            'frontpage_banner' => $promos->firstWhere('show_on_frontpage', true),
        ]);
    }
}
