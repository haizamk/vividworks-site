<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\Promotion;
use App\Services\Platform\PlatformAuditRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class PlatformAdminPromotionsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $all = Promotion::query()->get();
        $total = $all->count();
        $activeCount = $all->where('is_active', true)->count();
        $totalRedemptions = (int) $all->sum('redemptions_count');

        $query = Promotion::query()->orderByDesc('created_at');

        $q = trim((string) $request->query('q', ''));
        if ($q !== '') {
            $needle = '%'.mb_strtolower($q).'%';
            $query->where(function ($sub) use ($needle): void {
                $sub->whereRaw('LOWER(code) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(label) LIKE ?', [$needle]);
            });
        }

        $status = (string) $request->query('status', '');
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $planCode = (string) $request->query('plan_code', '');
        if ($planCode === 'all_plans') {
            $query->whereNull('plan_code');
        } elseif (in_array($planCode, ['starter', 'grow', 'pro'], true)) {
            $query->where('plan_code', $planCode);
        }

        $discountType = (string) $request->query('discount_type', '');
        if (in_array($discountType, ['percent', 'fixed'], true)) {
            $query->where('discount_type', $discountType);
        }

        $items = $query->get();

        return response()->json([
            'data' => $items,
            'meta' => [
                'total' => $total,
                'filtered_total' => $items->count(),
                'active_count' => $activeCount,
                'total_redemptions' => $totalRedemptions,
            ],
        ]);
    }

    public function store(Request $request, PlatformAuditRecorder $audit): JsonResponse
    {
        if ($request->has('code')) {
            $request->merge([
                'code' => strtoupper(trim((string) $request->input('code', ''))),
            ]);
        }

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
                'errors' => [
                    'discount_value' => ['Diskaun peratus tidak boleh melebihi 100%.'],
                ],
            ], 422);
        }

        $promo = Promotion::query()->create([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'currency' => strtoupper($validated['currency'] ?? 'MYR'),
            'is_active' => $validated['is_active'] ?? true,
            'show_on_frontpage' => $validated['show_on_frontpage'] ?? false,
        ]);

        $actor = $request->user();
        if ($actor !== null) {
            $audit->recordPromotionCreated($actor, (string) $promo->id, [
                'code' => $promo->code,
                'label' => $promo->label,
                'discount_type' => $promo->discount_type,
                'discount_value' => $promo->discount_value,
                'plan_code' => $promo->plan_code,
                'is_active' => $promo->is_active,
            ]);
        }

        return response()->json(['data' => $promo], 201);
    }

    public function update(Request $request, string $id, PlatformAuditRecorder $audit): JsonResponse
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

        $effectiveType = (string) ($validated['discount_type'] ?? $promo->discount_type);
        $effectiveValue = (float) ($validated['discount_value'] ?? $promo->discount_value);
        if ($effectiveType === 'percent' && $effectiveValue > 100) {
            return response()->json([
                'message' => 'Diskaun peratus tidak boleh melebihi 100%.',
                'errors' => [
                    'discount_value' => ['Diskaun peratus tidak boleh melebihi 100%.'],
                ],
            ], 422);
        }

        $effectiveStarts = array_key_exists('starts_at', $validated) ? $validated['starts_at'] : $promo->starts_at?->toDateTimeString();
        $effectiveEnds = array_key_exists('ends_at', $validated) ? $validated['ends_at'] : $promo->ends_at?->toDateTimeString();
        if ($effectiveStarts !== null && $effectiveEnds !== null) {
            if (Carbon::parse((string) $effectiveEnds)->lt(Carbon::parse((string) $effectiveStarts))) {
                return response()->json([
                    'message' => 'Tarikh tamat mesti sama atau selepas tarikh mula.',
                    'errors' => [
                        'ends_at' => ['Tarikh tamat mesti sama atau selepas tarikh mula.'],
                    ],
                ], 422);
            }
        }

        $promo->fill($validated);
        $dirty = $promo->getDirty();
        $changes = [];
        foreach ($dirty as $field => $newValue) {
            $changes[$field] = [
                'from' => $promo->getOriginal($field),
                'to' => $newValue,
            ];
        }

        $promo->save();

        $actor = $request->user();
        if ($actor !== null && $changes !== []) {
            $audit->recordPromotionUpdated($actor, (string) $promo->id, [
                'code' => $promo->code,
                'changes' => $changes,
            ]);
        }

        return response()->json(['data' => $promo]);
    }

    public function destroy(Request $request, string $id, PlatformAuditRecorder $audit): JsonResponse
    {
        $promo = Promotion::query()->findOrFail($id);
        $code = $promo->code;
        $label = $promo->label;
        $promoId = (string) $promo->id;

        $promo->delete();

        $actor = $request->user();
        if ($actor !== null) {
            $audit->recordPromotionDeleted($actor, $promoId, [
                'code' => $code,
                'label' => $label,
            ]);
        }

        return response()->json(['deleted' => true]);
    }
}
