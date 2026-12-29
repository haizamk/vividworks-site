<?php

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\DatabaseHosting\DatabaseBackup;
use App\Models\DatabaseHosting\DatabaseInstance;
use App\Models\DatabaseHosting\DatabaseOperation;
use App\Models\DatabaseHosting\DatabaseServer;
use App\Services\DatabaseHosting\DatabaseProvisioningService;
use App\Services\Platform\PlatformAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAdminDatabaseHostingController extends Controller
{
    public function indexServers(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $servers = DatabaseServer::query()
            ->withCount(['instances as active_instances_count' => fn ($q) => $q->whereNotIn('status', ['deleted', 'failed'])])
            ->orderBy('code')
            ->get();

        return response()->json(['data' => $servers]);
    }

    public function storeServer(
        Request $request,
        PlatformAuthorizer $authorizer,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:48', 'regex:/^[a-z0-9-]+$/', 'unique:database_servers,code'],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['sometimes', 'string', 'max:32'],
            'engine_version' => ['sometimes', 'string', 'max:24'],
            'private_host' => ['required', 'string', 'max:128'],
            'public_host' => ['nullable', 'string', 'max:128'],
            'pg_port' => ['sometimes', 'integer', 'between:1,65535'],
            'pgbouncer_tx_port' => ['sometimes', 'integer', 'between:1,65535'],
            'pgbouncer_session_port' => ['sometimes', 'integer', 'between:1,65535'],
            'provisioner_user' => ['sometimes', 'string', 'max:64'],
            'provisioner_password' => ['nullable', 'string', 'max:255'],
            'max_databases' => ['sometimes', 'integer', 'between:1,5000'],
            'max_storage_bytes' => ['sometimes', 'integer', 'min:1'],
        ]);

        $server = $provisioning->registerServer($validated, (string) $request->user()->getKey());

        return response()->json(['data' => $server], 201);
    }

    public function healthCheckServer(
        Request $request,
        string $serverId,
        PlatformAuthorizer $authorizer,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $server = DatabaseServer::query()->findOrFail($serverId);
        $updated = $provisioning->healthCheckServer($server, (string) $request->user()->getKey());

        return response()->json(['data' => $updated]);
    }

    public function indexInstances(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $instances = DatabaseInstance::query()
            ->with(['tenant:id,slug,name', 'server:id,code,name,public_host'])
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        return response()->json(['data' => $instances]);
    }

    public function suspendInstance(
        Request $request,
        string $instanceId,
        PlatformAuthorizer $authorizer,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $instance = DatabaseInstance::query()->findOrFail($instanceId);
        $updated = $provisioning->suspendInstance($instance, (string) $request->user()->getKey(), $validated['reason'] ?? null);

        return response()->json(['data' => $updated]);
    }

    public function restoreInstance(
        Request $request,
        string $instanceId,
        PlatformAuthorizer $authorizer,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $instance = DatabaseInstance::query()->findOrFail($instanceId);
        $updated = $provisioning->restoreInstance($instance, (string) $request->user()->getKey());

        return response()->json(['data' => $updated]);
    }

    public function updateTenantQuota(
        Request $request,
        string $tenantId,
        PlatformAuthorizer $authorizer,
        DatabaseProvisioningService $provisioning,
    ): JsonResponse {
        $authorizer->authorizeSuperAdmin($request->user());

        $validated = $request->validate([
            'plan_code' => ['nullable', 'string', 'max:32'],
            'max_databases' => ['required', 'integer', 'between:0,1000'],
            'max_storage_bytes' => ['required', 'integer', 'min:0'],
            'max_connections_per_db' => ['sometimes', 'integer', 'between:0,200'],
            'allow_external_access' => ['sometimes', 'boolean'],
            'override_notes' => ['nullable', 'string', 'max:500'],
        ]);

        $quota = $provisioning->overrideTenantQuota($tenantId, $validated, (string) $request->user()->getKey());

        return response()->json(['data' => $quota]);
    }

    public function indexBackups(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $backups = DatabaseBackup::query()
            ->with(['server:id,code', 'instance:id,db_name,tenant_id'])
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        return response()->json(['data' => $backups]);
    }

    public function indexOperations(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorizeSuperAdmin($request->user());

        $ops = DatabaseOperation::query()
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        return response()->json(['data' => $ops]);
    }
}
