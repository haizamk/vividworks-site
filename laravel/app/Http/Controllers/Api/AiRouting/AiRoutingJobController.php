<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\AiRouting;

use App\Http\Controllers\Controller;
use App\Models\AiRouting\AiJob;
use App\Models\AiRouting\GeneratedImage;
use App\Models\AiRouting\UserQuotaLedger;
use App\Models\Project;
use App\Services\AiRouting\AiJobOrchestrator;
use App\Services\AiRouting\AiQuotaLedgerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AiRoutingJobController extends Controller
{
    public function createWebsite(Request $request, AiJobOrchestrator $orchestrator): JsonResponse
    {
        $validated = $request->validate([
            'idempotency_key' => ['required', 'string', 'max:128'],
            'project_id' => ['sometimes', 'nullable', 'string', 'max:100'],
            'website_id' => ['sometimes', 'nullable', 'uuid'],
            'business_name' => ['required', 'string', 'max:200'],
            'industry' => ['required', 'string', 'max:64'],
            'business_description' => ['sometimes', 'nullable', 'string', 'max:4000'],
            'design_mode' => ['sometimes', 'string', 'in:from_scratch,template_inspired'],
            'page_count' => ['sometimes', 'integer', 'min:1', 'max:10'],
            'template_id' => ['sometimes', 'nullable', 'string', 'max:64'],
            'active_templates' => ['sometimes', 'array'],
            'language' => ['sometimes', 'string', 'max:16'],
            'brand_colors' => ['sometimes', 'array'],
            'image_requests' => ['sometimes', 'array', 'max:3'],
        ]);

        $payload = array_merge($validated, [
            'project_id' => ! empty($validated['project_id']) ? (string) $validated['project_id'] : 'proj_'.Str::lower(Str::random(12)),
            'page_count' => isset($validated['page_count']) ? (int) $validated['page_count'] : 1,
            'design_mode' => isset($validated['design_mode']) ? (string) $validated['design_mode'] : 'from_scratch',
            'active_templates' => ! empty($validated['active_templates']) ? $validated['active_templates'] : ['sajian-signature'],
        ]);

        $result = $orchestrator->dispatch(
            $request->user(),
            'website_create',
            $validated['idempotency_key'],
            $payload,
            $validated['website_id'] ?? null,
        );

        return $this->formatDispatchResponse($result);
    }

    public function editWebsite(Request $request, string $projectId, AiJobOrchestrator $orchestrator): JsonResponse
    {
        $project = Project::query()
            ->where(function ($query) use ($projectId): void {
                $query->where('project_id', $projectId)->orWhere('id', $projectId);
            })
            ->firstOrFail();

        $validated = $request->validate([
            'idempotency_key' => ['required', 'string', 'max:128'],
            'design_instructions' => ['required', 'string', 'max:4000'],
            'existing_sitespec' => ['sometimes', 'nullable', 'array'],
            'language' => ['sometimes', 'string', 'max:16'],
        ]);

        $payload = array_merge($validated, [
            'project_id' => (string) $project->project_id,
        ]);

        $result = $orchestrator->dispatch(
            $request->user(),
            'website_edit',
            $validated['idempotency_key'],
            $payload,
            (string) $project->id,
        );

        return $this->formatDispatchResponse($result);
    }

    public function generateImage(Request $request, AiJobOrchestrator $orchestrator): JsonResponse
    {
        $validated = $request->validate([
            'idempotency_key' => ['required', 'string', 'max:128'],
            'website_id' => ['required', 'string', 'max:100'],
            'asset_id' => ['required', 'string', 'max:64', 'regex:/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/'],
            'prompt_en' => ['required', 'string', 'max:2000'],
            'aspect_ratio' => ['sometimes', 'string', 'in:1:1,16:9,9:16,4:3,3:4,3:2'],
        ]);

        $project = Project::query()
            ->where(function ($query) use ($validated): void {
                $id = $validated['website_id'];
                if (Str::isUuid($id)) {
                    $query->where('id', $id)
                        ->orWhere('public_id', $id);
                } else {
                    $query->where('project_id', $id);
                }
            })
            ->firstOrFail();

        $payload = array_merge($validated, [
            'website_id' => (string) $project->id,
        ]);

        $result = $orchestrator->dispatch(
            $request->user(),
            'image',
            $validated['idempotency_key'],
            $payload,
            (string) $project->id,
        );

        return $this->formatDispatchResponse($result);
    }

    public function showJob(Request $request, string $jobId): JsonResponse
    {
        $job = AiJob::query()
            ->with(['attempts', 'generatedImages'])
            ->where('user_id', $request->user()->getKey())
            ->whereKey($jobId)
            ->firstOrFail();

        return response()->json([
            'data' => $job,
        ]);
    }

    public function quota(Request $request, AiQuotaLedgerService $quotaService): JsonResponse
    {
        $user = $request->user();
        ['plan' => $plan, 'subscription' => $subscription] = $quotaService->resolveActivePlanAndSubscription($user);

        $ledgers = UserQuotaLedger::query()
            ->where('user_id', $user->getKey())
            ->orderBy('bucket')
            ->orderByDesc('period_key')
            ->get()
            ->map(static fn (UserQuotaLedger $ledger): array => [
                'bucket' => $ledger->bucket,
                'period_key' => $ledger->period_key,
                'used_count' => (int) $ledger->used_count,
                'reserved_count' => (int) $ledger->reserved_count,
                'quota_limit' => (int) $ledger->quota_limit,
                'remaining' => max(0, (int) $ledger->quota_limit - (int) $ledger->used_count - (int) $ledger->reserved_count),
                'resets_at' => $ledger->resets_at?->toIso8601String(),
            ])
            ->values();

        $images = GeneratedImage::query()
            ->where('user_id', $user->getKey())
            ->orderByDesc('created_at')
            ->limit(20)
            ->get([
                'id',
                'website_id',
                'job_id',
                'asset_id',
                'storage_key',
                'public_url',
                'prompt_en',
                'alt_text',
                'aspect_ratio',
                'mime_type',
                'size_bytes',
                'created_at',
            ]);

        return response()->json([
            'enabled' => (bool) config('ai-routing.enabled'),
            'plan' => [
                'code' => $plan->code,
                'name' => $plan->name,
                'max_websites' => (int) $plan->max_websites,
                'website_quota_mode' => $plan->website_quota_mode,
                'max_subdomains' => (int) $plan->max_subdomains,
                'image_quota_limit' => (int) $plan->image_quota_limit,
                'image_quota_mode' => $plan->image_quota_mode,
                'ai_edit_daily_limit' => $plan->ai_edit_daily_limit !== null ? (int) $plan->ai_edit_daily_limit : null,
                'ai_edit_monthly_limit' => $plan->ai_edit_monthly_limit !== null ? (int) $plan->ai_edit_monthly_limit : null,
                'ai_edit_lifetime_limit' => $plan->ai_edit_lifetime_limit !== null ? (int) $plan->ai_edit_lifetime_limit : null,
            ],
            'billing_cycle_end' => $subscription?->billing_cycle_end?->toIso8601String(),
            'ledgers' => $ledgers,
            'generated_images' => $images,
        ]);
    }

    /**
     * @param  array{ok: bool, http_status: int, job?: AiJob, reused?: bool, error_code?: string, message?: string}  $result
     */
    private function formatDispatchResponse(array $result): JsonResponse
    {
        if (! $result['ok']) {
            return response()->json([
                'ok' => false,
                'error_code' => $result['error_code'] ?? 'dispatch_failed',
                'message' => $result['message'] ?? 'Permintaan AI gagal dimulakan.',
                'job_id' => $result['job']?->id,
            ], $result['http_status']);
        }

        /** @var AiJob $job */
        $job = $result['job'];

        return response()->json([
            'ok' => true,
            'job_id' => $job->id,
            'status' => $job->status,
            'quota_state' => $job->quota_state,
            'reused' => (bool) ($result['reused'] ?? false),
        ], $result['http_status']);
    }
}
