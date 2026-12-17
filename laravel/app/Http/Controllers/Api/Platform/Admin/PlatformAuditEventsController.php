<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformStaff;
use App\Services\Platform\PlatformAuditRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAuditEventsController extends Controller
{
    public function index(Request $request, PlatformAuditRepository $repository): JsonResponse
    {
        /** @var PlatformStaff $staff */
        $staff = $request->attributes->get('platform_staff');

        return $this->paginatedAuditResponse($request, $repository, $staff, false);
    }

    public function support(Request $request, PlatformAuditRepository $repository): JsonResponse
    {
        /** @var PlatformStaff $staff */
        $staff = $request->attributes->get('platform_staff');

        return $this->paginatedAuditResponse($request, $repository, $staff, true);
    }

    private function paginatedAuditResponse(
        Request $request,
        PlatformAuditRepository $repository,
        PlatformStaff $staff,
        bool $supportEndpoint,
    ): JsonResponse {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $actions = null;
        if ($request->has('action')) {
            $action = $request->query('action');
            $actions = is_array($action)
                ? array_values(array_filter($action, fn ($v) => is_string($v) && $v !== ''))
                : (is_string($action) && $action !== '' ? [$action] : null);
        }

        if ($supportEndpoint && $actions === null) {
            // SUPPORT path uses repository allowlist; optional filters intersect only.
        }

        $paginator = $repository->paginateForStaff($staff, $actions, $perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn ($event) => [
                'id' => $event->id,
                'action' => $event->action,
                'actor_user_id' => $event->actor_user_id,
                'target_type' => $event->target_type,
                'target_id' => $event->target_id,
                'metadata' => $this->safeMetadata($event->metadata ?? []),
                'created_at' => $event->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     * @return array<string, mixed>
     */
    private function safeMetadata(array $metadata): array
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $key) {
            unset($metadata[$key]);
        }

        return $metadata;
    }
}
