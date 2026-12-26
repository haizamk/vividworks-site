<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Project;
use App\Models\Promotion;
use App\Models\SupportTicket;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Platform\PlatformAuditRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class PlatformAuditEventsController extends Controller
{
    /**
     * @var list<string>
     */
    private const SENSITIVE_KEY_FRAGMENTS = [
        'password',
        'token',
        'authorization',
        'secret',
        'api_key',
        'apikey',
        'credential',
        'cookie',
        'private_key',
        'client_secret',
        'access_token',
        'refresh_token',
    ];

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

    public function show(
        Request $request,
        string $eventId,
        PlatformAuditRepository $repository,
    ): JsonResponse {
        /** @var PlatformStaff $staff */
        $staff = $request->attributes->get('platform_staff');

        return $this->singleAuditResponse($repository, $staff, $eventId, false);
    }

    public function supportShow(
        Request $request,
        string $eventId,
        PlatformAuditRepository $repository,
    ): JsonResponse {
        /** @var PlatformStaff $staff */
        $staff = $request->attributes->get('platform_staff');

        return $this->singleAuditResponse($repository, $staff, $eventId, true);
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

        $filters = [
            'q' => (string) $request->query('q', ''),
            'module' => (string) $request->query('module', ''),
            'category' => (string) $request->query('category', ''),
            'actor_user_id' => (string) $request->query('actor_user_id', ''),
            'date_from' => (string) $request->query('date_from', ''),
            'date_to' => (string) $request->query('date_to', ''),
            'sort' => (string) $request->query('sort', 'created_desc'),
        ];

        $paginator = $repository->paginateForStaff($staff, $actions, $perPage, $filters, $supportEndpoint);
        $items = $paginator->items();
        $targetLabels = $this->resolveTargetLabels($items);

        return response()->json([
            'data' => collect($items)
                ->map(fn (PlatformAuditEvent $event): array => $this->serializeEvent($event, $targetLabels, false))
                ->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'summary' => $repository->summaryForStaff($staff, $supportEndpoint),
                'actors' => $repository->actorsForStaff($staff, $supportEndpoint),
            ],
        ]);
    }

    private function singleAuditResponse(
        PlatformAuditRepository $repository,
        PlatformStaff $staff,
        string $eventId,
        bool $supportEndpoint,
    ): JsonResponse {
        $event = $repository->findForStaff($staff, $eventId, $supportEndpoint);
        if ($event === null) {
            return response()->json(['message' => 'Rekod audit tidak dijumpai.'], 404);
        }

        $targetLabels = $this->resolveTargetLabels([$event]);

        return response()->json([
            'data' => $this->serializeEvent($event, $targetLabels, true),
        ]);
    }

    /**
     * @param  array<string, string>  $targetLabels
     * @return array<string, mixed>
     */
    private function serializeEvent(
        PlatformAuditEvent $event,
        array $targetLabels,
        bool $includeTechnical,
    ): array {
        $targetKey = $this->targetKey($event->target_type, $event->target_id);
        $action = (string) $event->action;

        $payload = [
            'id' => $event->id,
            'action' => $action,
            'actor_user_id' => $event->actor_user_id,
            'actor' => $event->actor !== null ? [
                'id' => (string) $event->actor->getKey(),
                'name' => $event->actor->name,
                'email' => $event->actor->email,
            ] : null,
            'target_type' => $event->target_type,
            'target_id' => $event->target_id,
            'target_label' => $targetKey !== null ? ($targetLabels[$targetKey] ?? null) : null,
            'module' => PlatformAuditRepository::moduleForAction($action),
            'category' => PlatformAuditRepository::categoryForAction($action),
            'outcome' => PlatformAuditRepository::outcomeForAction($action),
            'metadata' => $this->safeMetadata(is_array($event->metadata) ? $event->metadata : []),
            'created_at' => $event->created_at?->toIso8601String(),
        ];

        if ($includeTechnical) {
            $payload['request_id'] = $event->request_id;
            $payload['ip_address'] = $event->ip_address;
        }

        return $payload;
    }

    /**
     * Recursively strip sensitive keys at every nesting depth.
     *
     * @param  array<mixed>  $metadata
     * @return array<mixed>
     */
    private function safeMetadata(array $metadata): array
    {
        $sanitized = [];
        foreach ($metadata as $key => $value) {
            if (is_string($key) && $this->isSensitiveKey($key)) {
                continue;
            }

            if (is_array($value)) {
                $sanitized[$key] = $this->safeMetadata($value);
            } else {
                $sanitized[$key] = $value;
            }
        }

        return $sanitized;
    }

    private function isSensitiveKey(string $key): bool
    {
        $normalized = strtolower($key);
        foreach (self::SENSITIVE_KEY_FRAGMENTS as $fragment) {
            if (str_contains($normalized, $fragment)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Batch-resolve human-readable target labels (read-only, zero N+1).
     *
     * @param  array<int, PlatformAuditEvent>  $events
     * @return array<string, string>
     */
    private function resolveTargetLabels(array $events): array
    {
        $byType = [];
        foreach ($events as $event) {
            if ($event->target_type !== null && $event->target_id !== null && $event->target_id !== '') {
                $byType[$event->target_type][] = (string) $event->target_id;
            }
        }

        $labels = [];

        if (! empty($byType['user'])) {
            $ids = array_values(array_filter(array_unique($byType['user']), static fn ($id) => Str::isUuid($id)));
            if ($ids !== []) {
                foreach (User::query()->select(['id', 'name', 'email'])->whereIn('id', $ids)->get() as $u) {
                    $labels["user:{$u->id}"] = trim((string) ($u->name ?: $u->email));
                }
            }
        }

        if (! empty($byType['tenant'])) {
            $ids = array_values(array_filter(array_unique($byType['tenant']), static fn ($id) => Str::isUuid($id)));
            if ($ids !== []) {
                foreach (Tenant::query()->select(['id', 'name', 'slug'])->whereIn('id', $ids)->get() as $t) {
                    $labels["tenant:{$t->id}"] = trim((string) ($t->name ?: $t->slug));
                }
            }
        }

        if (! empty($byType['platform_staff'])) {
            $ids = array_values(array_filter(array_unique($byType['platform_staff']), static fn ($id) => Str::isUuid($id)));
            if ($ids !== []) {
                foreach (PlatformStaff::query()->with('user:id,name,email')->whereIn('id', $ids)->get() as $s) {
                    $labels["platform_staff:{$s->id}"] = trim((string) ($s->user?->name ?: $s->user?->email ?: $s->platform_role));
                }
            }
        }

        if (! empty($byType['project'])) {
            $ids = array_values(array_unique($byType['project']));
            try {
                foreach (Project::query()->select(['project_id', 'name'])->whereIn('project_id', $ids)->get() as $p) {
                    $labels["project:{$p->project_id}"] = trim((string) ($p->name ?: $p->project_id));
                }
            } catch (Throwable) {
                // Skip if project table/column differs in isolated fixtures.
            }
        }

        if (! empty($byType['support_ticket'])) {
            $ids = array_values(array_unique($byType['support_ticket']));
            try {
                foreach (SupportTicket::query()->select(['id', 'ticket_code', 'subject'])->whereIn('id', $ids)->get() as $tk) {
                    $labels["support_ticket:{$tk->id}"] = trim("{$tk->ticket_code} - {$tk->subject}");
                }
            } catch (Throwable) {
                // Skip gracefully.
            }
        }

        if (! empty($byType['promotion'])) {
            $ids = array_values(array_unique($byType['promotion']));
            try {
                foreach (Promotion::query()->select(['id', 'code', 'label'])->whereIn('id', $ids)->get() as $pr) {
                    $labels["promotion:{$pr->id}"] = trim("{$pr->code} - {$pr->label}");
                }
            } catch (Throwable) {
                // Skip gracefully.
            }
        }

        if (! empty($byType['inquiry']) && Schema::hasTable('inquiries')) {
            $ids = array_values(array_unique($byType['inquiry']));
            try {
                foreach (DB::table('inquiries')->select(['id', 'name', 'email'])->whereIn('id', $ids)->get() as $inq) {
                    $labels["inquiry:{$inq->id}"] = trim((string) ($inq->name ?: $inq->email ?: $inq->id));
                }
            } catch (Throwable) {
                // Skip gracefully.
            }
        }

        return $labels;
    }

    private function targetKey(?string $type, ?string $id): ?string
    {
        if ($type === null || $type === '' || $id === null || $id === '') {
            return null;
        }

        return "{$type}:{$id}";
    }
}
