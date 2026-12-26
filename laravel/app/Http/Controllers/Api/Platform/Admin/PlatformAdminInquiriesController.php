<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\PlatformAuditEvent;
use App\Models\User;
use App\Services\Inquiry\InquiryAdminService; // pragma: allowlist secret
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Support\CsvFormulaNeutralizer;
use App\Support\Platform\PlatformPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PlatformAdminInquiriesController extends Controller // pragma: allowlist secret
{
    public function index(Request $request, InquiryAdminService $inquiries): JsonResponse // pragma: allowlist secret
    {
        $paginator = $inquiries->paginateForPlatform($request);

        return response()->json([
            'data' => collect($paginator->items())->map(
                fn (Inquiry $inquiry): array => $inquiries->toPlatformPayload($inquiry),
            )->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $inquiries->summaryForPlatform(),
        ]);
    }

    public function show(
        Request $request,
        string $inquiryId,
        InquiryAdminService $inquiries, // pragma: allowlist secret
        PlatformAuditRecorder $audit,
    ): JsonResponse {
        $inquiry = $inquiries->findOrFail($inquiryId);
        $audit->recordInquiryViewed($request->user(), $inquiry->id, $inquiry->plan);

        $events = PlatformAuditEvent::query()
            ->where('target_type', 'inquiry')
            ->where(static function ($sub) use ($inquiry): void {
                if (Str::isUuid((string) $inquiry->id)) {
                    $sub->where('target_id', $inquiry->id)
                        ->orWhere('metadata->inquiry_id', $inquiry->id);
                } else {
                    $sub->where('metadata->inquiry_id', $inquiry->id);
                }
            })
            ->orderByDesc('created_at')
            ->limit(15)
            ->get();

        $actorIds = $events->pluck('actor_user_id')->filter()->unique()->values()->all();
        $actorsById = $actorIds === []
            ? collect()
            : User::query()->whereIn('id', $actorIds)->get(['id', 'name', 'email'])->keyBy('id');

        $recentActivity = $events->map(function (PlatformAuditEvent $event) use ($actorsById): array {
            $actor = $event->actor_user_id ? $actorsById->get($event->actor_user_id) : null;

            return [
                'id' => (string) $event->id,
                'action' => (string) $event->action,
                'actor_name' => $actor?->name,
                'actor_email' => $actor?->email,
                'created_at' => $event->created_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'data' => $inquiries->toPlatformPayload($inquiry),
            'recent_activity' => $recentActivity,
        ]);
    }

    public function export(
        Request $request,
        InquiryAdminService $inquiries, // pragma: allowlist secret
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
    ): StreamedResponse|JsonResponse {
        $authorizer->authorize($request->user(), PlatformPermission::InquiriesExport);

        $rows = $inquiries->collectForExport($request);
        $audit->recordInquiryExported($request->user(), [
            'row_count' => $rows->count(),
            'filters' => array_filter($request->only(['email', 'plan', 'q', 'from', 'to'])),
        ]);

        $filename = 'inquiries-'.now()->utc()->format('Y-m-d-His').'.csv';

        return response()->streamDownload(function () use ($rows, $inquiries): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fputcsv($out, ['id', 'name', 'email', 'business', 'plan', 'message', 'created_at']);
            foreach ($rows as $inquiry) {
                $payload = $inquiries->toPlatformPayload($inquiry);
                fputcsv($out, [
                    CsvFormulaNeutralizer::neutralize($payload['id']),
                    CsvFormulaNeutralizer::neutralize($payload['name']),
                    CsvFormulaNeutralizer::neutralize($payload['email']),
                    CsvFormulaNeutralizer::neutralize($payload['business']),
                    CsvFormulaNeutralizer::neutralize($payload['plan']),
                    CsvFormulaNeutralizer::neutralize($payload['message']),
                    CsvFormulaNeutralizer::neutralize($payload['created_at']),
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}