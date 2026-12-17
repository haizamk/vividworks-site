<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Support\Platform\PlatformAuditFilter;
use App\Support\Platform\PlatformPermission;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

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

        $query = $this->baseQueryForStaff($staff, $user);
        if ($query === null) {
            return collect();
        }

        if ($requestedActions !== null && $requestedActions !== []) {
            $query = $this->applyActionFilters($query, $staff, $user, $requestedActions);
        }

        return $query->orderByDesc('created_at')->get();
    }

  /**
   * @param  list<string>|null  $requestedActions
   */
    public function paginateForStaff(
        PlatformStaff $staff,
        ?array $requestedActions = null,
        int $perPage = 25,
    ): LengthAwarePaginator {
        $user = $staff->user()->first();
        if ($user === null) {
            return PlatformAuditEvent::query()->whereRaw('1 = 0')->paginate($perPage);
        }

        $query = $this->baseQueryForStaff($staff, $user);
        if ($query === null) {
            return PlatformAuditEvent::query()->whereRaw('1 = 0')->paginate($perPage);
        }

        if ($requestedActions !== null && $requestedActions !== []) {
            $query = $this->applyActionFilters($query, $staff, $user, $requestedActions);
        }

        return $query->orderByDesc('created_at')->paginate($perPage);
    }

    private function baseQueryForStaff(PlatformStaff $staff, \App\Models\User $user): ?Builder
    {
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
        PlatformStaff $staff,
        \App\Models\User $user,
        array $requestedActions,
    ): Builder {
        if ($this->authorizer->hasPermission($user, PlatformPermission::AuditFull)) {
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
}