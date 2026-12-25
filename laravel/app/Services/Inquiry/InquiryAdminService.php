<?php
// pragma: allowlist secret

namespace App\Services\Inquiry;

use App\Models\Inquiry;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class InquiryAdminService // pragma: allowlist secret
{
    public const LEGACY_LIST_LIMIT = 100;

    public const EXPORT_MAX_ROWS = 1000;

    /**
     * @return list<array<string, mixed>>
     */
    public function listForLegacyToken(): array
    {
        return Inquiry::query()
            ->orderByDesc('created_at')
            ->limit(self::LEGACY_LIST_LIMIT)
            ->get()
            ->map(fn (Inquiry $inquiry): array => $this->toLegacyPayload($inquiry))
            ->all();
    }

  /**
   * @return LengthAwarePaginator<int, Inquiry>
   */
    public function paginateForPlatform(Request $request): LengthAwarePaginator
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = $this->applyPlatformFilters(Inquiry::query(), $request);

        if ((string) $request->query('sort', 'newest') === 'oldest') {
            $query->orderBy('created_at');
        } else {
            $query->orderByDesc('created_at');
        }

        return $query->paginate($perPage);
    }

    /**
     * @return array{total: int, last_7_days: int, with_plan: int, plans: list<string>}
     */
    public function summaryForPlatform(): array
    {
        $total = Inquiry::query()->count();
        $last7Days = Inquiry::query()->where('created_at', '>=', now()->subDays(7))->count();
        $withPlan = Inquiry::query()->whereNotNull('plan')->where('plan', '!=', '')->count();
        $plans = Inquiry::query()
            ->whereNotNull('plan')
            ->where('plan', '!=', '')
            ->distinct()
            ->orderBy('plan')
            ->pluck('plan')
            ->values()
            ->all();

        return [
            'total' => $total,
            'last_7_days' => $last7Days,
            'with_plan' => $withPlan,
            'plans' => $plans,
        ];
    }

  /**
   * @return \Illuminate\Support\Collection<int, Inquiry>
   */
    public function collectForExport(Request $request): \Illuminate\Support\Collection
    {
        return $this->applyPlatformFilters(Inquiry::query(), $request)
            ->orderByDesc('created_at')
            ->limit(self::EXPORT_MAX_ROWS)
            ->get();
    }

    public function findOrFail(string $id): Inquiry
    {
        return Inquiry::query()->whereKey($id)->firstOrFail();
    }

    /**
     * @return array<string, mixed>
     */
    public function toLegacyPayload(Inquiry $inquiry): array
    {
        return [
            'id' => $inquiry->id,
            'name' => $inquiry->name,
            'email' => $inquiry->email,
            'business' => $inquiry->business,
            'plan' => $inquiry->plan,
            'message' => $inquiry->message,
            'createdAt' => $inquiry->created_at?->utc()->format('Y-m-d\TH:i:s.v\Z'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toPlatformPayload(Inquiry $inquiry): array
    {
        return [
            'id' => $inquiry->id,
            'name' => $inquiry->name,
            'email' => $inquiry->email,
            'business' => $inquiry->business,
            'plan' => $inquiry->plan,
            'message' => $inquiry->message,
            'created_at' => $inquiry->created_at?->toIso8601String(),
        ];
    }

  /**
   * @param  Builder<Inquiry>  $query
   * @return Builder<Inquiry>
   */
    private function applyPlatformFilters(Builder $query, Request $request): Builder
    {
        if ($request->filled('email')) {
            $email = strtolower((string) $request->query('email'));
            $query->whereRaw('LOWER(email) LIKE ?', ['%'.$email.'%']);
        }
        if ($request->filled('plan')) {
            $query->where('plan', (string) $request->query('plan'));
        }
        if ($request->filled('q')) {
            $term = '%'.strtolower((string) $request->query('q')).'%';
            $query->where(function (Builder $inner) use ($term): void {
                $inner->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(message) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(business) LIKE ?', [$term]);
            });
        }
        if ($request->filled('from')) {
            $query->where('created_at', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->where('created_at', '<=', $request->query('to'));
        }

        return $query;
    }
}