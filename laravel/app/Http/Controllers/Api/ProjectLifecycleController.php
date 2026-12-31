<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\TenantCustomDomain;
use App\Services\Commerce\CommerceEntitlementService;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\SitePublish\SitePublicationActivator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Throwable;

class ProjectLifecycleController extends Controller
{
    public function rename(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $validated = $request->validate([
            'display_name' => ['required', 'string', 'min:2', 'max:120'],
        ]);

        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $project->display_name = trim((string) $validated['display_name']);
        $project->save();

        return response()->json([
            'updated' => true,
            'project_id' => $project->project_id,
            'display_name' => $project->display_name,
        ]);
    }

    public function trash(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        SitePublicationActivator $activator,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        // Automatically unpublish from Cloudflare Edge KV before moving to Recycle Bin.
        if (Schema::hasTable('site_publications')) {
            $pub = SitePublication::query()->where('project_id', $project->project_id)->first();
            if ($pub !== null && $pub->active_release_id !== null) {
                try {
                    $activator->unpublish($request->user(), $project->project_id);
                } catch (Throwable) {
                    $pub->active_release_id = null;
                    $pub->save();
                }
            }
        }

        $project->delete();

        return response()->json([
            'trashed' => true,
            'project_id' => $project->project_id,
            'deleted_at' => $project->deleted_at?->toIso8601String(),
            'message' => "Laman '{$project->display_name}' telah dinyahaktifkan dan dipindahkan ke Recycle Bin.",
        ]);
    }

    public function restore(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $project = Project::onlyTrashed()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $planCode = $entitlements->resolvePlanCode((string) $tenant->id);
        if (in_array($planCode, ['starter', 'free'], true)) {
            $activeCount = Project::query()->where('tenant_id', $tenant->id)->count();
            if ($activeCount >= 1) {
                return response()->json([
                    'code' => 'starter_quota_full',
                    'message' => 'Kuota Pelan Starter penuh (1 laman aktif). Buang laman aktif ke Recycle Bin atau naik taraf ke Pelan Grow untuk memulihkan laman ini.',
                ], 422);
            }
        }

        $project->restore();

        return response()->json([
            'restored' => true,
            'project_id' => $project->project_id,
            'message' => "Laman '{$project->display_name}' berjaya dipulihkan ke tab Unpublish.",
        ]);
    }

    public function forceDestroy(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $validated = $request->validate([
            'confirm' => ['required', 'boolean'],
        ]);

        if (($validated['confirm'] ?? false) !== true) {
            return response()->json([
                'message' => 'Sahkan pemadaman kekal terlebih dahulu.',
            ], 422);
        }

        $project = Project::withTrashed()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $displayName = $project->display_name;

        if (Schema::hasTable('tenant_custom_domains')) {
            TenantCustomDomain::query()
                ->where('tenant_id', $tenant->id)
                ->where('project_id', $project->project_id)
                ->delete();
        }

        if (Schema::hasTable('site_publications')) {
            SitePublication::query()
                ->where('project_id', $project->project_id)
                ->get()
                ->each(static fn (SitePublication $pub) => $pub->delete());
        }

        $project->forceDelete();

        return response()->json([
            'deleted' => true,
            'project_id' => $projectId,
            'message' => "Laman '{$displayName}' telah dipadam secara kekal.",
        ]);
    }
}
