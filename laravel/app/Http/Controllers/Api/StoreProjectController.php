<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectIdGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class StoreProjectController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectIdGenerator $projectIdGenerator,
    ): JsonResponse {
        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:255'],
        ]);

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);

        $projectId = $projectIdGenerator->generate($tenant);

        $project = Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'public_id' => (string) Str::uuid(),
            'display_name' => $validated['display_name'],
            'created_by_user_id' => $user->id,
        ]);

        return response()->json([
            'message' => 'Projek dicipta.',
            'project_id' => $project->project_id,
            'public_id' => $project->public_id,
            'display_name' => $project->display_name,
        ], 201);
    }
}