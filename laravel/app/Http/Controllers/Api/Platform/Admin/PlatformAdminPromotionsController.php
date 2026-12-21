<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\Promotion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PlatformAdminPromotionsController extends Controller
{
    public function index(): JsonResponse
    {
        $items = Promotion::query()
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $items,
            'meta' => [
                'total' => $items->count(),
                'active_count' => $items->where('is_active', true)->count(),
                'total_redemptions' => (int) $items->sum('redemptions_count'),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/', 'unique:promotions,code'],
            'label' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            'discount_type' => ['required', Rule::in(['percent', 'fixed'])],
            'discount_value' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['nullable', 'string', 'max:8'],
            'plan_code' => ['nullable', Rule::in(['starter', 'grow', 'pro'])],
            'max_redemptions' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['sometimes', 'boolean'],
            'show_on_frontpage' => ['sometimes', 'boolean'],
        ]);

        if ($validated['discount_type'] === 'percent' && (float) $validated['discount_value'] > 100) {
            return response()->json([
                'message' => 'Diskaun peratus tidak boleh melebihi 100%.',
            ], 422);
        }

        $promo = Promotion::query()->create([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'currency' => strtoupper($validated['currency'] ?? 'MYR'),
            'is_active' => $validated['is_active'] ?? true,
            'show_on_frontpage' => $validated['show_on_frontpage'] ?? false,
            'created_by' => $request->user()?->getAuthIdentifier(),
        ]);

        return response()->json(['data' => $promo], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $promo = Promotion::query()->findOrFail($id);

        $validated = $request->validate([
            'label' => ['sometimes', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            'discount_type' => ['sometimes', Rule::in(['percent', 'fixed'])],
            'discount_value' => ['sometimes', 'numeric', 'min:0.01'],
            'plan_code' => ['nullable', Rule::in(['starter', 'grow', 'pro'])],
            'max_redemptions' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'is_active' => ['sometimes', 'boolean'],
            'show_on_frontpage' => ['sometimes', 'boolean'],
        ]);

        $promo->fill($validated);
        $promo->save();

        return response()->json(['data' => $promo]);
    }

    public function destroy(string $id): JsonResponse
    {
        $promo = Promotion::query()->findOrFail($id);
        $promo->delete();

        return response()->json(['deleted' => true]);
    }
}
