<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformAuditFilter;
use App\Support\Platform\PlatformPermission;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Throwable;

/**
 * Read-only queries for platform_audit_events. Never uses query-builder update/delete.
 */
final class PlatformAuditRepository
{
    public function __construct(
        private PlatformAuthorizer $authorizer,
    ) {}

    /**
     * @param  list<string>|null  $requestedActions  Ignored or constrained for SUPPORT; cannot bypass allowlist.
     * @return Collection<int, PlatformAuditEvent>
     */
    public function listForStaff(PlatformStaff $staff, ?array $requestedActions = null): Collection
    {
        $user = $staff->user()->first();
        if ($user === null) {
            return collect();
        }

        $query = $this->baseQueryForStaff($staff, $user, false);
        if ($query === null) {
            return collect();
        }

        if ($requestedActions !== null && $requestedActions !== []) {
            $query = $this->applyActionFilters($query, $user, $requestedActions, false);
        }

        return $query->with('actor:id,name,email')->orderByDesc('created_at')->get();
    }

    /**
     * @param  list<string>|null  $requestedActions
     * @param  array{q?: string, module?: string, category?: string, actor_user_id?: string, date_from?: string, date_to?: string, sort?: string}  $filters
     */
    public function paginateForStaff(
        PlatformStaff $staff,
        ?array $requestedActions = null,
        int $perPage = 25,
        array $filters = [],
        bool $forceSupportScope = false,
    ): LengthAwarePaginator {
        $user = $staff->user()->first();
        if ($user === null) {
            return PlatformAuditEvent::query()->whereRaw('1 = 0')->paginate($perPage);
        }

        $query = $this->baseQueryForStaff($staff, $user, $forceSupportScope);
        if ($query === null) {
            return PlatformAuditEvent::query()->whereRaw('1 = 0')->paginate($perPage);
        }

        if ($requestedActions !== null && $requestedActions !== []) {
            $query = $this->applyActionFilters($query, $user, $requestedActions, $forceSupportScope);
        }

        $query = $this->applyStructuredFilters($query, $filters);

        $sort = isset($filters['sort']) ? trim((string) $filters['sort']) : 'created_desc';
        if ($sort === 'created_asc') {
            $query->orderBy('created_at');
        } else {
            $query->orderByDesc('created_at');
        }

        return $query->with('actor:id,name,email')->paginate($perPage);
    }

    public function findForStaff(
        PlatformStaff $staff,
        string $eventId,
        bool $forceSupportScope = false,
    ): ?PlatformAuditEvent {
        $user = $staff->user()->first();
        if ($user === null) {
            return null;
        }

        $query = $this->baseQueryForStaff($staff, $user, $forceSupportScope);
        if ($query === null) {
            return null;
        }

        return $query->with('actor:id,name,email')->whereKey($eventId)->first();
    }

    /**
     * @return array{total: int, today: int, blocked: int, modules_count: int}
     */
    public function summaryForStaff(PlatformStaff $staff, bool $forceSupportScope = false): array
    {
        $user = $staff->user()->first();
        if ($user === null) {
            return ['total' => 0, 'today' => 0, 'blocked' => 0, 'modules_count' => 0];
        }

        $base = $this->baseQueryForStaff($staff, $user, $forceSupportScope);
        if ($base === null) {
            return ['total' => 0, 'today' => 0, 'blocked' => 0, 'modules_count' => 0];
        }

        $total = (clone $base)->count();
        $today = (clone $base)->where('created_at', '>=', now()->startOfDay())->count();
        $blocked = (clone $base)->whereIn('action', self::blockedActions())->count();
        $distinctActions = (clone $base)->distinct()->pluck('action');

        $modules = [];
        foreach ($distinctActions as $action) {
            $modules[self::moduleForAction((string) $action)] = true;
        }

        return [
            'total' => $total,
            'today' => $today,
            'blocked' => $blocked,
            'modules_count' => count($modules),
        ];
    }

    /**
     * @return list<array{id: string, name: string|null, email: string|null}>
     */
    public function actorsForStaff(PlatformStaff $staff, bool $forceSupportScope = false): array
    {
        $user = $staff->user()->first();
        if ($user === null) {
            return [];
        }

        $base = $this->baseQueryForStaff($staff, $user, $forceSupportScope);
        if ($base === null) {
            return [];
        }

        $actorIds = (clone $base)
            ->whereNotNull('actor_user_id')
            ->distinct()
            ->limit(50)
            ->pluck('actor_user_id')
            ->map(static fn ($id): string => (string) $id)
            ->all();

        if ($actorIds === []) {
            return [];
        }

        return User::query()
            ->select(['id', 'name', 'email'])
            ->whereIn('id', $actorIds)
            ->orderBy('name')
            ->orderBy('email')
            ->get()
            ->map(static fn (User $actor): array => [
                'id' => (string) $actor->getKey(),
                'name' => $actor->name,
                'email' => $actor->email,
            ])
            ->values()
            ->all();
    }

    public static function moduleForAction(string $action): string
    {
        if (in_array($action, self::blockedActions(), true) || str_starts_with($action, 'platform_auth.')) {
            return 'security';
        }
        if (str_starts_with($action, 'platform_staff.') || str_starts_with($action, 'staff.')) {
            return 'staff';
        }
        if (str_starts_with($action, 'customer.user.') || str_starts_with($action, 'support.customer.')) {
            return 'customers';
        }
        if (str_starts_with($action, 'tenant.') || str_starts_with($action, 'support.tenant.')) {
            return 'business_accounts';
        }
        if (str_starts_with($action, 'project.') || str_starts_with($action, 'support.project.')) {
            return 'websites';
        }
        if (str_starts_with($action, 'promotion.')) {
            return 'promotions';
        }
        if (str_starts_with($action, 'billing.') || str_starts_with($action, 'payment_transactions.')) {
            return 'billing';
        }
        if (str_starts_with($action, 'support_ticket.')) {
            return 'tickets';
        }
        if (str_starts_with($action, 'inquiry.')) {
            return 'inquiries';
        }

        return 'system';
    }

    public static function categoryForAction(string $action): string
    {
        if (in_array($action, self::blockedActions(), true)) {
            return 'security';
        }
        if (str_ends_with($action, '.viewed') || str_ends_with($action, '.exported')) {
            return 'view';
        }

        return 'mutation';
    }

    public static function outcomeForAction(string $action): string
    {
        return in_array($action, self::blockedActions(), true) ? 'blocked' : 'success';
    }

    /**
     * @return list<string>
     */
    private static function blockedActions(): array
    {
        return [
            'platform_staff.protected_super_admin_blocked',
            'platform_staff.unauthorized_attempt',
            'platform_auth.login_failed',
        ];
    }

    private function baseQueryForStaff(
        PlatformStaff $staff,
        User $user,
        bool $forceSupportScope,
    ): ?Builder {
        if ($forceSupportScope) {
            if (! $this->authorizer->hasPermission($user, PlatformPermission::AuditSupportFiltered)) {
                return null;
            }

            return PlatformAuditEvent::query()
                ->whereIn('action', PlatformAuditFilter::supportAllowlist());
        }

        if ($this->authorizer->hasPermission($user, PlatformPermission::AuditFull)) {
            return PlatformAuditEvent::query();
        }

        if ($this->authorizer->hasPermission($user, PlatformPermission::AuditSupportFiltered)) {
            return PlatformAuditEvent::query()
                ->whereIn('action', PlatformAuditFilter::supportAllowlist());
        }

        return null;
    }

    /**
     * @param  list<string>  $requestedActions
     */
    private function applyActionFilters(
        Builder $query,
        User $user,
        array $requestedActions,
        bool $forceSupportScope,
    ): Builder {
        if (! $forceSupportScope && $this->authorizer->hasPermission($user, PlatformPermission::AuditFull)) {
            return $query->whereIn('action', $requestedActions);
        }

        if ($this->authorizer->hasPermission($user, PlatformPermission::AuditSupportFiltered)) {
            $safe = PlatformAuditFilter::resolveSupportActionFilters($requestedActions);
            if ($safe === []) {
                return $query->whereRaw('1 = 0');
            }

            return $query->whereIn('action', $safe);
        }

        return $query->whereRaw('1 = 0');
    }

    /**
     * @param  array{q?: string, module?: string, category?: string, actor_user_id?: string, date_from?: string, date_to?: string}  $filters
     */
    private function applyStructuredFilters(Builder $query, array $filters): Builder
    {
        $search = isset($filters['q']) ? trim((string) $filters['q']) : '';
        if ($search !== '') {
            $like = '%'.mb_strtolower($search).'%';
            $query->where(static function (Builder $outer) use ($like): void {
                $outer
                    ->whereRaw('LOWER(action) LIKE ?', [$like])
                    ->orWhereRaw("LOWER(COALESCE(target_type, '')) LIKE ?", [$like])
                    ->orWhereRaw("LOWER(COALESCE(CAST(target_id AS TEXT), '')) LIKE ?", [$like])
                    ->orWhereHas('actor', static function (Builder $actorQuery) use ($like): void {
                        $actorQuery
                            ->whereRaw('LOWER(name) LIKE ?', [$like])
                            ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
                    });
            });
        }

        $actorId = isset($filters['actor_user_id']) ? trim((string) $filters['actor_user_id']) : '';
        if ($actorId !== '') {
            $query->where('actor_user_id', $actorId);
        }

        $module = isset($filters['module']) ? trim((string) $filters['module']) : '';
        if ($module !== '') {
            $query = $this->applyModuleFilter($query, $module);
        }

        $category = isset($filters['category']) ? trim((string) $filters['category']) : '';
        if ($category === 'security') {
            $query->whereIn('action', self::blockedActions());
        } elseif ($category === 'view') {
            $query->where(static function (Builder $sub): void {
                $sub->where('action', 'like', '%.viewed')
                    ->orWhere('action', 'like', '%.exported');
            });
        } elseif ($category === 'mutation') {
            $query->whereNotIn('action', self::blockedActions())
                ->where('action', 'not like', '%.viewed')
                ->where('action', 'not like', '%.exported');
        }

        $dateFrom = isset($filters['date_from']) ? trim((string) $filters['date_from']) : '';
        if ($dateFrom !== '') {
            try {
                $from = Carbon::parse($dateFrom)->startOfDay();
                $query->where('created_at', '>=', $from);
            } catch (Throwable) {
                // Ignore malformed optional date filter.
            }
        }

        $dateTo = isset($filters['date_to']) ? trim((string) $filters['date_to']) : '';
        if ($dateTo !== '') {
            try {
                $to = Carbon::parse($dateTo)->endOfDay();
                $query->where('created_at', '<=', $to);
            } catch (Throwable) {
                // Ignore malformed optional date filter.
            }
        }

        return $query;
    }

    private function applyModuleFilter(Builder $query, string $module): Builder
    {
        return match ($module) {
            'security' => $query->where(static function (Builder $sub): void {
                $sub->whereIn('action', self::blockedActions())
                    ->orWhere('action', 'like', 'platform_auth.%');
            }),
            'staff' => $query->whereNotIn('action', self::blockedActions())->where(static function (Builder $sub): void {
                $sub->where('action', 'like', 'platform_staff.%')
                    ->orWhere('action', 'like', 'staff.%');
            }),
            'customers' => $query->where(static function (Builder $sub): void {
                $sub->where('action', 'like', 'customer.user.%')
                    ->orWhere('action', 'like', 'support.customer.%');
            }),
            'business_accounts' => $query->where(static function (Builder $sub): void {
                $sub->where('action', 'like', 'tenant.%')
                    ->orWhere('action', 'like', 'support.tenant.%');
            }),
            'websites' => $query->where(static function (Builder $sub): void {
                $sub->where('action', 'like', 'project.%')
                    ->orWhere('action', 'like', 'support.project.%');
            }),
            'promotions' => $query->where('action', 'like', 'promotion.%'),
            'billing' => $query->where(static function (Builder $sub): void {
                $sub->where('action', 'like', 'billing.%')
                    ->orWhere('action', 'like', 'payment_transactions.%');
            }),
            'tickets' => $query->where('action', 'like', 'support_ticket.%'),
            'inquiries' => $query->where('action', 'like', 'inquiry.%'),
            default => $query,
        };
    }
}
