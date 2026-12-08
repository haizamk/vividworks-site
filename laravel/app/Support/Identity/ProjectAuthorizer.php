<?php

namespace App\Support\Identity;

use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;

final class ProjectAuthorizer
{
    public function __construct(
        private PersonalTenantResolver $tenantResolver,
    ) {}

    public function assertUserOwnsProjectId(User $user, string $projectId): void
    {
        $tenant = $this->tenantResolver->requireForUser($user);

        $owned = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->exists();

        if (! $owned) {
            abort($this->forbiddenResponse());
        }
    }

    private function forbiddenResponse(): JsonResponse
    {
        return response()->json([
            'received' => false,
            'error_code' => 'project_forbidden',
            'message' => 'project_id tidak sah atau tiada akses.',
        ], 403);
    }
}