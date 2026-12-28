<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRouting\AdminAuditLog;
use App\Models\AiRouting\AiGenerationAttempt;
use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\AiRoutingConfig;
use App\Services\AiRouting\OpenRouterCatalogValidator;
use App\Services\Platform\PlatformAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlatformAdminAiRoutingController extends Controller
{
    public function indexConfigs(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $configs = AiRoutingConfig::query()
            ->with('plan')
            ->orderBy('plan_id')
            ->orderBy('capability')
            ->get();

        return response()->json(['data' => $configs]);
    }

    public function updateConfig(
        Request $request,
        int $configId,
        PlatformAuthorizer $authorizer,
        OpenRouterCatalogValidator $catalogValidator,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $config = AiRoutingConfig::query()->findOrFail($configId);
        $validated = $request->validate([
            'primary_model_id' => ['sometimes', 'string', 'max:128'],
            'backup_model_id' => ['sometimes', 'string', 'max:128'],
            'primary_timeout_ms' => ['sometimes', 'integer', 'between:5000,300000'],
            'backup_timeout_ms' => ['sometimes', 'integer', 'between:5000,300000'],
            'max_output_tokens' => ['sometimes', 'nullable', 'integer', 'between:256,32000'],
            'temperature' => ['sometimes', 'nullable', 'numeric', 'between:0,2'],
            'provider_options' => ['sometimes', 'array'],
            'fallback_http_codes' => ['sometimes', 'array'],
            'allow_spec_repair' => ['sometimes', 'boolean'],
            'is_enabled' => ['sometimes', 'boolean'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $primaryModel = (string) ($validated['primary_model_id'] ?? $config->primary_model_id);
        $backupModel = (string) ($validated['backup_model_id'] ?? $config->backup_model_id);
        $primaryTimeout = (int) ($validated['primary_timeout_ms'] ?? $config->primary_timeout_ms);
        $backupTimeout = (int) ($validated['backup_timeout_ms'] ?? $config->backup_timeout_ms);

        if (
            array_key_exists('primary_model_id', $validated) ||
            array_key_exists('backup_model_id', $validated) ||
            array_key_exists('primary_timeout_ms', $validated) ||
            array_key_exists('backup_timeout_ms', $validated)
        ) {
            $catalogValidator->validateModels($primaryModel, $backupModel, $primaryTimeout, $backupTimeout);
        }

        $reason = $validated['reason'] ?? null;
        unset($validated['reason']);

        $updated = DB::transaction(function () use ($request, $config, $validated, $reason): AiRoutingConfig {
            $before = $config->toArray();
            $config->fill($validated);
            $config->config_version = $config->config_version + 1;
            $config->updated_by = (string) $request->user()->getKey();
            $config->save();

            AdminAuditLog::query()->create([
                'actor_user_id' => (string) $request->user()->getKey(),
                'action' => 'ai_routing_config.updated',
                'target_type' => 'ai_routing_config',
                'target_id' => (string) $config->id,
                'before_state' => $before,
                'after_state' => $config->fresh()->toArray(),
                'reason' => $reason,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            return $config->fresh('plan');
        });

        return response()->json(['data' => $updated]);
    }

    public function indexPlans(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $plans = AiPlan::query()->orderBy('id')->get();

        return response()->json(['data' => $plans]);
    }

    public function updatePlan(Request $request, string $planCode, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $plan = AiPlan::query()->where('code', $planCode)->firstOrFail();
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:64'],
            'is_active' => ['sometimes', 'boolean'],
            'is_public' => ['sometimes', 'boolean'],
            'max_websites' => ['sometimes', 'integer', 'min:1'],
            'max_subdomains' => ['sometimes', 'integer', 'min:1'],
            'image_quota_limit' => ['sometimes', 'integer', 'min:0'],
            'ai_edit_daily_limit' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'ai_edit_monthly_limit' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'ai_edit_lifetime_limit' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $reason = $validated['reason'] ?? null;
        unset($validated['reason']);

        $updated = DB::transaction(function () use ($request, $plan, $validated, $reason): AiPlan {
            $before = $plan->toArray();
            $plan->fill($validated);
            $plan->save();

            AdminAuditLog::query()->create([
                'actor_user_id' => (string) $request->user()->getKey(),
                'action' => 'ai_plan.updated',
                'target_type' => 'plan',
                'target_id' => $plan->code,
                'before_state' => $before,
                'after_state' => $plan->fresh()->toArray(),
                'reason' => $reason,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            return $plan->fresh();
        });

        return response()->json(['data' => $updated]);
    }

    public function indexAttempts(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $attempts = AiGenerationAttempt::query()
            ->with('job:id,capability,plan_code,status,used_fallback,total_cost_usd,created_at')
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return response()->json(['data' => $attempts]);
    }

    public function indexAuditLogs(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $logs = AdminAuditLog::query()
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return response()->json(['data' => $logs]);
    }
}
