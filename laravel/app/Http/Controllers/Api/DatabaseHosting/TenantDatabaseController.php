<?php

namespace App\Http\Controllers\Api\DatabaseHosting;

use App\Http\Controllers\Controller;
use App\Models\DatabaseHosting\DatabaseInstance;
use App\Models\Project;
use App\Services\DatabaseHosting\DatabaseProvisioningService;
use App\Services\DatabaseHosting\DatabaseQuotaResolver;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantDatabaseController extends Controller
{
    public function index(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        DatabaseQuotaResolver $quotaResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json(['message' => 'Onboarding diperlukan.'], 404);
        }

        $quota = $quotaResolver->resolveForTenant($tenant->id);
        $instances = DatabaseInstance::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', '!=', 'deleted')
            ->with(['server:id,code,name,region,engine,engine_version,public_host,private_host,pgbouncer_tx_port,pgbouncer_session_port,status'])
            ->orderByDesc('created_at')
            ->get();

        $usedBytes = (int) $instances->sum('last_size_bytes');

        return response()->json([
            'quota' => [
                'plan_code' => $quota['plan_code'],
                'source' => $quota['source'],
                'max_databases' => $quota['max_databases'],
                'used_databases' => $instances->count(),
                'max_storage_bytes' => $quota['max_storage_bytes'],
                'used_storage_bytes' => $usedBytes,
                'usage_percent' => $quotaResolver->computeUsagePercent($usedBytes, $quota['max_storage_bytes']),
                'max_connections_per_db' => $quota['max_connections_per_db'],
                'allow_external_access' => $quota['allow_external_access'],
            ],
            'data' => $instances->map(fn (DatabaseInstance $i): array => [
                'id' => $i->id,
                'display_name' => $i->display_name,
                'db_name' => $i->db_name,
                'owner_role' => $i->owner_role,
                'project_id' => $i->project_id,
                'engine_version' => $i->engine_version,
                'status' => $i->status,
                'enforcement_state' => $i->enforcement_state,
                'last_size_bytes' => $i->last_size_bytes,
                'active_connections' => $i->active_connections,
                'grace_until' => $i->grace_until?->toIso8601String(),
                'server' => $i->server,
                'created_at' => $i->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    public function store(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json(['message' => 'Onboarding diperlukan.'], 404);
        }

        $validated = $request->validate([
            'display_name' => ['required', 'string', 'min:2', 'max:120'],
            'project_id' => ['nullable', 'uuid'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $projectId = $validated['project_id'] ?? null;
        if ($projectId !== null) {
            $owned = Project::query()
                ->where('id', $projectId)
                ->where('tenant_id', $tenant->id)
                ->exists();
            if (! $owned) {
                return response()->json(['message' => 'Projek tidak dijumpai.'], 404);
            }
        }

        $result = $provisioning->createDatabase(
            $tenant,
            (string) $validated['display_name'],
            (string) $request->user()->getKey(),
            $projectId,
            $validated['idempotency_key'] ?? null,
        );

        return response()->json([
            'data' => [
                'id' => $result['instance']->id,
                'display_name' => $result['instance']->display_name,
                'db_name' => $result['instance']->db_name,
                'status' => $result['instance']->status,
                'enforcement_state' => $result['instance']->enforcement_state,
                'connection' => $result['connection'],
            ],
        ], 201);
    }

    public function show(
        Request $request,
        string $instanceId,
        PersonalTenantResolver $tenantResolver,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json(['message' => 'Onboarding diperlukan.'], 404);
        }

        $instance = DatabaseInstance::query()
            ->where('id', $instanceId)
            ->where('tenant_id', $tenant->id)
            ->where('status', '!=', 'deleted')
            ->with(['server', 'activeOwnerCredential'])
            ->first();

        if ($instance === null) {
            return response()->json(['message' => 'Database tidak dijumpai.'], 404);
        }

        $cred = $instance->activeOwnerCredential;

        return response()->json([
            'data' => [
                'id' => $instance->id,
                'display_name' => $instance->display_name,
                'db_name' => $instance->db_name,
                'owner_role' => $instance->owner_role,
                'status' => $instance->status,
                'enforcement_state' => $instance->enforcement_state,
                'last_size_bytes' => $instance->last_size_bytes,
                'active_connections' => $instance->active_connections,
                'grace_until' => $instance->grace_until?->toIso8601String(),
                'connection' => $cred !== null ? $provisioning->buildConnectionInfo($instance, $cred) : null,
            ],
        ]);
    }

    public function rotateCredentials(
        Request $request,
        string $instanceId,
        PersonalTenantResolver $tenantResolver,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json(['message' => 'Onboarding diperlukan.'], 404);
        }

        $instance = DatabaseInstance::query()
            ->where('id', $instanceId)
            ->where('tenant_id', $tenant->id)
            ->whereNotIn('status', ['deleted', 'deleting'])
            ->first();

        if ($instance === null) {
            return response()->json(['message' => 'Database tidak dijumpai.'], 404);
        }

        $result = $provisioning->rotatePassword($instance, (string) $request->user()->getKey());

        return response()->json([
            'data' => [
                'id' => $instance->id,
                'rotated_at' => $result['credential']->rotated_at?->toIso8601String(),
                'connection' => $result['connection'],
            ],
        ]);
    }

    public function destroy(
        Request $request,
        string $instanceId,
        PersonalTenantResolver $tenantResolver,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json(['message' => 'Onboarding diperlukan.'], 404);
        }

        $instance = DatabaseInstance::query()
            ->where('id', $instanceId)
            ->where('tenant_id', $tenant->id)
            ->whereNotIn('status', ['deleted', 'deleting'])
            ->first();

        if ($instance === null) {
            return response()->json(['message' => 'Database tidak dijumpai.'], 404);
        }

        $deleted = $provisioning->deleteInstance($instance, (string) $request->user()->getKey());

        return response()->json([
            'data' => [
                'id' => $deleted->id,
                'status' => $deleted->status,
                'deleted_at' => $deleted->deleted_at?->toIso8601String(),
            ],
        ]);
    }
}
